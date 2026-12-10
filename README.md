# realtime-chat

[![CI](https://github.com/yacinegadouche/realtime-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/yacinegadouche/realtime-chat/actions/workflows/ci.yml)
[![CodeQL](https://github.com/yacinegadouche/realtime-chat/actions/workflows/codeql.yml/badge.svg)](https://github.com/yacinegadouche/realtime-chat/actions/workflows/codeql.yml)
[![Deploy](https://github.com/yacinegadouche/realtime-chat/actions/workflows/deploy.yml/badge.svg)](https://github.com/yacinegadouche/realtime-chat/actions/workflows/deploy.yml)

**Live demo:** https://d1ofpc0yz4z9ea.cloudfront.net
Create an account with any email address you can read: a 6-digit code is sent to verify it. Open a second account in a private window to chat with yourself in real time.

Real-time messaging web app in the style of iMessage: direct messages, photos, presence, typing indicators, read receipts and unread counts. **Angular 22** and **TypeScript** end to end, on a **serverless AWS** backend (API Gateway HTTP and WebSocket, Lambda, DynamoDB, S3, CloudFront, Cognito), deployed with **Terraform** and **GitHub Actions**.

![Conversation list and conversation side by side on desktop](docs/screenshots/desktop.png)

## Features

- **Direct messages** delivered instantly over WebSockets, with optimistic sending: a message shows at once, then is confirmed, or marked as not delivered with a retry
- **Photos**: resized in the browser, uploaded straight to S3, shown at once while they upload
- **Conversation list**: last message, relative time, unread badges, live reordering
- **Presence**: who is online, updated live
- **Typing indicator**: the animated dots in the conversation and "typing…" in the list
- **Read receipts**: "Delivered", then "Read" with the time, and unread badges cleared on every device
- **Accounts**: sign-up with email verification, sign-in with username or email, session kept across visits
- **Responsive and accessible**: two panes from 1024 px, one screen at a time on phones, light and dark themes following the system, keyboard and screen reader friendly

| Conversations on a phone                                                     | A conversation on a phone                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![Conversation list in dark mode](docs/screenshots/mobile-conversations.jpg) | ![Conversation with a photo and a read receipt](docs/screenshots/mobile-conversation.jpg) |

## Architecture

```mermaid
flowchart LR
    browser["Angular app"]

    subgraph edge["Edge"]
        cdn["CloudFront"]
    end

    subgraph aws["AWS (us-east-2)"]
        web[("S3: web app")]
        media[("S3: photos")]
        cognito["Cognito user pool"]
        http["API Gateway HTTP API<br/>JWT authorizer"]
        ws["API Gateway WebSocket API<br/>Lambda authorizer"]
        fns["Lambda functions<br/>(Node.js 26, one per route)"]
        db[("DynamoDB<br/>single table")]
    end

    browser -->|"app, photos"| cdn
    cdn --> web
    cdn -->|"/media/*"| media
    browser -->|"sign-in (SRP)"| cognito
    browser -->|"REST + access token"| http
    browser <-->|"events"| ws
    browser -->|"presigned POST"| media
    http --> fns
    ws --> fns
    fns --> db
    fns -->|"push to connections"| ws
```

Sending a message, from one browser to another:

```mermaid
sequenceDiagram
    participant A as Sender
    participant API as HTTP API
    participant L as send-direct-message
    participant DB as DynamoDB
    participant WS as WebSocket API
    participant B as Recipient

    A->>A: Show the message at once (sending)
    A->>API: POST /dm/{userId}/messages
    API->>L: Token verified by the JWT authorizer
    L->>DB: Transaction: message + both conversation lists
    L->>WS: Push to every open tab of both people
    WS-->>B: message event
    WS-->>A: message event (other tabs)
    L-->>A: 201 Created
    A->>A: Replace the optimistic copy (same clientId)
```

## Engineering highlights

**Real-time**

- One WebSocket per tab, opened at sign-in and closed at sign-out, with a keep-alive ping, reconnection with exponential backoff and jitter, and an immediate reconnect when the tab or the network comes back ([`realtime-client.ts`](apps/web/src/app/core/realtime/realtime-client.ts)).
- After every (re)connection, the client reloads a snapshot of presence, conversations and the open conversation, so events missed while offline are never lost.
- Presence was first decided by counting connections, which raced with concurrent `$disconnect` events in production. It now announces "online" on every connection, an idempotent event ([`connect.ts`](apps/api/src/realtime/connect.ts)).
- Typing and read events are fire-and-forget; messages are stored first and pushed second, so a failed push never loses a message.

**Data**

- A single DynamoDB table holds users, connections, messages and conversation lists, with keys designed from the access patterns ([data model](#data-model)).
- A message and the two conversation lists it updates are written in one transaction, with an atomic unread counter ([`dynamodb-message-repository.ts`](apps/api/src/messages/dynamodb-message-repository.ts)).
- Connections expire with a DynamoDB TTL, and connections that vanished without a disconnect event are cleaned up when a push gets `410 Gone`.

**Security**

- Every HTTP route verifies the Cognito access token in API Gateway before any function runs; the WebSocket verifies it once, on `$connect`, with `aws-jwt-verify`.
- A conversation id is derived from the caller's token and the other person, so nobody can read another pair's messages by changing an id in the URL.
- Photos go straight from the browser to S3 with a presigned POST: S3 itself enforces the caller's folder, the image types and the 5 MB limit. The browser re-encodes photos, which drops metadata such as GPS location.
- Least-privilege IAM: one role per function, with only the DynamoDB actions, S3 prefix and WebSocket permission it uses ([`api.tf`](infra/app/api.tf)). CI deploys with short-lived OIDC credentials, without stored AWS keys.
- Requests and responses are validated with the same Zod schemas on both sides ([`packages/shared`](packages/shared/src)).

**Front end**

- Angular 22 without Zone.js: signals, `OnPush` components, `httpResource`, functional guards and interceptors.
- Optimistic UI keyed by a client-generated id that stays the same from the optimistic copy to the stored message, so nothing is duplicated and the DOM is reused.
- Tailwind CSS 4 design tokens with `light-dark()` colors, and an iMessage-style bubble layout computed by a pure, tested function ([`message-layout.ts`](apps/web/src/app/features/conversation/message-layout.ts)).

## Data model

One DynamoDB table, `realtime-chat`, with a generic key schema and one global secondary index.

| Item                 | PK                      | SK                         | GSI1PK / GSI1SK                    | Used for                                   |
| -------------------- | ----------------------- | -------------------------- | ---------------------------------- | ------------------------------------------ |
| Profile              | `USER#<id>`             | `PROFILE`                  | `USER` / `<username>`              | Sign-up, people directory sorted by name   |
| Connection           | `USER#<id>`             | `CONN#<connectionId>`      | `CONN` / `<userId>#<connectionId>` | Pushing events, presence (TTL 3 hours)     |
| Conversation summary | `USER#<id>`             | `CONV#<conversationId>`    |                                    | Conversation list, unread count, read time |
| Message              | `CONV#<conversationId>` | `MSG#<sentAt>#<messageId>` |                                    | History, newest first with a limit         |

## Tech stack

| Area           | Technologies                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Front end      | Angular 22 (signals, zoneless), TypeScript 6, Tailwind CSS 4, AWS Amplify (Auth)               |
| Back end       | AWS Lambda (Node.js 26, arm64), API Gateway HTTP and WebSocket APIs, esbuild                   |
| Data and files | DynamoDB (single table, TTL, transactions), S3 with presigned POST, CloudFront                 |
| Auth           | Amazon Cognito, JWT authorizer, `aws-jwt-verify`                                               |
| Shared         | npm workspaces, Zod schemas used by the web app and the API                                    |
| Infrastructure | Terraform 1.17 (S3 backend with native locking), GitHub OIDC roles                             |
| Quality        | Vitest, ESLint (strict type-checked, Angular accessibility rules), Prettier, Husky, commitlint |
| CI/CD          | GitHub Actions, CodeQL, Dependabot, protected `main`                                           |

## Repository structure

```
apps/
  web/          Angular app: core/ (auth, realtime, stores, API clients), features/ (screens), shared/ (UI)
  api/          Lambda functions: one entry point per route in functions/, logic and tests by feature
packages/
  shared/       Zod schemas and types shared by the web app and the API
infra/
  bootstrap/    Applied once by hand: Terraform state bucket, GitHub OIDC roles, budget alert
  app/          Applied by CI on every merge: Cognito, DynamoDB, Lambda, APIs, S3, CloudFront
docs/           Screenshots
```

## Getting started

### Prerequisites

- Node.js 26 (see [`.node-version`](.node-version))
- To run against the deployed backend or deploy your own: an AWS account, the AWS CLI and Terraform 1.17

### Install and check

```bash
npm ci
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```

### Run the web app locally

The app reads its settings from `apps/web/public/config.json`. This writes it from the deployed stack's Terraform outputs:

```bash
aws login
terraform -chdir=infra/app init
npm run web:config
npm start -w @realtime-chat/web
```

The app runs at http://localhost:4200, against the deployed API, which allows that origin.

### Deploy your own copy

1. Apply `infra/bootstrap` once with your own `terraform.tfvars` (see `terraform.tfvars.example`): it creates the state bucket, the GitHub OIDC roles and a budget alert.
2. In the GitHub repository, set the `AWS_REGION` variable, the `AWS_PLAN_ROLE_ARN` secret and, in a `production` environment limited to `main`, the `AWS_DEPLOY_ROLE_ARN` secret.
3. Merge to `main`: the Deploy workflow applies `infra/app`, bundles the functions and publishes the web app.

## Tests

```bash
npm test
```

About 250 tests across the three workspaces, all running without AWS:

- **Web**: stores and API clients with fakes and `HttpTestingController`, screens through the real router, forms and DOM, the WebSocket client with a fake socket and fake timers
- **API**: every handler with in-memory repositories, DynamoDB and S3 calls with `aws-sdk-client-mock`
- **Shared**: every schema and helper

`npm run check:bundles -w @realtime-chat/api` then loads every built Lambda bundle the way the runtime does on a cold start.

## CI/CD

```mermaid
flowchart LR
    pr["Pull request"] --> ci["CI: format, lint, types,<br/>tests, build, bundles"]
    pr --> plan["Terraform plan<br/>(read-only role)"]
    pr --> codeql["CodeQL"]
    ci -->|"green"| merge["Merge to protected main"]
    merge --> apply["Terraform apply<br/>(deploy role, production env)"]
    apply --> smoke["API smoke test"]
    smoke --> publish["Publish web app to S3<br/>and invalidate CloudFront"]
```

Every change goes through a pull request with Conventional Commits. `main` accepts only pull requests with a green CI, every pull request touching the backend gets a Terraform plan summary, and every merge is deployed automatically. GitHub Actions assume AWS roles through OIDC, so no AWS key is stored anywhere.

## Cost

Built to stay within the AWS free tier and the account's credits: everything is pay-per-request (Lambda, API Gateway, DynamoDB on demand), logs are kept 14 days, API routes are throttled, and a budget alert watches spending.

## Known limitations

- History loads the latest 50 messages; older messages are not paginated yet.
- A message that fails to send is kept in memory only: reloading the page drops it.
- Photo links are unguessable but public, like most chat apps' attachments; a photo uploaded for a message that was never sent is not cleaned up.
- The deploy role has broad permissions; it should be narrowed to the services the stack uses.

## License

[MIT](LICENSE)

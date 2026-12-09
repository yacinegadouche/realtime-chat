#!/usr/bin/env sh
# Writes the web app runtime config for local development from the deployed app stack.
set -eu

outputs=$(terraform -chdir=infra/app output -json)

config=$(printf '%s' "$outputs" | jq '{
  region: (.aws_region.value // error("missing output: aws_region")),
  userPoolId: (.cognito_user_pool_id.value // error("missing output: cognito_user_pool_id")),
  userPoolClientId: (.cognito_user_pool_client_id.value // error("missing output: cognito_user_pool_client_id")),
  apiUrl: (.api_url.value // error("missing output: api_url")),
  websocketUrl: (.websocket_url.value // error("missing output: websocket_url")),
  mediaUrl: (.media_url.value // error("missing output: media_url"))
}')

printf '%s\n' "$config" > apps/web/public/config.json
echo "Wrote apps/web/public/config.json"

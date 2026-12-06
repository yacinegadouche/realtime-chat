#!/usr/bin/env sh
# Writes the web app runtime config for local development from the deployed app stack.
set -eu

terraform -chdir=infra/app output -json |
  jq '{
    region: .aws_region.value,
    userPoolId: .cognito_user_pool_id.value,
    userPoolClientId: .cognito_user_pool_client_id.value
  }' > apps/web/public/config.json

echo "Wrote apps/web/public/config.json"

locals {
  api_build_dir = "${path.module}/../../apps/api/dist"

  # One Lambda function per route. `table_actions` lists the DynamoDB actions the function
  # may call: each function only gets the permissions it needs.
  api_functions = {
    health = {
      route         = "GET /health"
      public        = true
      table_actions = []
    }
    list-users = {
      route         = "GET /users"
      public        = false
      table_actions = ["dynamodb:Query"]
    }
    register-profile = {
      route         = "PUT /users/me"
      public        = false
      table_actions = ["dynamodb:PutItem", "dynamodb:GetItem"]
    }
  }
}

# Code of each function, bundled by `npm run build -w @realtime-chat/api`.
data "archive_file" "api" {
  for_each = local.api_functions

  type        = "zip"
  source_dir  = "${local.api_build_dir}/${each.key}"
  output_path = "${path.module}/.build/${each.key}.zip"
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "api" {
  for_each = local.api_functions

  name               = "${var.project}-${each.key}"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "api" {
  for_each = local.api_functions

  statement {
    sid       = "WriteLogs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.api[each.key].arn}:*"]
  }

  dynamic "statement" {
    for_each = length(each.value.table_actions) > 0 ? [1] : []

    content {
      sid       = "UseTable"
      actions   = each.value.table_actions
      resources = [aws_dynamodb_table.main.arn, "${aws_dynamodb_table.main.arn}/index/*"]
    }
  }
}

resource "aws_iam_role_policy" "api" {
  for_each = local.api_functions

  name   = "permissions"
  role   = aws_iam_role.api[each.key].id
  policy = data.aws_iam_policy_document.api[each.key].json
}

resource "aws_cloudwatch_log_group" "api" {
  for_each = local.api_functions

  name              = "/aws/lambda/${var.project}-${each.key}"
  retention_in_days = 14
}

resource "aws_lambda_function" "api" {
  for_each = local.api_functions

  function_name    = "${var.project}-${each.key}"
  role             = aws_iam_role.api[each.key].arn
  runtime          = "nodejs26.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.api[each.key].output_path
  source_code_hash = data.archive_file.api[each.key].output_base64sha256
  memory_size      = 256
  timeout          = 10

  environment {
    variables = {
      TABLE_NAME   = aws_dynamodb_table.main.name
      NODE_OPTIONS = "--enable-source-maps"
    }
  }

  logging_config {
    log_format = "JSON"
    log_group  = aws_cloudwatch_log_group.api[each.key].name
  }

  depends_on = [aws_iam_role_policy.api]
}

# HTTP API: cheaper and faster than a REST API, with a built-in JWT authorizer.
resource "aws_apigatewayv2_api" "http" {
  name          = var.project
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["https://${aws_cloudfront_distribution.web.domain_name}", "http://localhost:4200"]
    allow_methods = ["GET", "POST", "PUT", "DELETE"]
    allow_headers = ["authorization", "content-type"]
    max_age       = 3600
  }
}

# Rejects requests without a valid Cognito access token before any function runs.
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.http.id
  name             = "cognito"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    issuer   = "https://${aws_cognito_user_pool.main.endpoint}"
    audience = [aws_cognito_user_pool_client.web.id]
  }
}

resource "aws_apigatewayv2_integration" "api" {
  for_each = local.api_functions

  api_id                 = aws_apigatewayv2_api.http.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api[each.key].invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "api" {
  for_each = local.api_functions

  api_id             = aws_apigatewayv2_api.http.id
  route_key          = each.value.route
  target             = "integrations/${aws_apigatewayv2_integration.api[each.key].id}"
  authorization_type = each.value.public ? "NONE" : "JWT"
  authorizer_id      = each.value.public ? null : aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_lambda_permission" "api" {
  for_each = local.api_functions

  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api[each.key].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http.execution_arn}/*/*"
}

resource "aws_cloudwatch_log_group" "api_access" {
  name              = "/aws/apigateway/${var.project}"
  retention_in_days = 14
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http.id
  name        = "$default"
  auto_deploy = true

  # Caps traffic so a runaway client or an attack cannot run up the bill.
  default_route_settings {
    throttling_rate_limit  = 20
    throttling_burst_limit = 50
  }

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.api_access.arn
    format = jsonencode({
      requestId = "$context.requestId"
      ip        = "$context.identity.sourceIp"
      method    = "$context.httpMethod"
      path      = "$context.path"
      status    = "$context.status"
      latencyMs = "$context.responseLatency"
      error     = "$context.authorizer.error"
    })
  }
}

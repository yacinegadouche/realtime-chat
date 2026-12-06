locals {
  websocket_stage     = "live"
  websocket_functions = { for name, function in local.api_functions : name => function if function.ws_route != null }

  # Where functions push messages to connections (built from the API id to avoid a cycle).
  websocket_management_endpoint = "https://${aws_apigatewayv2_api.websocket.id}.execute-api.${var.aws_region}.amazonaws.com/${local.websocket_stage}"
}

# WebSocket API: a persistent connection per browser tab, so the server can push events.
resource "aws_apigatewayv2_api" "websocket" {
  name                       = "${var.project}-realtime"
  protocol_type              = "WEBSOCKET"
  route_selection_expression = "$request.body.action"
}

# Verifies the Cognito access token once, when the connection opens.
resource "aws_apigatewayv2_authorizer" "websocket" {
  api_id           = aws_apigatewayv2_api.websocket.id
  name             = "cognito"
  authorizer_type  = "REQUEST"
  authorizer_uri   = aws_lambda_function.api["ws-authorize"].invoke_arn
  identity_sources = ["route.request.querystring.token"]
}

resource "aws_lambda_permission" "websocket_authorizer" {
  statement_id  = "AllowApiGatewayAuthorize"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api["ws-authorize"].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.websocket.execution_arn}/authorizers/${aws_apigatewayv2_authorizer.websocket.id}"
}

resource "aws_apigatewayv2_integration" "websocket" {
  for_each = local.websocket_functions

  api_id             = aws_apigatewayv2_api.websocket.id
  integration_type   = "AWS_PROXY"
  integration_method = "POST"
  integration_uri    = aws_lambda_function.api[each.key].invoke_arn
}

resource "aws_apigatewayv2_route" "websocket" {
  for_each = local.websocket_functions

  api_id             = aws_apigatewayv2_api.websocket.id
  route_key          = each.value.ws_route
  target             = "integrations/${aws_apigatewayv2_integration.websocket[each.key].id}"
  authorization_type = each.value.ws_route == "$connect" ? "CUSTOM" : "NONE"
  authorizer_id      = each.value.ws_route == "$connect" ? aws_apigatewayv2_authorizer.websocket.id : null
}

resource "aws_lambda_permission" "websocket" {
  for_each = local.websocket_functions

  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api[each.key].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.websocket.execution_arn}/*/*"
}

resource "aws_cloudwatch_log_group" "websocket_access" {
  name              = "/aws/apigateway/${var.project}-realtime"
  retention_in_days = 14
}

resource "aws_apigatewayv2_stage" "websocket" {
  api_id      = aws_apigatewayv2_api.websocket.id
  name        = local.websocket_stage
  auto_deploy = true

  default_route_settings {
    throttling_rate_limit  = 20
    throttling_burst_limit = 50
  }

  # The query string carries the access token: it is deliberately not logged.
  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.websocket_access.arn
    format = jsonencode({
      requestId    = "$context.requestId"
      connectionId = "$context.connectionId"
      eventType    = "$context.eventType"
      routeKey     = "$context.routeKey"
      status       = "$context.status"
      error        = "$context.authorizer.error"
    })
  }

  depends_on = [aws_api_gateway_account.main]
}

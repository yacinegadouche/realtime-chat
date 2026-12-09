output "web_bucket" {
  description = "S3 bucket the Angular build is uploaded to."
  value       = aws_s3_bucket.web.bucket
}

output "web_distribution_id" {
  description = "CloudFront distribution serving the web app."
  value       = aws_cloudfront_distribution.web.id
}

output "web_url" {
  description = "Public URL of the web app."
  value       = "https://${aws_cloudfront_distribution.web.domain_name}"
}


output "aws_region" {
  description = "AWS region of the app stack."
  value       = var.aws_region
}

output "cognito_user_pool_id" {
  description = "Cognito user pool the web app signs users in with."
  value       = aws_cognito_user_pool.main.id
}

output "cognito_user_pool_client_id" {
  description = "Public Cognito app client used by the web app."
  value       = aws_cognito_user_pool_client.web.id
}


output "api_url" {
  description = "Base URL of the HTTP API."
  value       = aws_apigatewayv2_stage.default.invoke_url
}

output "websocket_url" {
  description = "URL the web app opens its realtime connection to."
  value       = aws_apigatewayv2_stage.websocket.invoke_url
}

output "media_url" {
  description = "Base URL photos are served from, followed by their key."
  value       = "https://${aws_cloudfront_distribution.web.domain_name}/"
}

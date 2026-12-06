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

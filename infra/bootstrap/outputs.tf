output "terraform_state_bucket" {
  description = "S3 bucket holding Terraform state for every stack."
  value       = aws_s3_bucket.terraform_state.bucket
}

output "github_plan_role_arn" {
  description = "Role assumed by pull request workflows to run terraform plan."
  value       = aws_iam_role.github_plan.arn
}

output "github_deploy_role_arn" {
  description = "Role assumed by the production environment to deploy."
  value       = aws_iam_role.github_deploy.arn
}

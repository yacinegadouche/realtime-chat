variable "aws_region" {
  description = "AWS region where the project is deployed."
  type        = string
  default     = "us-east-2"
}

variable "project" {
  description = "Project name, used to name and tag resources."
  type        = string
  default     = "realtime-chat"
}

variable "github_repository" {
  description = "GitHub repository allowed to assume the CI/CD roles, as owner/name."
  type        = string
  default     = "yacinegadouche/realtime-chat"
}

variable "monthly_budget_usd" {
  description = "Monthly cost budget, in USD, that triggers email alerts."
  type        = number
  default     = 3
}

variable "budget_alert_email" {
  description = "Email address that receives budget alerts."
  type        = string
  sensitive   = true
}

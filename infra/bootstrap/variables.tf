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

variable "github_oidc_subject_prefix" {
  description = "Prefix of the GitHub OIDC sub claim. GitHub immutable subjects include owner and repository IDs: repo:OWNER@OWNER_ID/REPO@REPO_ID. Read it with: gh api repos/OWNER/REPO/actions/oidc/customization/sub"
  type        = string
  default     = "repo:yacinegadouche@70984620/realtime-chat@1484328606"
}

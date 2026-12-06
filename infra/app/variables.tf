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
  description = "GitHub repository that owns this stack, as owner/name."
  type        = string
  default     = "yacinegadouche/realtime-chat"
}

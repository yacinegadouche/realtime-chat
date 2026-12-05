provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project    = var.project
      ManagedBy  = "terraform"
      Repository = var.github_repository
      Stack      = "bootstrap"
    }
  }
}

terraform {
  backend "s3" {
    bucket       = "realtime-chat-tfstate-62688818ef7e9bd11e7fa7d69d"
    key          = "app/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
}

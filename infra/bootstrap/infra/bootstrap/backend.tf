terraform {
  backend "s3" {
    bucket       = "NOM_DU_BUCKET"
    key          = "bootstrap/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
}

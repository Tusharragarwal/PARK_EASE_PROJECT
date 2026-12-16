output "public_ip"   { value = aws_instance.web.public_ip }
output "app_url"     { value = "http://${aws_instance.web.public_ip}" }
output "instance_id" { value = aws_instance.web.id }
output "buckets"     { value = [for b in aws_s3_bucket.b : b.bucket] }
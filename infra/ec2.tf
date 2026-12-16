data "aws_ami" "al2023" {
  most_recent = true
  owners      = ["amazon"]
  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }
}

resource "aws_key_pair" "deploy" {
  key_name   = "parkease-key-${var.team}"
  public_key = file("${path.module}/parkease-key.pub")
}

resource "aws_instance" "web" {
  ami                         = data.aws_ami.al2023.id
  instance_type               = "t3.micro"
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.web.id]
  key_name                    = aws_key_pair.deploy.key_name
  user_data_replace_on_change = true
  tags                        = { Name = "parkease-${var.team}" }

  user_data = <<-EOF
    #!/bin/bash
    dnf install -y nginx unzip
    mkdir -p /var/www/parkease/releases /var/www/parkease/placeholder
    echo "ParkEase server ready" > /var/www/parkease/placeholder/index.html
    ln -sfn /var/www/parkease/placeholder /var/www/parkease/current
    chown -R ec2-user:ec2-user /var/www/parkease

    cat > /etc/nginx/nginx.conf <<'NGINXCONF'
    user nginx;
    worker_processes auto;
    pid /run/nginx.pid;
    events {}
    http {
      include /etc/nginx/mime.types;
      log_format main '$remote_addr [$time_local] "$request" $status $body_bytes_sent $request_time';
      access_log /var/log/nginx/access.log main;
      server {
        listen 80 default_server;
        root /var/www/parkease/current;
        index index.html;
        location / { try_files $uri $uri/ =404; }
      }
    }
    NGINXCONF

    cat > /opt/release.sh <<'RELEASE'
    #!/bin/bash
    set -e
    ZIP=$1; NAME=$(basename "$ZIP" .zip)
    D=/var/www/parkease/releases/$NAME
    mkdir -p "$D"; unzip -oq "$ZIP" -d "$D"
    ln -sfn "$D" /var/www/parkease/current
    curl -fsS http://localhost/ -o /tmp/health.html
    grep -qi parkease /tmp/health.html
    echo "Released $NAME"
    RELEASE
    chmod +x /opt/release.sh

    systemctl enable --now nginx
  EOF
}
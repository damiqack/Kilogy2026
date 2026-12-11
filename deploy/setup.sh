#!/usr/bin/env bash
# First-time setup of KILOGY on a fresh Ubuntu 24.04 VPS. Run as root from the cloned repo:
#   sudo bash /opt/kilogy/deploy/setup.sh kilogy.co
# Safe to run again; it skips steps that are already done.
set -euo pipefail

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" ]]; then echo "Usage: sudo bash deploy/setup.sh <domain>   (for example kilogy.co)"; exit 1; fi
if [[ $EUID -ne 0 ]]; then echo "Run this as root (sudo)."; exit 1; fi
APP=/opt/kilogy
[[ -f "$APP/deploy/setup.sh" ]] || { echo "Clone the repository to $APP first (see deploy/README.md)."; exit 1; }

echo "== 1/7 System packages"
apt-get update -y
apt-get install -y curl git nginx ufw python3 python3-venv python3-pip certbot python3-certbot-nginx openssl
if ! command -v node >/dev/null || [[ "$(node -v | cut -c2- | cut -d. -f1)" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v && python3 --version

echo "== 2/7 Service user"
id kilogy >/dev/null 2>&1 || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin kilogy

echo "== 3/7 Settings (.env)"
if [[ ! -f "$APP/.env" ]]; then
  sed -e "s/KILOGY_DOMAIN/$DOMAIN/g" \
      -e "s/^JWT_SECRET=__GENERATED__/JWT_SECRET=$(openssl rand -hex 32)/" \
      -e "s/^DEV_API_KEY=__GENERATED__/DEV_API_KEY=kg_live_$(openssl rand -hex 16)/" \
      "$APP/deploy/env.production.example" > "$APP/.env"
  echo "Created $APP/.env. Add OPENAI_API_KEY to it, then run deploy/deploy.sh."
else
  echo "$APP/.env already exists; leaving it as is."
fi
mkdir -p "$APP/services/api/data"
chown -R kilogy:kilogy "$APP"
chmod 600 "$APP/.env"
chmod 700 "$APP/services/api/data"
git config --global --add safe.directory "$APP"

echo "== 4/7 Background services"
cp "$APP/deploy/kilogy-ai.service" "$APP/deploy/kilogy-api.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable kilogy-ai kilogy-api

echo "== 5/7 Build and start"
bash "$APP/deploy/deploy.sh" --no-pull

echo "== 6/7 Nginx"
sed "s/KILOGY_DOMAIN/$DOMAIN/g" "$APP/deploy/nginx-kilogy.conf" > /etc/nginx/sites-available/kilogy
ln -sf /etc/nginx/sites-available/kilogy /etc/nginx/sites-enabled/kilogy
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "== 7/7 Firewall (SSH and web only)"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo
echo "KILOGY is running at http://$DOMAIN"
echo "Next: turn on HTTPS with"
echo "  certbot --nginx -d $DOMAIN -d www.$DOMAIN"

#!/usr/bin/env bash
# Update KILOGY on the server to the latest code on GitHub and restart it.
#   sudo bash /opt/kilogy/deploy/deploy.sh
# --no-pull rebuilds the current code without fetching (setup.sh uses this).
set -euo pipefail
APP=/opt/kilogy
as_app() { sudo -u kilogy -H bash -c "cd '$APP' && $1"; }

if [[ "${1:-}" != "--no-pull" ]]; then
  echo "== Pulling the latest code"
  git -C "$APP" pull --ff-only
  chown -R kilogy:kilogy "$APP"
fi

echo "== AI engine (Python)"
as_app "cd services/ai-engine && ([ -d .venv ] || python3 -m venv .venv) && .venv/bin/pip install -q -r requirements.txt"

echo "== API (Node)"
as_app "cd services/api && npm ci --no-audit --no-fund && npm run build"

echo "== Website (Vite build)"
as_app "cd apps/web && npm ci --no-audit --no-fund && npm run build"

echo "== Restarting"
systemctl restart kilogy-ai kilogy-api
sleep 3
systemctl --no-pager --lines=0 status kilogy-ai kilogy-api | grep -E "kilogy-|Active:"
if curl -fsS http://127.0.0.1:4100/health >/dev/null; then echo "API is up."; else echo "API did not start: run  journalctl -u kilogy-api -n 50"; exit 1; fi

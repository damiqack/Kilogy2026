# Deploying KILOGY to a VPS (Hostinger)

This folder puts KILOGY on one Ubuntu 24.04 server behind Nginx:

```
Visitor → https://kilogy.co → Nginx ─┬─ website: static files in apps/web/dist (built by Vite)
                                      └─ /v1/...: API (Node, 127.0.0.1:4100) → AI engine (Python, 127.0.0.1:4200)
```

Only ports 22 (SSH), 80 and 443 are open. The API and AI engine run as the `kilogy` user under
systemd, so they start on boot and restart if they crash. On the server, quotes and the
Integration Hub need a signed-in staff member, and the browser never calls the AI engine.

| File | Purpose |
|---|---|
| `setup.sh` | First-time install: packages, Node 22, service user, `.env`, build, services, Nginx, firewall |
| `deploy.sh` | Every later update: pull from GitHub, rebuild, restart, health check |
| `nginx-kilogy.conf` | Nginx site: serves the website and passes `/v1` to the API |
| `kilogy-api.service`, `kilogy-ai.service` | systemd services for the API and AI engine |
| `env.production.example` | Template for the server's `/opt/kilogy/.env` |

## Before you start

- The VPS's IP address and root password (or SSH key) from Hostinger hPanel. The VPS should run
  **Ubuntu 24.04** (hPanel › VPS › OS & Panel › Operating System, if it needs changing; this wipes the VPS).
- Access to the domain's DNS settings. Add two **A records** pointing to the VPS IP:
  `@` → IP and `www` → IP. Changes can take up to a few hours.
- The OpenAI API key for the Kilogy project.

## First-time setup

1. Connect to the server from your Mac's Terminal:
   ```
   ssh root@<VPS-IP>
   ```
2. Give the server read-only access to the private GitHub repository with a deploy key:
   ```
   ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519 -C kilogy-vps
   cat ~/.ssh/id_ed25519.pub
   ```
   Copy the printed line. On GitHub open the repository › **Settings › Deploy keys › Add deploy key**,
   paste it, leave **Allow write access** off, and save.
3. Download the code to `/opt/kilogy`:
   ```
   git clone git@github.com:damiqack/Kilogy.git /opt/kilogy
   ```
   Type `yes` if asked to trust github.com.
4. Run the setup (replace the domain if it differs):
   ```
   bash /opt/kilogy/deploy/setup.sh kilogy.co
   ```
   It takes 5–10 minutes and ends with "KILOGY is running at http://kilogy.co".
5. Add the OpenAI key and restart the API:
   ```
   nano /opt/kilogy/.env          # paste the key after OPENAI_API_KEY=, then Ctrl+O, Enter, Ctrl+X
   systemctl restart kilogy-api
   ```
6. Turn on HTTPS (free certificate from Let's Encrypt; renews automatically):
   ```
   certbot --nginx -d kilogy.co -d www.kilogy.co
   ```
   Enter an email for renewal notices, agree to the terms, and choose to redirect HTTP to HTTPS.
7. Open https://kilogy.co, then sign in at https://kilogy.co/login as `superadmin` / `kilogy-demo`.
   **Immediately** create real staff accounts and change or delete the three demo accounts:
   their password is printed in the manuals.

## Updating the live site

After changes are pushed to `main` on GitHub:

```
ssh root@<VPS-IP>
bash /opt/kilogy/deploy/deploy.sh
```

## Day-to-day commands

| Task | Command |
|---|---|
| Are the services running? | `systemctl status kilogy-api kilogy-ai` |
| API log (errors, sign-ins) | `journalctl -u kilogy-api -n 100` |
| AI engine log | `journalctl -u kilogy-ai -n 100` |
| Restart after editing `.env` | `systemctl restart kilogy-api` |
| Nginx log | `tail -n 50 /var/log/nginx/error.log` |
| Back up accounts and inquiries | `tar czf ~/kilogy-data-$(date +%F).tgz -C /opt/kilogy/services/api data` |

Also turn on automatic backups or weekly snapshots in hPanel. `services/api/data` holds the
staff accounts, permissions, company profile and every quote request from the website.

## If something goes wrong

- **"Refusing to start in production"** in the API log: a setting in `/opt/kilogy/.env` is still a
  development value. The message names it; fix it and restart.
- **502 Bad Gateway:** the API is not running. Check `journalctl -u kilogy-api -n 50`.
- **Sign-in says it can't reach the API:** `CORS_ORIGINS` in `.env` must list the exact address
  in the browser bar, including `https://` and `www.` if used.
- **Certbot fails:** the domain's A records don't point to this VPS yet. Check with
  `dig +short kilogy.co` and try again once it shows the VPS IP.

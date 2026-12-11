# HMS — AWS EC2 hosting steps (1 November 2026)

This is a deployment guide, not an executed AWS deployment. Replace every placeholder before running commands. Use the full source ZIP; the Netlify ZIP is a browser-local preview and does not contain a hosted API/database.

Recommended topology: HTTPS domain → Nginx on Ubuntu EC2 → static frontend and localhost Node API → private Amazon RDS MySQL in the same VPC. This is a single application instance; it is not high availability. Size after measuring workload.

1. AWS console: choose the intended region (for example Mumbai ap-south-1). Create an EC2 Ubuntu 24.04 LTS x86_64 instance. An initial staging choice is t3.medium, 30 GB encrypted gp3 storage. This is a sizing starting point, not a capacity guarantee or free-tier promise. Create/download a key pair. Set an AWS budget alert.
2. EC2 security group: SSH 22 only from your current IP; HTTP 80 and HTTPS 443 for intended visitors. Do not expose 4000, 5173, or 3306 publicly. Associate an Elastic IP if using a fixed DNS A record.
3. Create RDS MySQL, database hms, in the same VPC. Public access: No. Allow inbound MySQL 3306 from the EC2 security group only. Enable encryption, backups and deletion protection. Create a database account for this application; use a migration account with required DDL privileges during deploy. Configure TLS with the AWS RDS CA certificate.
4. Point hms.YOUR-DOMAIN.example to the EC2 IP. Replace that example domain everywhere below.
5. Connect using the SSH command displayed by EC2 → Connect. For Ubuntu the user is normally ubuntu. Keep the private key/passwords out of chat and source control.

## Install server dependencies and upload source

Install Node.js 24 LTS from the official Node distribution, and pnpm 10.11.0. Confirm node -v and pnpm -v. Retain the repository lockfiles and Prisma 6.19.3; do not upgrade packages as part of deployment.

Ubuntu packages:

```bash
sudo apt update
sudo apt install -y nginx unzip default-mysql-client certbot python3-certbot-nginx
sudo install -d -o ubuntu -g ubuntu /srv/hms
```

Upload the full source ZIP using scp or your deployment pipeline, then extract it so the actual project paths are `/srv/hms/api` and `/srv/hms/web`. The delivered ZIP contains an HMS-Combined parent folder: account for that when copying. Do not upload Windows node_modules; install dependencies on Ubuntu.

## API environment

Create `/srv/hms/api/.env` privately. Example values:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=4000
CORS_ORIGINS=https://hms.YOUR-DOMAIN.example
DATABASE_URL=mysql://HMS_USER:URL_ENCODED_PASSWORD@RDS_ENDPOINT:3306/hms?sslcert=/etc/hms/rds-ca.pem&sslaccept=strict
LAB_RESULT_TOKEN=REPLACE_WITH_A_LONG_RANDOM_SERVER_SIDE_TOKEN
```

Install the official AWS RDS CA bundle at the sslcert path and verify certificate trust/hostname. URL-encode special characters in database credentials. Do not put database secrets in any VITE_ variable; those are published in frontend assets.

```bash
chmod 600 /srv/hms/api/.env
cd /srv/hms/api
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:deploy
pnpm build
```

Use only `api/prisma/migrations` as the migration source. Do not import db/schema.sql after migrations or run db:reset on the server. `db:seed` loads illustrative patient records: use it only for a deliberately separate staging/demo database, never as a production hospital-data import.

## Create the first administrator

Use a unique real administrator email and strong password, not demo@cdfc/demo. The provisioner refuses to overwrite an existing account.

```bash
cd /srv/hms/api
export HMS_ACCOUNT_EMAIL='YOUR_ADMIN_EMAIL'
export HMS_ACCOUNT_NAME='Hospital Administrator'
export HMS_ACCOUNT_ROLE='super-admin'
read -r -s -p 'New administrator password (12+ characters): ' HMS_ACCOUNT_PASSWORD
printf '\n'
export HMS_ACCOUNT_PASSWORD
node --env-file=.env scripts/provision-account.mjs
unset HMS_ACCOUNT_PASSWORD HMS_ACCOUNT_EMAIL HMS_ACCOUNT_NAME HMS_ACCOUNT_ROLE
```

Create additional accounts through User Management with the intended role/permissions. Do not reuse one shared administrator login across staff.

## Run the API as a service

Run `command -v node` and substitute its absolute output for NODE_ABSOLUTE_PATH below. Save as `/etc/systemd/system/hms-api.service`:

```ini
[Unit]
Description=HMS API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/srv/hms/api
Environment=NODE_ENV=production
ExecStart=NODE_ABSOLUTE_PATH /srv/hms/api/dist/server.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
UMask=0077

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hms-api
sudo systemctl status hms-api
curl --fail http://127.0.0.1:4000/api/health
```

Health must succeed with a working database before continuing. Logs: `sudo journalctl -u hms-api -n 100 --no-pager`. Keep logs private; redact patient data and credentials before sharing.

## Build the live frontend

Create `/srv/hms/web/.env.production`:

```dotenv
VITE_DATA_MODE=server
VITE_API_URL=/api
```

```bash
cd /srv/hms/web
pnpm install --frozen-lockfile
pnpm build
sudo install -d /var/www/hms
sudo cp -a dist/. /var/www/hms/
```

Setting these variables after build will not change an existing Netlify/demo bundle: rebuild from source. The `/api` address keeps frontend and API on one origin, which matches the current cookie-session implementation.

## Nginx and HTTPS

Save `/etc/nginx/sites-available/hms`:

```nginx
server {
    listen 80;
    server_name hms.YOUR-DOMAIN.example;
    root /var/www/hms;
    index index.html;
    client_max_body_size 16m;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
    location = /index.html { add_header Cache-Control "no-cache"; }
    location / { try_files $uri $uri/ /index.html; }
}
```

The proxy_pass intentionally has no trailing URI slash: `/api/...` must reach Express unchanged.

```bash
sudo ln -s /etc/nginx/sites-available/hms /etc/nginx/sites-enabled/hms
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d hms.YOUR-DOMAIN.example
sudo certbot renew --dry-run
```

Resolve any conflicting default virtual-host configuration deliberately; do not overwrite another hosted site. DNS must already resolve to this server for the HTTP certificate challenge. Use HTTPS for login: production session cookies are Secure and will not work correctly over plain HTTP.

## Acceptance before giving staff access

- `/api/health` succeeds over HTTPS. Reload `/login/doctor`, `/login/nurse` and every other role route without a 404.
- Sign in using distinct role accounts. Confirm data persists after refresh and from another browser. Confirm role restrictions.
- Register patient → OP visit → clinical documentation → approval/checklist → complete visit.
- Nurse vitals → doctor view; prescription → stock check → authorization → pharmacy issue; inspect movement history.
- Purchase → reviewed receipt → confirmed eligible stock. Billing → payment/credit settlement → discharge gate.
- Upload/view/edit/delete document and verify permissions and patient context.
- Test real domain CORS, large uploads, print layouts, screen sizes and recovery from API outages.
- Verify backups AND restore into a separate database. Keep deployment artifacts/migration history for rollback. Take a backup before subsequent migrations.

Existing visual/feature gaps in SCREEN-FLOW-REVIEW-2026-11-01.md are not resolved by hosting. External mail/SMS, invoice OCR browser verification, live bed availability and remaining screen acceptance need separate completion. Start as staging; using real hospital data requires completing access/security/operational review.

## Figma comparison prerequisites

- Keep the installed Figma plugin enabled and authenticate its Figma app connection with the account that can open the CDFC HMS file. Installation and account authentication are separate.
- File viewing permission is needed for inspection; grant edit only if changes to Figma are intended. Plan/seat/tool restrictions still apply.
- Supply the file link and page/node scope; this chat already has the CDFC HMS file key and dashboard node 627-3026.
- Currently this chat exposes plugin-management functions but no Figma design-reading tools. Refresh the authenticated connection and retry in a fresh chat/app session if necessary; if tools remain absent, provide the connection error for diagnosis. Do not share a password or private token.
- A successful metadata/screenshot read is the confirmation that design access works. Until then a complete Figma-frame coverage audit cannot be claimed.

References:
- https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EC2_GetStarted.html
- https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/ec2-rds-connect.html
- https://help.figma.com/hc/en-us/articles/39216419318551-Get-started-with-the-Figma-MCP-server
- https://developers.figma.com/docs/figma-mcp-server/plans-access-and-permissions/
- https://developers.openai.com/plugins/deploy/troubleshooting

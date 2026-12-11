# Demo homepage for demo.fortyv.in

The supplied Netlify ZIP is a static demo build. Its entry flow is:

1. Username: democdfc; password: cdfc.
2. Choose one of the 11 workspace roles.
3. Workspace logout returns to role selection. Sign out on the role-selection page returns to the entry form.

This is frontend preview navigation and cannot protect confidential data. Use only sample data. No real backend account/password is created or changed.

## DNS on GoDaddy (when GoDaddy manages the authoritative DNS)

fortyv.in → DNS → Add new record → Type A → Name demo → Value the HMS EC2 Elastic IP → default TTL → Save. Check for an existing demo A/CNAME first; do not create conflicting records. Never enter a placeholder IP.

## Static preview on EC2

Extract the contents of the Netlify ZIP so index.html is directly inside /var/www/hms. Use the supplied Nginx template with server_name demo.fortyv.in and try_files fallback. The /api location is not needed for the static preview; keep it only if an API is separately configured. Configure HTTPS and point DNS to this EC2 instance. No MySQL database is needed for the static preview.

## Live API mode

Building the full source with VITE_DATA_MODE=server and VITE_API_URL=/api uses authenticated backend accounts. It intentionally does not unlock live hospital data using the shared demo password or role chooser. Follow README.md for Node/MySQL setup. The demo username/password are not production credentials.

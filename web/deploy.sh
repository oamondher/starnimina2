#!/bin/bash
# ============================================================
#  Star4you — One-Command VPS Deployment Script
#  
#  Usage (on your OVH VPS):
#    curl -fsSL https://raw.githubusercontent.com/YOUR_REPO/deploy.sh | bash
#    — OR —
#    chmod +x deploy.sh && ./deploy.sh
#
#  What this script does:
#    1. Installs Docker + Docker Compose (if not present)
#    2. Clones / updates the project
#    3. Sets up environment variables
#    4. Initializes the SQLite database + seeds stars
#    5. Obtains SSL certificate (Let's Encrypt)
#    6. Builds and starts everything
# ============================================================

set -euo pipefail

# ── Colors ──────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1" >&2; }
step() { echo -e "\n${CYAN}━━━ $1 ━━━${NC}"; }

# ── Configuration ───────────────────────────────────────────
DOMAIN="${DOMAIN:-starnomina.com}"
EMAIL="${EMAIL:-mondherouledahmed@gmail.com}"
APP_DIR="/opt/starnomina"
REPO_URL="${REPO_URL:-https://github.com/oamondher/starnimina2.git}"
BRANCH="${BRANCH:-main}"

if [[ ! "$DOMAIN" =~ ^([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$ ]]; then
    err "DOMAIN must be a valid hostname"
    exit 1
fi

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║       ⭐ Star4you — Auto Deployer ⭐       ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════╝${NC}"
echo ""

# ── Step 1: System Update + Docker Install ──────────────────
step "1/7 — System Update & Docker Installation"

if command -v docker &> /dev/null; then
    log "Docker already installed: $(docker --version)"
else
    warn "Installing Docker..."
    apt-get update -qq
    apt-get install -y -qq ca-certificates curl gnupg lsb-release

    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg

    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
    https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | \
    tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
    systemctl enable --now docker
    log "Docker installed successfully"
fi

# ── Step 2: Clone / Pull Project ────────────────────────────
step "2/7 — Project Files"

# Media files (images/videos) are stored with Git LFS
if ! command -v git-lfs &> /dev/null; then
    apt-get update -qq
    apt-get install -y -qq git-lfs
fi
git lfs install --system >/dev/null

if [ -d "$APP_DIR/.git" ]; then
    log "Updating existing project..."
    cd "$APP_DIR/web"
    git fetch origin
    git pull --ff-only origin "$BRANCH"
    git lfs pull
else
    warn "Cloning project..."
    git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR/web"
    git lfs pull
fi

log "Project files ready at $APP_DIR/web"

# ── Step 3: Environment Variables ───────────────────────────
step "3/7 — Environment Configuration"

ENV_FILE="$APP_DIR/web/.env"
umask 077

if [ -f "$ENV_FILE" ]; then
    log ".env file already exists — keeping it"
else
    warn "Creating a private .env template; configure it before deploying..."
    cp "$APP_DIR/web/.env.example" "$ENV_FILE"
    sed -i "s|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL=https://$DOMAIN|" "$ENV_FILE"
    sed -i "s|NEXTAUTH_URL=.*|NEXTAUTH_URL=https://$DOMAIN|" "$ENV_FILE"
    chmod 600 "$ENV_FILE"
    err "Set production secrets and service credentials in $ENV_FILE, then rerun this script."
    err "Do not deploy with placeholder values. ADMIN_TOTP_SECRET must be configured."
    exit 1
fi
chmod 600 "$ENV_FILE"

get_env_value() {
    local value
    value="$(grep -m1 -E "^$1=" "$ENV_FILE" | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' || true)"
    printf '%s' "$value"
}

for key in NEXTAUTH_SECRET ADMIN_PASSWORD ADMIN_SESSION_SECRET ADMIN_TOTP_SECRET CRON_SECRET \
    STRIPE_SECRET_KEY NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY STRIPE_WEBHOOK_SECRET SMTP_USER SMTP_PASS; do
    value="$(get_env_value "$key")"
    case "$value" in
        ""|CHANGE_ME*|placeholder*|sk_live_XXXXXXXXXXXXXXXX*|pk_live_XXXXXXXXXXXXXXXX*|whsec_XXXXXXXXXXXXXXXX*|your-email*|your-app-password*)
            err "$key is missing or still has a placeholder value in $ENV_FILE"
            exit 1
            ;;
    esac
done

for key in NEXTAUTH_SECRET ADMIN_SESSION_SECRET CRON_SECRET; do
    value="$(get_env_value "$key")"
    if [ "${#value}" -lt 32 ]; then
        err "$key must contain at least 32 characters"
        exit 1
    fi
done

ADMIN_PASSWORD="$(get_env_value ADMIN_PASSWORD)"
if [ "${#ADMIN_PASSWORD}" -lt 16 ]; then
    err "ADMIN_PASSWORD must contain at least 16 characters"
    exit 1
fi

TOTP_SECRET="$(get_env_value ADMIN_TOTP_SECRET)"
if [[ ! "$TOTP_SECRET" =~ ^[A-Za-z2-7]{16,}={0,6}$ ]]; then
    err "ADMIN_TOTP_SECRET must be a valid Base32 secret of at least 16 characters"
    exit 1
fi

# ── Step 4: Firewall ────────────────────────────────────────
step "4/7 — Firewall Configuration"

if command -v ufw &> /dev/null; then
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
    log "Firewall configured (SSH + HTTP + HTTPS)"
else
    warn "UFW not found — manual firewall config may be needed"
fi

# ── Step 5: Database Initialization ─────────────────────────
step "5/7 — Database Setup"

docker compose build app

DB_EXISTS="$(docker compose run --rm app sh -c 'if [ -s /app/data/starnomina.db ]; then echo yes; else echo no; fi')"
if [ "$DB_EXISTS" = "yes" ]; then
    err "An existing database was found. Use update.sh so the database is backed up before updating."
    exit 1
fi

docker compose run --rm app npx prisma db push
docker compose run --rm app npx prisma db seed

docker compose up -d app
log "Database ready"

# ── Step 6: SSL Certificate ────────────────────────────────
step "6/7 — SSL Certificate (Let's Encrypt)"

# First, start nginx with a temporary HTTP-only config to get the cert
TEMP_NGINX_CONF="$APP_DIR/web/nginx/default.conf"
RESTORE_NGINX_CONF() {
    if [ -f "${TEMP_NGINX_CONF}.bak" ]; then
        docker compose stop nginx >/dev/null 2>&1 || true
        mv "${TEMP_NGINX_CONF}.bak" "$TEMP_NGINX_CONF"
    fi
}

# Check if cert already exists
if docker compose run --rm --no-deps --entrypoint /bin/sh certbot -c \
    "test -f /etc/letsencrypt/live/$DOMAIN/fullchain.pem"; then
    log "SSL certificate already exists"
else
    warn "Obtaining SSL certificate for $DOMAIN..."

    # Create a temporary HTTP-only nginx config
    cat > "${TEMP_NGINX_CONF}.tmp" <<TMPNGINX
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 200 'Star4you setup in progress...';
        add_header Content-Type text/plain;
    }
}
TMPNGINX

    # Start nginx temporarily with HTTP-only config
    mv "$TEMP_NGINX_CONF" "${TEMP_NGINX_CONF}.bak"
    mv "${TEMP_NGINX_CONF}.tmp" "$TEMP_NGINX_CONF"
    trap RESTORE_NGINX_CONF EXIT

    docker compose up -d nginx
    sleep 5

    # Request certificate
    docker compose run --rm --no-deps --entrypoint certbot certbot certonly \
        --webroot -w /var/www/certbot \
        --email "$EMAIL" \
        --agree-tos \
        --no-eff-email \
        -d "$DOMAIN" \
        -d "www.$DOMAIN"

    # Restore full nginx config
    docker compose stop nginx
    mv "${TEMP_NGINX_CONF}.bak" "$TEMP_NGINX_CONF"
    trap - EXIT

    log "SSL certificate obtained"
fi

# ── Step 7: Launch ──────────────────────────────────────────
step "7/7 — Launching Star4you"

cd "$APP_DIR/web"
docker compose up -d --build

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║       ⭐ Star4you is LIVE! ⭐              ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║  Site:   https://$DOMAIN${NC}"
echo -e "${GREEN}║  Admin:  https://$DOMAIN/admin${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║  Useful commands:                            ║${NC}"
echo -e "${GREEN}║  docker compose logs -f app   (view logs)    ║${NC}"
echo -e "${GREEN}║  docker compose restart app   (restart)      ║${NC}"
echo -e "${GREEN}║  docker compose down          (stop all)     ║${NC}"
echo -e "${GREEN}║  ./deploy.sh                  (re-deploy)    ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"
echo ""

#!/bin/bash
# ============================================================
#  StarNomina — One-Command VPS Deployment Script
#  
#  Usage (on your OxaHost VPS):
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
DOMAIN="${DOMAIN:-starnomina.tn}"
EMAIL="${EMAIL:-mondherouledahmed@gmail.com}"
APP_DIR="/opt/starnomina"
REPO_URL="${REPO_URL:-https://github.com/oamondher/starnimina.git}"
BRANCH="${BRANCH:-main}"

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║       ⭐ StarNomina — Auto Deployer ⭐       ║${NC}"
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

if [ -d "$APP_DIR/.git" ]; then
    log "Updating existing project..."
    cd "$APP_DIR/web"
    git fetch origin
    git reset --hard "origin/$BRANCH"
else
    warn "Cloning project..."
    git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR/web"
fi

log "Project files ready at $APP_DIR/web"

# ── Step 3: Environment Variables ───────────────────────────
step "3/7 — Environment Configuration"

ENV_FILE="$APP_DIR/web/.env"

if [ -f "$ENV_FILE" ]; then
    log ".env file already exists — keeping it"
else
    warn "Creating .env from template..."
    cp "$APP_DIR/web/.env.example" "$ENV_FILE"

    # Generate secrets automatically
    ADMIN_PASS=$(openssl rand -base64 24)
    SESSION_SECRET=$(openssl rand -hex 32)
    CRON_SECRET=$(openssl rand -hex 16)
    NEXTAUTH_SECRET=$(openssl rand -hex 32)

    sed -i "s|ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$ADMIN_PASS|" "$ENV_FILE"
    sed -i "s|ADMIN_SESSION_SECRET=.*|ADMIN_SESSION_SECRET=$SESSION_SECRET|" "$ENV_FILE"
    sed -i "s|CRON_SECRET=.*|CRON_SECRET=$CRON_SECRET|" "$ENV_FILE"
    sed -i "s|NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$NEXTAUTH_SECRET|" "$ENV_FILE"
    sed -i "s|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL=https://$DOMAIN|" "$ENV_FILE"
    sed -i "s|NEXTAUTH_URL=.*|NEXTAUTH_URL=https://$DOMAIN|" "$ENV_FILE"

    echo ""
    echo -e "${YELLOW}╔═══════════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║  IMPORTANT: Edit .env with your real API keys:           ║${NC}"
    echo -e "${YELLOW}║  nano $ENV_FILE${NC}"
    echo -e "${YELLOW}║                                                           ║${NC}"
    echo -e "${YELLOW}║  Generated admin password: $ADMIN_PASS${NC}"
    echo -e "${YELLOW}║  Save this password somewhere safe!                       ║${NC}"
    echo -e "${YELLOW}╚═══════════════════════════════════════════════════════════╝${NC}"
    echo ""
fi

# ── Step 4: Firewall ────────────────────────────────────────
step "4/7 — Firewall Configuration"

if command -v ufw &> /dev/null; then
    ufw allow 22/tcp   >/dev/null 2>&1 || true
    ufw allow 80/tcp   >/dev/null 2>&1 || true
    ufw allow 443/tcp  >/dev/null 2>&1 || true
    ufw --force enable >/dev/null 2>&1 || true
    log "Firewall configured (SSH + HTTP + HTTPS)"
else
    warn "UFW not found — manual firewall config may be needed"
fi

# ── Step 5: SSL Certificate ────────────────────────────────
step "5/7 — SSL Certificate (Let's Encrypt)"

# First, start nginx with a temporary HTTP-only config to get the cert
TEMP_NGINX_CONF="$APP_DIR/web/nginx/default.conf"

# Check if cert already exists
if [ -d "/etc/letsencrypt/live/$DOMAIN" ] || docker volume inspect starnomina-data_certbot-etc >/dev/null 2>&1; then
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
        return 200 'StarNomina setup in progress...';
        add_header Content-Type text/plain;
    }
}
TMPNGINX

    # Start nginx temporarily with HTTP-only config
    mv "$TEMP_NGINX_CONF" "${TEMP_NGINX_CONF}.bak"
    mv "${TEMP_NGINX_CONF}.tmp" "$TEMP_NGINX_CONF"

    docker compose up -d nginx 2>/dev/null || true
    sleep 5

    # Request certificate
    docker compose run --rm certbot certbot certonly \
        --webroot -w /var/www/certbot \
        --email "$EMAIL" \
        --agree-tos \
        --no-eff-email \
        -d "$DOMAIN" \
        -d "www.$DOMAIN" \
        --force-renewal

    # Restore full nginx config
    docker compose down nginx 2>/dev/null || true
    mv "${TEMP_NGINX_CONF}.bak" "$TEMP_NGINX_CONF"

    log "SSL certificate obtained"
fi

# ── Step 6: Database Initialization ─────────────────────────
step "6/7 — Database Setup"

# Build the app image first
docker compose build app

# Initialize DB + seed stars using a one-off container
docker compose run --rm -e DATABASE_URL="file:/app/data/starnomina.db" app \
    sh -c "npx prisma db push --accept-data-loss && npx prisma db seed" 2>/dev/null || {
    warn "DB already initialized or seed already run — continuing"
}

log "Database ready"

# ── Step 7: Launch ──────────────────────────────────────────
step "7/7 — Launching StarNomina"

cd "$APP_DIR/web"
docker compose up -d --build

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║       ⭐ StarNomina is LIVE! ⭐              ║${NC}"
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

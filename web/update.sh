#!/bin/bash
# ============================================================
#  Star4you — Quick Update Script
#  Run this after pushing code changes to re-deploy
#  Usage: ./update.sh
# ============================================================

set -euo pipefail
umask 077

CYAN='\033[0;36m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${CYAN}⭐ Star4you — Updating...${NC}"

cd /opt/starnomina/web

# Pull latest code
echo -e "${CYAN}[1/3]${NC} Pulling latest code..."
git pull --ff-only origin main
git lfs pull

# Rebuild and restart (zero-downtime with --build)
echo -e "${CYAN}[2/3]${NC} Rebuilding containers..."
docker compose build app

echo -e "${CYAN}[3/3]${NC} Updating database and restarting..."
docker compose stop app
BACKUP_DIR="/opt/starnomina/backups"
BACKUP_FILE="$BACKUP_DIR/starnomina-$(date -u +%Y%m%dT%H%M%SZ).db"
install -d -m 700 "$BACKUP_DIR"
docker compose cp app:/app/data/starnomina.db "$BACKUP_FILE"
docker compose run --rm app npx prisma db push
docker compose up -d app

# nginx/default.conf is a single-file bind mount: git replaces the file (new
# inode) so a reload would keep the old config — restart to re-bind it.
docker compose restart nginx

echo -e "\n${GREEN}[✓] Star4you updated successfully!${NC}"
echo -e "${GREEN}    View logs: docker compose logs -f app${NC}"

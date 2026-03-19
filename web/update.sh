#!/bin/bash
# ============================================================
#  StarNomina — Quick Update Script
#  Run this after pushing code changes to re-deploy
#  Usage: ./update.sh
# ============================================================

set -euo pipefail

CYAN='\033[0;36m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${CYAN}⭐ StarNomina — Updating...${NC}"

cd /opt/starnomina/web

# Pull latest code
echo -e "${CYAN}[1/3]${NC} Pulling latest code..."
git pull origin main

# Rebuild and restart (zero-downtime with --build)
echo -e "${CYAN}[2/3]${NC} Rebuilding containers..."
docker compose build app

echo -e "${CYAN}[3/3]${NC} Restarting services..."
docker compose up -d app

# Run any pending DB migrations
docker compose exec app sh -c "npx prisma db push --accept-data-loss" 2>/dev/null || true

echo -e "\n${GREEN}[✓] StarNomina updated successfully!${NC}"
echo -e "${GREEN}    View logs: docker compose logs -f app${NC}"

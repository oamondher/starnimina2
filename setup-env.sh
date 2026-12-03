#!/bin/bash
set -euo pipefail

APP_DIR="/opt/starnomina/web"
ENV_FILE="$APP_DIR/.env"

if [ ! -f "$APP_DIR/.env.example" ]; then
    echo "Missing environment template: $APP_DIR/.env.example" >&2
    exit 1
fi

if [ -e "$ENV_FILE" ]; then
    echo "Refusing to overwrite existing $ENV_FILE" >&2
    exit 1
fi

umask 077
cp "$APP_DIR/.env.example" "$ENV_FILE"
chmod 600 "$ENV_FILE"

echo "Created $ENV_FILE with owner-only permissions."
echo "Set production credentials and secrets in this file before deployment."

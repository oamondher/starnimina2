#!/bin/bash
# Generate production .env for starnomina.tn
NEXTAUTH_SEC=$(openssl rand -hex 32)
ADMIN_PASS=$(openssl rand -base64 18)
ADMIN_SESS=$(openssl rand -hex 32)
CRON_SEC=$(openssl rand -hex 16)

cat > /opt/starnomina/.env << EOF
DATABASE_URL="file:/app/data/starnomina.db"
NEXTAUTH_SECRET=$NEXTAUTH_SEC
NEXTAUTH_URL=https://starnomina.tn
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
STRIPE_SECRET_KEY=placeholder_not_configured
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=placeholder_not_configured
STRIPE_WEBHOOK_SECRET=placeholder_not_configured
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=mondherouledahmed@gmail.com
SMTP_PASS=GMAIL_APP_PASSWORD_HERE
EMAIL_FROM="Star4you <noreply@starnomina.tn>"
NEXT_PUBLIC_APP_URL=https://starnomina.tn
NEXT_PUBLIC_APP_NAME=Star4you
ADMIN_PASSWORD=$ADMIN_PASS
ADMIN_SESSION_SECRET=$ADMIN_SESS
ADMIN_TOTP_SECRET=
CRON_SECRET=$CRON_SEC
EOF

echo "============================================"
echo "  Production .env created!"
echo "  ADMIN_PASSWORD=$ADMIN_PASS"
echo "  Save this password somewhere safe!"
echo "============================================"

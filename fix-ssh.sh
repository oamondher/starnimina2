#!/bin/bash
set -e
echo "=== FIX SSH START ==="

# 1. Backup config actuelle
cp /etc/ssh/sshd_config /etc/ssh/sshd_config.broken.$(date +%s) 2>/dev/null || true

# 2. Reinstall openssh-server (regenere config par defaut)
DEBIAN_FRONTEND=noninteractive apt-get install --reinstall -y openssh-server

# 3. Ecrit une config minimale propre
cat > /etc/ssh/sshd_config <<'EOF'
Include /etc/ssh/sshd_config.d/*.conf
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
UsePAM yes
X11Forwarding yes
PrintMotd no
AcceptEnv LANG LC_*
Subsystem sftp /usr/lib/openssh/sftp-server
ClientAliveInterval 60
ClientAliveCountMax 3
EOF

# 4. Nettoie d'eventuels drop-in problematiques
rm -f /etc/ssh/sshd_config.d/*.conf 2>/dev/null || true

# 5. Reset UFW propre
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 6. Test + restart
sshd -t
systemctl daemon-reload
systemctl restart ssh
systemctl enable ssh

echo "=== STATUS ==="
ss -tlnp | grep :22 || echo "WARN: sshd not listening on 22"
systemctl is-active ssh
echo "=== FIX SSH DONE ==="

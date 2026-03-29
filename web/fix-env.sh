#!/bin/bash
sed -i 's|^SMTP_USER=.*|SMTP_USER=montherhamdi33@gmail.com|' /opt/starnomina/.env
sed -i 's|^SMTP_PASS=.*|SMTP_PASS=krlyhclaaxcyafsz|' /opt/starnomina/.env
sed -i 's|^EMAIL_FROM=.*|EMAIL_FROM="Star4you <montherhamdi33@gmail.com>"|' /opt/starnomina/.env
grep -E 'SMTP|EMAIL' /opt/starnomina/.env

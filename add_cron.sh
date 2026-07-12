#!/bin/bash
# Add capsule cron job
(crontab -l 2>/dev/null; echo '0 * * * * curl -s -H "Authorization: Bearer 1d6b7632d38391db51ce02236114f574" https://starnomina.tn/api/cron/capsules >> /var/log/capsule-cron.log 2>&1') | crontab -
echo "CRON_SET"
crontab -l | grep capsule

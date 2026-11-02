#!/usr/bin/env bash
set -euo pipefail
: "${CPANEL_HOST:?}" "${CPANEL_USER:?}" "${CPANEL_SSH_KEY:?}" "${CPANEL_KNOWN_HOSTS:?}" "${CPANEL_WEB_ROOT:?}" "${CPANEL_PRIVATE_ROOT:?}"
port=${CPANEL_PORT:-22}
[[ "$port" =~ ^[0-9]+$ && "$CPANEL_USER" =~ ^[a-zA-Z0-9_-]+$ && "$CPANEL_HOST" =~ ^[a-zA-Z0-9.-]+$ ]] || exit 2
for dest in "$CPANEL_WEB_ROOT" "$CPANEL_PRIVATE_ROOT"; do
  [[ "$dest" =~ ^/home/[a-zA-Z0-9_./-]+$ && "$dest" != *'..'* && "$dest" != */ ]] || exit 2
done
[[ "$CPANEL_WEB_ROOT" == */trk-tracking && "$CPANEL_PRIVATE_ROOT" != *public_html* && "$CPANEL_PRIVATE_ROOT" != "$CPANEL_WEB_ROOT" ]] || exit 2
keydir=$(mktemp -d)
trap 'rm -f "$keydir/key" "$keydir/known_hosts"; rmdir "$keydir"' EXIT
chmod 700 "$keydir"
printf '%s\n' "$CPANEL_SSH_KEY" > "$keydir/key"
printf '%s\n' "$CPANEL_KNOWN_HOSTS" > "$keydir/known_hosts"
chmod 600 "$keydir/key" "$keydir/known_hosts"
sshargs=(-p "$port" -i "$keydir/key" -o BatchMode=yes -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=$keydir/known_hosts")
remote="$CPANEL_USER@$CPANEL_HOST"
ssh "${sshargs[@]}" "$remote" bash -s -- "$CPANEL_WEB_ROOT" "$CPANEL_PRIVATE_ROOT" <<'REMOTE'
set -euo pipefail
web=$1; private=$2
test -f "$web/index.php"; test -f "$private/config.php"; test -f "$private/core.php"
php -l "$private/core.php" >/dev/null
backup="$private/deployment-backups/$(date -u +%Y%m%dT%H%M%SZ)-$$"
umask 077
mkdir -p "$backup"
cp "$private/core.php" "$backup/core.php"
if test -f "$web/index.html"; then cp "$web/index.html" "$backup/index.html"; fi
REMOTE
export RSYNC_RSH="ssh -p $port -i $keydir/key -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$keydir/known_hosts"
# No deletion: retain old hashed assets for browser sessions and rollback.
rsync -rt output/cpanel-release/public/assets/ "$remote:$CPANEL_WEB_ROOT/assets/"
rsync -rt output/cpanel-release/public/PiGPS.apk "$remote:$CPANEL_WEB_ROOT/PiGPS.apk"
rsync -rt output/cpanel-release/private/core.php "$remote:$CPANEL_PRIVATE_ROOT/core.php.incoming"
rsync -rt output/cpanel-release/public/index.html "$remote:$CPANEL_WEB_ROOT/index.html.incoming"
ssh "${sshargs[@]}" "$remote" bash -s -- "$CPANEL_WEB_ROOT" "$CPANEL_PRIVATE_ROOT" <<'REMOTE'
set -euo pipefail
web=$1; private=$2
php -l "$private/core.php.incoming"
chmod 600 "$private/core.php.incoming"
chmod 644 "$web/index.html.incoming"
mv "$private/core.php.incoming" "$private/core.php"
mv "$web/index.html.incoming" "$web/index.html"
REMOTE
curl --fail --silent --show-error https://navionrobotics.com/trk-tracking/pi-gps/health.php

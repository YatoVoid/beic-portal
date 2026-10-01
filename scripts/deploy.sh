#!/bin/bash
# Deploys the latest main on the server. Run as an admin: sudo bash /srv/beic-portal/app/scripts/deploy.sh
set -euo pipefail

ROOT=/srv/beic-portal
APP=$ROOT/app
BACKUPS=$ROOT/backups
PORT=3100
as_beic() { sudo -u beic bash -c "cd $APP && $1"; }

if [ -n "$(as_beic 'git status --porcelain --untracked-files=no')" ]; then
  echo "tracked files were edited on the server; commit them in the repo instead" >&2
  exit 1
fi

# Uploads live outside the checkout so a re-clone or git clean can't remove them.
if [ ! -L "$APP/storage" ]; then
  echo "$APP/storage should be a symlink to $ROOT/storage" >&2
  exit 1
fi

stamp=$(date +%F-%H%M%S)
as_beic "umask 077 && pg_dump -Fc -f $BACKUPS/pre-deploy-$stamp.dump \"\$(grep -oP '(?<=^DATABASE_URL=).*' .env)\""
sudo -u beic tar -czf "$BACKUPS/pre-deploy-$stamp-storage.tgz" -C "$ROOT" storage
echo "backup: $BACKUPS/pre-deploy-$stamp.dump"

as_beic 'git pull --ff-only && npm ci --no-audit --no-fund'
# Before the build, so a refused or failed migration leaves the running build untouched.
as_beic 'node db/migrate.mjs'
as_beic 'npm run build'

systemctl restart beic-portal
for _ in $(seq 30); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PORT/login)" = 200 ]; then
    echo "deployed $(as_beic 'git log --oneline -1')"
    exit 0
  fi
  sleep 1
done
echo "app did not come up; recent logs:" >&2
journalctl -u beic-portal -n 40 --no-pager >&2
exit 1

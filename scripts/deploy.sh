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

# Uploads must live outside the checkout so a re-clone or git clean can't remove them.
storage_dir=$(as_beic "grep -oP '(?<=^STORAGE_DIR=).*' .env" || true)
case "$storage_dir" in
  "" | "$APP"/*)
    echo "set STORAGE_DIR in $APP/.env to a folder outside $APP (e.g. $ROOT/storage)" >&2
    exit 1 ;;
esac

stamp=$(date +%F-%H%M%S)
as_beic "umask 077 && pg_dump -Fc -f $BACKUPS/pre-deploy-$stamp.dump \"\$(grep -oP '(?<=^DATABASE_URL=).*' .env)\""
sudo -u beic tar -czf "$BACKUPS/pre-deploy-$stamp-storage.tgz" -C "$(dirname "$storage_dir")" "$(basename "$storage_dir")"
echo "backup: $BACKUPS/pre-deploy-$stamp.dump"

previous=$(as_beic 'git rev-parse HEAD')

up() {
  for _ in $(seq 30); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PORT/login)" = 200 ] && return 0
    sleep 1
  done
  return 1
}

# A failed build has already overwritten .next, so the running app breaks too. Rebuild the previous commit.
rollback() {
  echo "deploy failed, rolling back to $previous" >&2
  as_beic "git reset -q --hard $previous && npm ci --no-audit --no-fund && npm run build"
  systemctl restart beic-portal
  if up; then echo "rolled back; the site is running $previous" >&2; else echo "ROLLBACK DID NOT COME UP, check journalctl -u beic-portal" >&2; fi
  exit 1
}
trap rollback ERR

as_beic 'git pull --ff-only && npm ci --no-audit --no-fund'
# Before the build, so a refused migration fails while the running build is still intact.
as_beic 'node db/migrate.mjs'
as_beic 'npm run build'
systemctl restart beic-portal
if ! up; then
  journalctl -u beic-portal -n 40 --no-pager >&2
  false
fi
trap - ERR
echo "deployed $(as_beic 'git log --oneline -1')"

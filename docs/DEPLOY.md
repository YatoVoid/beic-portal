# Deploying BEIC Portal to the shared server

Runbook for putting the portal on the owner's own server over SSH.
First used for a real deploy on 2026-10-01. Correct this file wherever
reality differs, and commit the fix.

## Hard rules

The server already runs other services and websites that belong to the
owner. Breaking any of them is worse than not deploying the portal.

1. **Look before touching.** Do the discovery phase in full, read-only,
   and show the owner the findings and the plan before changing anything.
2. **Only add, never modify shared config in place.** New nginx/Caddy site
   file, new systemd unit, new Postgres role and database, new directory.
   Don't edit another site's config, don't change global proxy settings,
   don't upgrade or remove system packages other things depend on.
3. **Validate before reload, reload not restart.** `nginx -t` then
   `systemctl reload nginx`. `caddy validate` then `systemctl reload caddy`.
   Never `restart` a shared proxy or database: a restart drops every other
   site's connections, and a bad config on restart takes them all down.
4. **Back up every shared file before editing it**:
   `sudo cp file file.bak.$(date +%F-%H%M)`. Say which files were touched.
5. **Don't take ports someone else uses.** Check with `ss -ltnp` first.
6. **Ask before anything that affects other services**: installing or
   upgrading Postgres, Node, nginx, or Docker; firewall changes;
   certbot runs that could touch other certificates; reboots.
7. **Never `pkill -f` broad patterns** like `node` or `next`. Other apps on
   the box are probably Node too. Stop things by systemd unit or exact PID.
8. **Secrets stay on the server.** No passwords, `.env` contents, IPs, or
   SSH details in this repo or commit messages. Server specifics go in
   private notes (see "After deploying").

## Phase 1: discovery (read-only)

Run these and summarize them for the owner. Change nothing yet.

```bash
# machine
uname -a; cat /etc/os-release; nproc; free -h; df -h
# who is listening where (ports in use by other services)
sudo ss -ltnp
# reverse proxy: which one runs, and how sites are laid out
systemctl is-active nginx caddy apache2 traefik 2>/dev/null
ls /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null; ls /etc/caddy 2>/dev/null
sudo nginx -T 2>/dev/null | grep -E "server_name|listen|proxy_pass|root" | sort -u
# how other apps are run
systemctl list-units --type=service --state=running --no-pager
ls /etc/systemd/system/*.service
which pm2 docker 2>/dev/null; pm2 ls 2>/dev/null; docker ps 2>/dev/null
# runtimes and databases
node -v; npm -v; which psql; systemctl is-active postgresql 2>/dev/null
sudo -u postgres psql -Atc "select version()" 2>/dev/null
sudo -u postgres psql -Atc "\l" 2>/dev/null
# TLS
sudo certbot certificates 2>/dev/null
# firewall
sudo ufw status verbose 2>/dev/null
# where existing apps live (follow the same convention)
ls /srv /opt /var/www 2>/dev/null
```

Decide from what you find, and **follow the conventions already on the
server** rather than the defaults below:

| Question | Default if the server has no convention |
|---|---|
| Reverse proxy | Whichever one is already serving the other sites. Don't install a second one. |
| Process manager | systemd unit. Use pm2 or Docker only if every other app already does. |
| App directory | `/srv/beic-portal` |
| App user | dedicated `beic` system user, no login shell |
| App port | first free port from 3100 up (check `ss -ltnp`) |
| Postgres | existing server if one runs (new role + database only). Otherwise ask before installing. |
| Node | the version the repo needs (Node 20+, developed on 26). If the system Node is older and other apps rely on it, don't upgrade it: ask, and prefer a per-app Node (nvm/fnm for the `beic` user, or the official tarball under `/opt`). |

## Phase 2: prerequisites to confirm with the owner

- The domain or subdomain to use, and that its DNS A/AAAA record already
  points at this server (`dig +short <domain>`). Don't request a
  certificate until DNS resolves here, or certbot fails and may retry
  into rate limits.
- Whether the repo should be cloned with a deploy key (the GitHub repo
  `YatoVoid/beic-portal` is private). Create a read-only deploy key for
  the `beic` user and have the owner add it on GitHub.
- Which branch to deploy.
- Whether to seed demo data. For a real launch, don't: the seed creates
  accounts with known passwords (see README). Create the real teacher
  account instead, as `beic` in the app directory:
  `node db/set-teacher.mjs <email> <full name>`. It prints a generated
  password. Run it again on an existing teacher to reset the password and
  sign them out everywhere.

## Phase 3: known gaps in the app

- **Document paths are absolute.** `student_documents.storage_path` stores
  the full path under `process.cwd()/storage`. Moving the app directory
  breaks every existing download. Pick the final directory once and keep
  it.
- **Login throttling is in memory.** 5 failures per email or 20 per IP in
  15 minutes blocks further attempts. It resets on restart and assumes a
  single app process. The client IP comes from `X-Real-IP`, so the proxy
  must set it.
- Session cookie is `httpOnly`, `sameSite=lax`, and `secure` when
  `NODE_ENV=production`. The systemd unit must set `NODE_ENV=production`,
  and login only sticks over HTTPS.

## Phase 4: install

Adjust names and paths to what Phase 1 decided.

```bash
# user and directory
sudo useradd --system --create-home --home-dir /srv/beic-portal --shell /usr/sbin/nologin beic
sudo -u beic -s /bin/bash   # work as the app user from here, where noted

# code (as beic)
git clone git@github.com:YatoVoid/beic-portal.git /srv/beic-portal/app
cd /srv/beic-portal/app && git checkout <branch>
```

Database (existing Postgres, least privilege: the app owns its own
database and nothing else, no superuser, no CREATEDB):

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE beic LOGIN PASSWORD '<generate: openssl rand -base64 32>';
CREATE DATABASE beic OWNER beic;
REVOKE ALL ON DATABASE beic FROM PUBLIC;
SQL
```

`/srv/beic-portal/app/.env`, mode 600, owned by `beic`:

```
DATABASE_URL=postgres://beic:<password>@127.0.0.1:5432/beic
SESSION_COOKIE_NAME=beic_session
STORAGE_DIR=/srv/beic-portal/storage
```

Build and migrate (as beic, in the app directory):

```bash
npm ci                      # see the lockfile note below if this refuses
npm run build
npm run db:migrate          # creates all tables; safe to re-run
mkdir -p /srv/beic-portal/storage && chmod 700 /srv/beic-portal/storage
```

If `npm ci` says the lockfile is out of sync, the server's npm is older
than the one that wrote `package-lock.json`. Regenerate it locally with
the server's npm version (`npx npm@<version> install --package-lock-only`),
commit, and pull.

`npm start` also runs migrations before starting, so this is just to see
any failure up front.

systemd unit `/etc/systemd/system/beic-portal.service`:

```ini
[Unit]
Description=BEIC Portal
After=network.target postgresql.service

[Service]
Type=simple
User=beic
Group=beic
WorkingDirectory=/srv/beic-portal/app
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start -- -p <chosen port> -H 127.0.0.1
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

`-H 127.0.0.1` keeps the app off the public interface, so only the proxy
reaches it (`next start` binds 0.0.0.0 by default). The flags land after
`next start` because npm appends them to the end of the `start` script.
If Node isn't at `/usr/bin`, use the real path to `npm`.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now beic-portal
systemctl status beic-portal --no-pager
curl -sI http://127.0.0.1:<port>/login     # expect 200
```

Proxy, nginx version. New file `/etc/nginx/sites-available/beic-portal`,
then symlink into `sites-enabled` (or `conf.d/beic-portal.conf`, matching
the server's layout):

```nginx
server {
    listen 80;
    server_name <domain>;

    client_max_body_size 11m;

    location / {
        proxy_pass http://127.0.0.1:<port>;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx --redirect -d <domain> -d www.<domain>   # only these names, never a bare `certbot --nginx`
sudo nginx -t && sudo systemctl reload nginx
```

After certbot, add HSTS to this site's HTTPS server block only. If the
server has a shared `snippets/security-headers.conf` (with HSTS), include
that, as the other sites do. Otherwise:
`add_header Strict-Transport-Security "max-age=31536000" always;`

When writing root-owned files over a non-interactive SSH session, write a
temp file and `sudo install -m 644 -o root -g root tmp dest`. Piping a
password into `sudo -S tee dest <<EOF` sends the password into the file
instead of the heredoc.

Caddy version: add a block for this domain only, `caddy validate`, then
reload. Caddy gets the certificate by itself.

```
<domain> {
    request_body {
        max_size 11MB
    }
    reverse_proxy 127.0.0.1:<port>
}
```

## Phase 5: verify

- `https://<domain>/login` loads, valid certificate, HTTP redirects to HTTPS.
- Log in, open a student, **View all data**, add and remove a school.
- Upload a document over 1MB and download it again (after the Phase 3 fix).
- Log out, and check the session cookie has `Secure`, `HttpOnly`, `SameSite=Lax`.
- **Every other site on the server still works.** Re-check each
  `server_name` found in Phase 1 with `curl -sI https://<other-site>`, and
  `ss -ltnp` shows the same listeners as before plus the new one.
- `journalctl -u beic-portal -n 50 --no-pager` has no errors.

## Backups

Two things hold data: the database and `storage/` (uploaded documents and
avatars). Back up both, together.

`pg_dump beic` as `beic` fails because Postgres only allows password
logins over TCP here, so the job reads `DATABASE_URL` from `.env`.
`/srv/beic-portal/backup.sh` (root-owned, mode 750, group `beic`):

```bash
#!/bin/bash
set -euo pipefail
umask 077
cd /srv/beic-portal/app
DATABASE_URL=$(grep -oP '(?<=^DATABASE_URL=).*' .env)
d=$(date +%F)
pg_dump -Fc -f /srv/beic-portal/backups/db-$d.dump "$DATABASE_URL"
tar -czf /srv/beic-portal/backups/storage-$d.tgz -C /srv/beic-portal storage
find /srv/beic-portal/backups -type f -mtime +14 -delete
```

`/etc/cron.d/beic-portal-backup`:

```
15 3 * * * beic /srv/beic-portal/backup.sh
```

Keep a copy off the server too; a backup on the same disk doesn't survive
the disk. Test a restore once into a scratch database
(`pg_restore -d <scratch> db-<date>.dump`) before trusting it.

## Updating later

```bash
sudo bash /srv/beic-portal/app/scripts/deploy.sh
```

It refuses to run if tracked files were edited on the server, takes a
timestamped backup of the database and uploads into
`/srv/beic-portal/backups/pre-deploy-*`, pulls `main` (fast-forward only),
installs, runs migrations, builds, restarts, and waits for `/login` to
answer. If anything after the pull fails, it resets to the previous
commit, rebuilds, and restarts, because a failed `next build` has already
overwritten the files the running app serves.

### What keeps live data safe

Code comes from git. Data never does, in either direction.

- **Database.** Lives only in the server's Postgres. Nothing in a deploy
  writes rows. Local runs use their own throwaway database.
- **Uploads.** Live in `STORAGE_DIR` from `.env`, set to
  `/srv/beic-portal/storage`, outside the checkout, so a pull,
  `git clean`, or a fresh clone can't touch them. The deploy script stops
  if `STORAGE_DIR` is unset or inside the checkout. Don't use a symlink
  from `app/storage` instead: Turbopack follows it during the build and
  fails because it points outside the project.
- **Secrets.** `.env` is gitignored and stays on the server.
- **Migrations.** `db/migrate.mjs` refuses any pending migration with
  `DROP TABLE/COLUMN/SCHEMA/TYPE`, `TRUNCATE`, `DELETE FROM`, or a column
  type change. A refused migration stops the deploy before the build, and
  the old version keeps serving. To run one on purpose, read the SQL, take
  a backup, then run it by name:
  `sudo -u beic bash -c 'cd ~/app && ALLOW_DESTRUCTIVE_MIGRATION=0003_x node db/migrate.mjs'`.
  Drizzle sometimes writes a column rename as drop-and-add; edit that SQL
  into a `RENAME COLUMN` instead.
- **Seed.** `npm run db:seed` refuses when `NODE_ENV=production` or the
  database already has any user, so demo accounts can't land on the real
  database.
- **`drizzle-kit push`** is never run against the server. Schema changes
  go through committed migration files only.

Rollback: `git checkout <previous commit>`, `npm ci`, `npm run build`,
restart. Migrations don't roll back by themselves. If a migration changed
data, restore the `pre-deploy` dump taken before it.

## After deploying

Record the server-specific facts in private notes (not in this repo):
proxy used, chosen port, app directory, Node path, Postgres setup, backup
location, which other services live on the box, and anything that
surprised you. Then update this file with anything that
turned out wrong, without secrets, and commit it.

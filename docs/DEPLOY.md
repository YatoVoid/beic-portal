# Deploying BEIC Portal to the shared server

Runbook for putting the portal on the owner's own server over SSH.
Written 2026-09-30, before
the server and domain existed, so nothing here has been tried on the real
machine yet. The first person to deploy it should correct this file
wherever reality differs, and commit the fix.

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
  account instead.

## Phase 3: fix these in the app before real users

Found while writing this runbook. Not yet done.

- **Uploads over 1MB fail.** Next.js caps Server Action bodies at 1MB by
  default, and document upload goes through a Server Action, while the
  app advertises a 10MB limit (`lib/constants.ts`). Set
  `experimental.serverActions.bodySizeLimit` in `next.config.ts` to a bit
  over 10MB (the docs suggest 10 to 20KB of room for multipart overhead)
  and match `client_max_body_size` in nginx. Check the current docs in
  `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/serverActions.md`.
- **Document paths are absolute.** `student_documents.storage_path` stores
  the full path under `process.cwd()/storage`. Moving the app directory
  breaks every existing download. Pick the final directory once and keep
  it.
- **No login rate limiting or lockout**, and no security headers (HSTS,
  etc.). HSTS can go in the proxy config for this site only.
- Session cookie is already `httpOnly`, `sameSite=lax`, and `secure` when
  `NODE_ENV=production`. The systemd unit must set `NODE_ENV=production`.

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
```

Build and migrate (as beic, in the app directory):

```bash
npm ci
npm run build
npm run db:migrate          # creates all tables; safe to re-run
mkdir -p storage && chmod 700 storage
```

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
sudo certbot --nginx -d <domain>     # only this domain, never a bare `certbot --nginx`
sudo nginx -t && sudo systemctl reload nginx
```

After certbot, add HSTS to this site's HTTPS server block only:
`add_header Strict-Transport-Security "max-age=31536000" always;`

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

```bash
# /etc/cron.d/beic-portal-backup, runs as beic
15 3 * * * beic pg_dump -Fc beic > /srv/beic-portal/backups/db-$(date +\%F).dump && tar -czf /srv/beic-portal/backups/storage-$(date +\%F).tgz -C /srv/beic-portal/app storage && find /srv/beic-portal/backups -mtime +14 -delete
```

Keep a copy off the server too; a backup on the same disk doesn't survive
the disk. Test a restore once into a scratch database
(`pg_restore -d <scratch> db-<date>.dump`) before trusting it.

## Updating later

```bash
cd /srv/beic-portal/app
sudo -u beic git pull
sudo -u beic npm ci
sudo -u beic npm run build
sudo systemctl restart beic-portal   # runs pending migrations, then starts
journalctl -u beic-portal -n 30 --no-pager
```

Take a `pg_dump` before any deploy that includes a new file in
`db/migrations/`. Read the new SQL first. Renames and dropped columns lose
data if drizzle generated them as drop-and-add.

Rollback: `git checkout <previous commit>`, `npm ci`, `npm run build`,
restart. Migrations don't roll back by themselves. If a migration changed
data, restore the dump taken before the deploy.

## After deploying

Record the server-specific facts in private notes (not in this repo):
proxy used, chosen port, app directory, Node path, Postgres setup, backup
location, which other services live on the box, and anything that
surprised you. Then update this file with anything that
turned out wrong, without secrets, and commit it.

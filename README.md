# BEIC Portal

Application tracking for Baku Education Information Center. One place for a
counselor to see every student's pipeline stage, activities, university
applications, and documents, instead of chasing it all through WhatsApp.

## Requirements

- Node 20+
- Docker (for local Postgres)

## Setup

```bash
git clone git@github.com:YatoVoid/beic-portal.git
cd beic-portal
npm install
cp .env.example .env
docker compose up -d      # starts Postgres on localhost:5432
npm run db:migrate        # creates the schema
npm run db:seed           # seeds students + a teacher and student login
npm run dev
npm test                  # vitest
```

App runs at `http://localhost:3000` (or the next free port if 3000 is taken).

## Deploying

See [docs/DEPLOY.md](docs/DEPLOY.md). The target server also hosts other
services, so follow its rules on what not to touch.

## Database migrations

The schema lives in `db/schema.ts`. Every change to it ships as a SQL file
in `db/migrations/`, committed with the code.

To change the schema:

1. Edit `db/schema.ts`.
2. `npm run db:generate` writes the next numbered migration. Read the SQL
   before committing it, especially for renames and dropped columns.
3. `npm run db:migrate` applies it locally.
4. Commit the schema change and the migration together.

In production, `npm start` runs `db:migrate` before starting the server.
It applies only migrations the database hasn't seen yet (tracked in the
`drizzle.__drizzle_migrations` table) and does nothing if it's up to date.
If a migration fails, the server doesn't start.

Don't run `npx drizzle-kit push` against production. It changes the live
schema to match the code directly, with no reviewed SQL and no record of
what changed.

## Logins

Seeded by `npm run db:seed`:

| Role    | Email              | Password      |
|---------|--------------------|---------------|
| Teacher | murad@beic.az      | beicteacher   |
| Student | nihat@beic.az      | beicstudent   |

## What it does

- `/login` — email and password sign in
- `/admin` — student list, teacher only. Search plus filters for missing
  documents and not-started applications.
- `/admin/students/new` — add a student, teacher only. Identity fields
  plus the full Common App form.
- `/admin/students/[id]` — a student's profile: Common App data, plus
  Activity, University, and Documents tabs.

A teacher sees every student and can edit everything, including Section
B (parents, siblings), C (including schools attended, with dates,
curriculum, and subjects), and D (SAT, IELTS, TOEFL and other exam records), university cycle/status, and document download.
A student is redirected straight to their own profile, can edit their own
contact details and upload documents, and can't reach anyone else's record.

## Stack

- Next.js App Router. Server components for data, server actions for
  mutations (`lib/server/actions.ts`).
- Postgres via Drizzle ORM (`db/schema.ts`).
- Sessions: random token in an httpOnly cookie, checked against a
  `sessions` table (`lib/server/auth.ts`). Passwords hashed with bcrypt.
- Uploaded documents are written to `./storage/documents/<studentId>/` on
  disk (gitignored) and served through an authenticated route
  (`/api/documents/[id]`), teacher only.
- The "Add student" form's Common App fields aren't hand-listed anywhere.
  `lib/server/student-fields.ts` walks the `commonAppProfiles` Drizzle
  columns at runtime and derives a label, input type, and (for enum
  columns) select options for each one. Add a column to `db/schema.ts`
  and it shows up in the form automatically, no form or action code to
  update.

## Not done yet

- File storage is local disk. Needs to move to something like Cloudflare
  R2 or a Hetzner Storage Box before production.
- No password reset flow.
- The BEIC logo in `components/Logo.tsx` is a hand-built approximation,
  not the real vector file. Swap it in when available.

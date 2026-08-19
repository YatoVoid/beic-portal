# Product

## Platform

web

## Users

A single teacher or counselor at Baku Education Information Center (BEIC),
managing their own roster of students through the college application
process. Each deployment belongs to one teacher, not a shared multi-teacher
org, students on that roster log in to see and update their own record.
Replaces tracking application progress over WhatsApp and ad-hoc spreadsheets.

## Product Purpose

Give one counselor a single place to see every student's pipeline stage,
activities, university applications, and document status, and let students
self-serve part of their own record (contact details, document uploads)
without the counselor chasing it manually.

## Positioning

A purpose-built pipeline view: one profile per student combining Common App
data, activities, university applications, and document status, with
teacher/student role separation built in from the start. A generic
spreadsheet, Airtable base, or off-the-shelf CRM would need heavy
customization to reproduce this shape.

## Operating Context

- Teacher logs in, sees a searchable/filterable student directory
  (`/admin`), with filters for missing documents and not-started
  applications.
- Teacher adds students and edits everything: Common App Section B/C/D,
  university cycle/status, document review/download.
- Student logs in and is redirected straight to their own profile; can
  edit their own contact details and upload documents; cannot reach any
  other student's record.

## Capabilities and Constraints

- Next.js App Router, server components for data, server actions for
  mutations.
- Postgres via Drizzle ORM. Sessions via random token in httpOnly cookie
  checked against a `sessions` table; passwords hashed with bcrypt.
- Uploaded documents currently live on local disk
  (`./storage/documents/<studentId>/`), served through an authenticated,
  teacher-only route. Known to need migration to real object storage
  (Cloudflare R2 or similar) before production.
- No password reset flow yet.
- Common App form fields are derived at runtime from the `commonAppProfiles`
  Drizzle schema (`lib/server/student-fields.ts`), not hand-listed, adding a
  column surfaces a form field automatically.
- Permission rule: student-editable implies teacher-editable; teacher-
  editable does not imply student-editable.

## Brand Commitments

- Real BEIC logo is in place (`components/Logo.tsx`).
- Existing visual system already committed in `app/globals.css`: warm
  paper/ink palette (`--paper: #f8f8f3`, `--ink: #16170f`), accent greens
  and rust, Archivo for display, IBM Plex Sans/Mono for body/mono. Treat
  as incumbent identity to preserve and extend, not replace, absent a
  redesign request.

## Evidence on Hand

No customer testimonials, benchmarks, or pricing exist for this internal
tool; none should be fabricated. Seeded demo logins exist for a teacher
and a student (see README) for local walkthroughs.

## Product Principles

1. One counselor's full picture in one profile view: no jumping between
   tools to check a student's status.
2. Teacher can always do what a student can do; the reverse is never
   assumed.
3. Config over hand-maintained lists: schema changes should propagate
   into forms automatically rather than needing parallel updates.
4. Ship for a single-teacher deployment model, not a multi-tenant org
   product, until told otherwise.
5. Real storage and auth hardening (object storage, password reset) are
   known pre-production gaps, not silent scope.

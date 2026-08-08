# BEIC Portal

Application tracking for Baku Education Information Center. One place for a
counselor to see every student's pipeline stage, activities, university
applications, and documents, instead of chasing it all through WhatsApp.

## What's here

A working prototype with three real students seeded from actual Common App
data and one real activity record, no backend yet. Everything runs on mock
data in `lib/data.ts` and resets on page reload.

- `/admin` — the student list, with search and filters (missing documents,
  not started)
- `/admin/students/[id]` — a student's profile, expandable to the full
  Common App, with Activity, University, and Documents tabs

There's a role switcher in the header (Teacher / Student) that stands in for
real authentication for now. Teacher gets full edit access, including
Section B/C/D of the Common App and download on documents. Student can edit
their own contact details and upload documents, everything else is
read-only.

## Running it

```bash
npm install
npm run dev
```

## What's not here yet

- No database, no persistence, edits are local component state only
- No real authentication, the role switcher is a stand-in
- No file storage, upload marks a document as uploaded but keeps nothing;
  download shows a note instead of a real file
- The BEIC logo in `components/Logo.tsx` is a hand-built approximation of
  the real mark, not the actual vector file. Swap in the real SVG or PNG
  as soon as it's available.

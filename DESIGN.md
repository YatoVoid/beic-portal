---
name: BEIC Portal
description: Application tracking for Baku Education Information Center
colors:
  ink: "#16170f"
  ink-soft: "#55564a"
  paper: "#f8f8f3"
  paper-raised: "#ffffff"
  line: "#ddddd0"
  green: "#7bc142"
  green-deep: "#4c8a24"
  rust: "#c15a2b"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontWeight: 700
    letterSpacing: "-0.01em"
  body:
    fontFamily: "IBM Plex Sans, sans-serif"
    fontWeight: 400
  label:
    fontFamily: "IBM Plex Sans, sans-serif"
    fontWeight: 500
    fontSize: "0.75rem"
  mono:
    fontFamily: "IBM Plex Mono, monospace"
    fontWeight: 500
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.green-deep}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  button-destructive:
    backgroundColor: "{colors.rust}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  card:
    backgroundColor: "{colors.paper-raised}"
    rounded: "{rounded.lg}"
    padding: "20px"
  badge:
    rounded: "{rounded.full}"
    padding: "4px 10px"
---

# Design System: BEIC Portal

## Overview

**Creative North Star: "The Growing Season"**

Green is progress made visible: an application that landed, a document that
came in, a form that's finally complete. Warm paper is the working surface
underneath it all — the counselor's desk, not a screen trying to be a
brochure. Rust is the thing that still needs tending: a missing document, an
application not yet started, a field left blank. Nothing here is decorative;
every color on screen is reporting a state.

The system stays quiet at rest. Borders and flat fills carry structure, not
shadows or gradients. Contrast rises only where it earns attention: a status
badge, a hover state, a mono-spaced number. This is a tool one counselor
opens dozens of times a day to scan a roster fast — it rewards speed and
legibility over impressing a visitor, because there are no visitors, only a
counselor and their students.

**Key Characteristics:**
- Warm, low-saturation paper/ink base with two working accents (green,
  rust), never a decorative third.
- Flat by design: structure comes from 1px borders and fill, never shadows.
- Mono-spaced digits mark anything measured — grades, scores, dates — so
  a counselor's eye can find the number without reading the label.
- Status is always color-coded and always paired with text; color never
  carries meaning alone.

## Colors

A warm, editorial neutral base (paper and ink) carries the whole interface; green and rust are the only accents, and each is tied to a specific meaning rather than free decoration.

### Primary
- **Fresh Leaf Green** (`#7bc142`): the "this is done / this is good" color. Primary action buttons, "Applied" and "Uploaded" status badges, positive summary text (e.g. "Docs complete").
- **Fresh Leaf Green, Deep** (`#4c8a24`): the pressed/hover state of Fresh Leaf Green, and the text color paired with green's light badge fill for contrast (`text-green-deep` on `bg-green/15`).

### Secondary
- **Burnt Rust** (`#c15a2b`): the "this needs attention" color. "Not Started"/"In Process" and "Missing" status badges, destructive actions (remove/delete), required-field markers, error text. Never used for anything that isn't a warning or a removal.

### Neutral
- **Deep Ink** (`#16170f`): primary text, headings, focus outlines, and the filled avatar-initials background.
- **Soft Ink** (`#55564a`): secondary text — labels, metadata, timestamps, placeholder copy.
- **Warm Paper** (`#f8f8f3`): the page background. The desk the interface sits on.
- **Paper White** (`#ffffff`, token `paper-raised`): raised surfaces — cards, headers, form panels — one step lighter than the page so structure reads without a shadow.
- **Hairline** (`#ddddd0`, token `line`): all borders and dividers.

### Named Rules
**The Two-Accent Rule.** Only green and rust ever carry meaning. If a new status or state doesn't map to "done" or "needs attention," it gets ink/soft-ink treatment, not a new color.

**The Paired-Text Rule.** Color-coded state (badges, status text) always ships with a text label. Color reinforces meaning; it's never the only signal.

## Typography

**Display Font:** Archivo (with system sans-serif fallback)
**Body Font:** IBM Plex Sans (with system sans-serif fallback)
**Label/Mono Font:** IBM Plex Mono (with system monospace fallback)

**Character:** Archivo's geometric weight gives names and page titles authority without shouting; IBM Plex Sans keeps everything else legible and slightly technical; IBM Plex Mono marks anything measured, borrowing the feel of a stamped ledger entry.

### Hierarchy
- **Display** (Archivo, 700–800, `text-xl`–`text-2xl`, tight tracking): student names, page titles ("Students", "Sign in").
- **Title** (Archivo, 700, `text-base`): card-level headings (a student card's name).
- **Body** (IBM Plex Sans, 400–500, `text-sm`): all form labels' values, paragraph copy, nav text.
- **Label** (IBM Plex Sans, 500, `text-xs`, uppercase-free): field labels above inputs, metadata captions, badge text.
- **Mono** (IBM Plex Mono, 500–600, `text-xs`–`text-sm`): grades, GPA, SAT/IELTS scores, dates in stat rows — anything a counselor scans as a number.

### Named Rules
**The Measured-Value Rule.** Any field representing a score, grade, or count renders in mono. Names, labels, and prose never do.

## Layout

Single-column, content-first layout. Pages cap at `max-w-5xl` (1024px) and center with `mx-auto`, padded `px-4` (16px) on mobile widening to `px-6` (24px) at `sm`. The login screen is the exception: a narrow `max-w-sm` (384px) card, centered in the viewport.

Density is comfortable but not loose: card padding sits around 16–20px, form fields stack with `gap-3`–`gap-4` (12–16px), list rows use `gap-4` (16px) between avatar and content. Responsive changes are almost entirely about stacking direction (`flex-col` → `sm:flex-row`) rather than resizing type or components — the same information density holds from 375px up.

## Elevation & Depth

Flat by design. No `box-shadow` appears anywhere in the codebase. Depth is conveyed entirely through the paper/paper-raised contrast (a card is a shade lighter and bounded by a hairline border) and through color-fill states on hover (border darkens from `line` to `ink`; a filled button darkens from `green` to `green-deep`). Nothing lifts, glows, or casts a shadow.

### Named Rules
**The No-Shadow Rule.** Depth comes from a border and a fill-color step, never from `box-shadow`. If a component needs to look "raised," give it `bg-paper-raised` and a `border-line` outline, not a shadow.

## Shapes

Three-step radius scale, applied by role rather than by size: small controls (buttons, inputs, small badges-as-buttons) use `rounded-md` (6–8px); containers (cards, panels, the login card) use `rounded-lg`/`rounded-xl` (8–12px); anything meant to read as a pill or a person (status badges, avatars, the sign-out button's rounder cousins) uses `rounded-full`. Borders are always 1px, always `border-line` at rest, and darken to `border-ink` on hover/focus for interactive elements. No clipping, no diagonal cuts, no asymmetric corners.

## Components

### Buttons
- **Shape:** `rounded-md` (6–8px), never pill-shaped except icon-only or badge-adjacent controls.
- **Primary:** `bg-green` fill, `text-ink` (dark text on light green, not white — keeps it from reading as alert-red-adjacent), `font-semibold`, `px-3–4 py-2`. Hover darkens fill to `green-deep`.
- **Secondary / Ghost:** transparent or `border-line`, `text-ink-soft`, hover darkens border to `border-ink`. Used for "Cancel," "Sign out," "View all data."
- **Destructive:** `border-rust`/`bg-rust` depending on confirm state (outlined at rest, filled once the user confirms), always paired with a text confirmation step (`ConfirmDeleteButton`) rather than an immediate irreversible click.
- **Disabled:** `opacity-60`, no color change.

### Badges
- **Shape:** `rounded-full`, `border` 1px, `px-2.5 py-1`, `text-xs font-medium`.
- **Applied / Uploaded (positive):** `bg-green/15 text-green-deep border-green/30`.
- **In Process / Not Started / Missing (needs attention):** `bg-rust/10 text-rust border-rust/30`, except pure neutral "Not Started" application status which drops to ink (`bg-ink/5 text-ink-soft border-line`) since it's a default state, not yet a problem.

### Cards / Containers
- **Corner Style:** `rounded-xl` (12px) for page-level cards (student card, profile header, login card).
- **Background:** `bg-paper-raised` against the `bg-paper` page.
- **Shadow Strategy:** none — see Elevation & Depth.
- **Border:** `border border-line`, darkens to `border-ink` on hover for clickable cards.
- **Internal Padding:** `p-4`–`p-6` depending on card size.

### Inputs / Fields
- **Style:** `rounded-md`, `border border-line`, `bg-paper` (form inputs) or `bg-paper-raised` (inline-edit inputs), `text-sm`.
- **Focus:** border shifts to `border-ink` (`focus-visible:border-ink`); no glow or ring beyond the global 2px `outline` on `:focus-visible`.
- **Disabled:** `opacity-50` (used on the "currently ongoing" month input).
- **Inline edit pattern:** fields render as plain text with a small pencil icon that fades in on hover (`opacity-0` → `group-hover:opacity-100`); clicking it swaps the text for an input plus inline Save/Cancel buttons, never a modal.

### Navigation
- **Style:** a single sticky-feeling top header (`SiteHeader`) — logo left, back-link (teacher only) beside it, avatar + name + role + sign-out right. `border-b border-line` separates it from content, no shadow. Back-link uses a small inline chevron SVG, `text-ink-soft` → `text-ink` on hover. No sidebar, no tab bar; role-scoped tabs (Common App / Activity / University / Documents) live inline within a student's profile page instead.

### Avatar
- **Style:** circular (`rounded-full`), two sizes (`md` 44px, `lg` 64px). Falls back to initials on `bg-ink text-paper` in Archivo bold when no photo is set; becomes a real `object-cover` image once one exists. Editable variant overlays an upload affordance on hover/tap, feeding into a crop step before persisting.

## Do's and Don'ts

### Do:
- **Do** use mono type for any number a counselor is scanning for (GPA, test scores, grade level, dates in stat rows).
- **Do** pair every status color with a text label; never ship a bare colored dot or bar.
- **Do** keep destructive actions to a two-step confirm (outlined button → inline "Are you sure?" + filled confirm), never a single-click delete.
- **Do** use `border-line` → `border-ink` as the default hover signal for bordered interactive elements, before reaching for a fill-color change.

### Don't:
- **Don't** add `box-shadow` anywhere. If something needs to look elevated, lighten the background one step and add a hairline border instead.
- **Don't** introduce a third accent color. Green means done/good; rust means needs-attention; everything else is ink or soft-ink.
- **Don't** use pure white (`#ffffff` as a bare value) outside the `paper-raised` role, or a saturated red for errors — rust is the only warning color this system uses.
- **Don't** put icon-only or unlabeled controls next to destructive actions; every delete/remove path confirms in text first.

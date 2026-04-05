# Implementation Plan: Card Manager as Home

**Branch**: `001-card-manager-home` | **Date**: 2026-04-04 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-card-manager-home/spec.md`

## Summary

Promote the existing Card Manager component to the root route `/` by replacing
`pages/index/+Page.tsx` with the Card Manager page content. Remove all example scaffold
pages (Star Wars, Todo, generic home Counter). Update the app title/description in
`pages/+config.ts` to reflect the card management purpose.

No new components, no new data types, no new routes are created. The Card Manager's
internal logic is unchanged.

## Technical Context

**Language/Version**: TypeScript (strict) + React 18
**Primary Dependencies**: Vike + vike-react, Tailwind CSS, Lucide React
**Storage**: N/A — in-memory component state; no persistence layer
**Testing**: Not yet established (per constitution Technology Standards)
**Target Platform**: Web browsers, SSR via Vike + Node.js
**Project Type**: Web application (SSR + client-side hydration via Vike)
**Performance Goals**: Standard web page load; no new performance requirements
**Constraints**: TypeScript strict mode — zero compiler errors required
**Scale/Scope**: Single-user personal finance tool; 1 page + 1 error page after change

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-Design | Post-Design | Notes |
|-----------|-----------|-------------|-------|
| I. Component-First | ✅ PASS | ✅ PASS | Card Manager is already a self-contained component; route change doesn't alter its structure |
| II. Type Safety | ✅ PASS | ✅ PASS | No new types; existing typed component unchanged; `+config.ts` change is type-safe |
| III. AI as Progressive Enhancement | ✅ PASS | ✅ PASS | AI integration untouched |
| IV. Financial Data Integrity | ✅ PASS | ✅ PASS | No financial calculation changes |
| V. Simplicity & YAGNI | ✅ PASS | ✅ PASS | 3-action implementation: swap index page, delete 3 dirs, update config |

**Gate result: ALL PASS — proceed to implementation.**

## Project Structure

### Documentation (this feature)

```text
specs/001-card-manager-home/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit.tasks — not created here)
```

### Source Code Changes

```text
pages/
├── index/
│   └── +Page.tsx        ← REPLACE: overwrite with Card Manager component content
├── +config.ts           ← UPDATE: title + description
├── +Head.tsx            ← KEEP: no changes needed
├── +Layout.tsx          ← KEEP: no changes needed
├── +onPageTransitionStart.ts  ← KEEP
├── +onPageTransitionEnd.ts    ← KEEP
└── _error/
    └── +Page.tsx        ← KEEP: retain error page as-is

# Directories to DELETE entirely:
pages/card-manager/      ← DELETE (content moved to pages/index/)
pages/star-wars/         ← DELETE (example scaffold)
pages/todo/              ← DELETE (example scaffold)
pages/index/Counter.tsx  ← DELETE (only used by old generic home)
```

**Structure Decision**: Single web application using Vike filesystem routing.
`pages/index/+Page.tsx` maps to root route `/` by Vike convention. All changes
are within the existing `pages/` directory — no new directories created.

## Complexity Tracking

> No constitution violations — this section is intentionally empty.

No new abstractions, no new patterns, no unjustified complexity introduced.

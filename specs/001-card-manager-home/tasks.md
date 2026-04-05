---
description: "Task list for Card Manager as Home"
---

# Tasks: Card Manager as Home

**Input**: Design documents from `/specs/001-card-manager-home/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, quickstart.md ✅

**Tests**: Not requested — no test tasks included.

**Organization**: Single user story (P1). No foundational blocking phase needed —
all tasks are file-level changes that can be sequenced simply.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to
- File paths are absolute from repository root

---

## Phase 1: Setup

**Purpose**: No new project initialization needed — existing Vike app structure is reused as-is.

- [x] T001 Confirm current branch is `001-card-manager-home` (`git branch --show-current`)

---

## Phase 2: User Story 1 — Card Manager at Root `/` (Priority: P1) 🎯 MVP

**Goal**: The Card Manager component renders at `/`; all example pages are removed;
app metadata reflects card management purpose.

**Independent Test**: Run `npm run dev`, open `http://localhost:3000/` — the Card Manager
dashboard loads as the home page. Navigating to `/star-wars`, `/todo`, `/card-manager`
returns the error page.

### Implementation for User Story 1

- [x] T002 [US1] Copy content of `pages/card-manager/+Page.tsx` into `pages/index/+Page.tsx`,
  replacing the entire file (retain all imports, types, and component logic unchanged)

- [x] T003 [P] [US1] Update `pages/+config.ts`: set `title` to `"Card Manager"` and
  `description` to `"Personal credit card expense tracker"`

- [x] T004 [P] [US1] Delete `pages/index/Counter.tsx` (only used by the old generic home page)

- [x] T005 [US1] Delete the `pages/card-manager/` directory entirely (content already
  moved to `pages/index/+Page.tsx` in T002 — must run after T002)

- [x] T006 [P] [US1] Delete the `pages/star-wars/` directory entirely

- [x] T007 [P] [US1] Delete the `pages/todo/` directory entirely

**Checkpoint**: At this point, User Story 1 is complete and independently testable.
Run `npm run dev` and follow the validation steps in `quickstart.md`.

---

## Phase 3: Polish & Validation

**Purpose**: Confirm zero regressions and a clean build after the routing change.

- [x] T008 Run `npm run build` and verify it completes with zero TypeScript errors
  and zero warnings about broken imports or missing files

- [ ] T009 [P] Manually follow all 4 validation steps in
  `specs/001-card-manager-home/quickstart.md` to confirm feature acceptance

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — run immediately
- **User Story 1 (Phase 2)**: Depends on T001 (branch confirmation)
  - T002 MUST run before T005 (content copied before source deleted)
  - T003, T004, T006, T007 are independent of each other and can run in parallel
    with T002 (different files)
- **Polish (Phase 3)**: Depends on all Phase 2 tasks completing

### Within User Story 1

```
T002 (copy card-manager → index)
  └── T005 (delete card-manager/ — after T002)

T003 (update config)     ← parallel with T002
T004 (delete Counter)    ← parallel with T002
T006 (delete star-wars/) ← parallel with T002
T007 (delete todo/)      ← parallel with T002
```

### Parallel Opportunities

```bash
# After T002 completes, launch remaining Phase 2 tasks together:
Task: "Update pages/+config.ts title and description"             # T003
Task: "Delete pages/index/Counter.tsx"                            # T004
Task: "Delete pages/card-manager/ directory"                      # T005
Task: "Delete pages/star-wars/ directory"                         # T006
Task: "Delete pages/todo/ directory"                              # T007

# After all Phase 2 done, launch Phase 3 together:
Task: "npm run build — verify zero TypeScript errors"             # T008
Task: "Validate quickstart.md steps manually"                     # T009
```

---

## Implementation Strategy

### MVP (User Story 1 Only)

1. Confirm branch — T001
2. Copy Card Manager to index route — T002
3. Remove source directory — T005
4. Remove example pages — T006, T007
5. Remove unused Counter — T004
6. Update config — T003
7. **VALIDATE**: Run dev server and confirm Card Manager loads at `/`
8. Build check — T008

### Incremental Delivery

This feature has a single user story and a single delivery increment.
All tasks together constitute the complete, shippable change.

---

## Notes

- [P] tasks operate on different files — safe to run in parallel
- T005 has a hard dependency on T002 (cannot delete source before content is copied)
- No new files are created — only file replacements, deletions, and a config update
- No new TypeScript types are introduced — existing Card Manager types are preserved
- The `pages/_error/+Page.tsx` file is intentionally untouched

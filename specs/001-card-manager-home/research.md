# Research: Card Manager as Home

**Branch**: `001-card-manager-home`
**Date**: 2026-04-04

## Vike Filesystem Routing

**Decision**: Replace `pages/index/+Page.tsx` with the Card Manager component content.

**Rationale**: Vike maps `pages/index/` to the root route `/` via filesystem routing.
The simplest implementation is to overwrite `pages/index/+Page.tsx` with the Card Manager
component (currently at `pages/card-manager/+Page.tsx`) and delete the now-redundant
`pages/card-manager/` directory.

**Alternatives considered**:
- _Keep `pages/card-manager/` and add a redirect from `/` to `/card-manager`_: Rejected.
  Adds unnecessary complexity and a redirect hop. Violates Principle V (Simplicity).
- _Create a new root page that imports `CardManager` from `pages/card-manager/`_:
  Rejected. Would leave the old route `/card-manager` alive unless deleted, and splits
  the component across two locations needlessly.
- _Add a Vike route string to `pages/card-manager/` to serve it at `/`_:
  Technically possible but unconventional for the root; the index convention is cleaner.

## Pages to Remove

The following directories MUST be deleted as they serve no purpose after this change:

| Directory | Route | Reason for removal |
|-----------|-------|--------------------|
| `pages/card-manager/` | `/card-manager` | Content moved to `pages/index/` |
| `pages/star-wars/` | `/star-wars`, `/star-wars/@id` | Example scaffold, not part of app |
| `pages/todo/` | `/todo` | Example scaffold, not part of app |
| `pages/index/Counter.tsx` | N/A | Only used by the old home page |

## Config Updates

- `pages/+config.ts`: Update `title` and `description` to reflect card management purpose.
  - `title`: `"cc-manager"` or `"Card Manager"`
  - `description`: `"Personal credit card expense tracker"`

## No External Interface Changes

This feature introduces no new API endpoints, CLI commands, or data contracts.
The `pages/_error/+Page.tsx` error page is retained without modification.

## Summary

The implementation requires 3 actions:
1. Replace `pages/index/+Page.tsx` with the Card Manager component.
2. Delete example page directories and the unused Counter component.
3. Update `pages/+config.ts` title and description.

# Feature Specification: Card Manager as Home

**Feature Branch**: `001-card-manager-home`
**Created**: 2026-04-04
**Status**: Draft
**Input**: User description: "Necesito dejar el componente card-manager como el único componente de la app. Cuando ejecute la app y haga un request a la ruta principal que se visualice el componente card-manager como el HOME"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Access Card Manager from Root URL (Priority: P1)

A user opens the application in their browser at the root URL (`/`) and immediately
sees the Card Manager dashboard — with no redirect, no extra click, and no
intermediate landing page. The existing example pages and the generic Vike home are
no longer the entry point.

**Why this priority**: This is the sole objective of the feature. Without this, the
application does not serve its primary purpose as a card management tool.

**Independent Test**: Navigate to the app root; the Card Manager UI (with its tabs:
Dashboard, Transactions, History, Cards) renders as the first and only screen.

**Acceptance Scenarios**:

1. **Given** the application is running, **When** a user requests the root path `/`,
   **Then** the Card Manager component is displayed with the Dashboard tab active by
   default.

2. **Given** the application is running, **When** a user requests the root path `/`,
   **Then** no other content (e.g., "My Vike app" heading, Counter widget, or Star Wars
   links) is visible on the page.

3. **Given** the application is running, **When** a user accesses a removed example
   route (e.g., `/star-wars`, `/todo`), **Then** the application responds with a
   not-found page.

---

### Edge Cases

- What happens if the user navigates directly to a removed route?
  The app must show a graceful not-found page rather than a crash.
- What happens if the browser has cached the old home page?
  A full reload must deliver the Card Manager as the root page with no stale content.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The application MUST render the Card Manager component when a user
  requests the root path `/`.
- **FR-002**: The root path MUST display the Card Manager dashboard tab as the default
  view on first load.
- **FR-003**: All previously existing example pages (Star Wars listing, Star Wars
  detail, Todo list, and the generic Vike home with Counter) MUST be removed from
  the application.
- **FR-004**: The application MUST retain a functional not-found / error page for
  unknown routes.
- **FR-005**: The Card Manager component MUST retain all its existing functionality
  (cards CRUD, transaction tracking, payment history, AI analysis, PDF import) after
  being promoted to the root route.
- **FR-006**: The application page title MUST reflect that this is a card management
  tool, not a generic scaffolded app.

### Key Entities

- **Root Route `/`**: The application entry point — maps directly to the Card Manager
  page component.
- **Card Manager Component**: The existing card manager UI, promoted to home without
  any functional changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user opening the app at the root URL sees the Card Manager UI as the
  first screen, with zero additional navigation steps required.
- **SC-002**: 100% of example/demo pages are removed — no routes other than `/` and
  the error page exist in the application after the change.
- **SC-003**: All Card Manager features (tab switching, card creation, transaction
  entry, payment recording, AI advice, PDF import) remain fully functional after
  the route change.
- **SC-004**: The application page title identifies this as a card management tool
  when viewed in the browser tab.

## Assumptions

- The existing card manager page component becomes the new root-route page, replacing
  the current generic home; its internal code is not modified.
- Removing the Star Wars, Todo, and generic home pages is intentional and permanent —
  no archiving or feature-flagging is required.
- The error page is retained as-is to handle unknown routes gracefully.
- The shared layout and metadata files are updated to reflect the card management
  context (page title) but their structural role is unchanged.
- Mobile responsiveness and browser compatibility remain as currently implemented in
  the Card Manager component.

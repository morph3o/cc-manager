<!--
SYNC IMPACT REPORT
==================
Version change: (none) → 1.0.0 (initial ratification — template filled for the first time)

Modified principles:
  - N/A (initial version; all principles are new)

Added sections:
  - Core Principles (I–V)
  - Technology Standards
  - Development Workflow
  - Governance

Removed sections:
  - N/A

Templates requiring updates:
  ✅ .specify/templates/plan-template.md — Constitution Check gates align with principles below
  ✅ .specify/templates/spec-template.md — No structural changes required; existing template compatible
  ✅ .specify/templates/tasks-template.md — No structural changes required; task phases aligned
  ✅ .specify/templates/checklist-template.md — No changes required
  ⚠  No commands directory found (.specify/templates/commands/) — nothing to update

Follow-up TODOs:
  - None; all fields resolved from repo context
-->

# cc-manager Constitution

## Core Principles

### I. Component-First

Every UI feature MUST be built as a self-contained React component before being composed
into pages. Components must encapsulate their own state, props interface (typed), and
rendering logic. No feature may introduce a bare HTML tree directly in a page file
without first extracting it as a named component.

**Rationale**: Vike's file-system routing means pages are entry points, not feature
containers. Keeping logic in components ensures features are independently testable,
reusable across routes, and do not bloat page files.

### II. Type Safety (NON-NEGOTIABLE)

All data structures (cards, transactions, payments, AI responses) MUST be defined as
TypeScript types or interfaces before any implementation code is written. Usage of `any`
is forbidden. The TypeScript compiler MUST run in strict mode with zero errors before a
feature is considered complete.

**Rationale**: The domain involves financial data (amounts, card limits, balances). Type
errors in financial calculations can produce silent bugs with real monetary impact.
Strict typing is the first line of defense.

### III. AI as Progressive Enhancement

AI-powered features (Gemini API advice, PDF analysis) MUST degrade gracefully when the
API key is absent or the request fails. The core application (card CRUD, transaction
entry, balance calculation) MUST be fully functional without any AI capability.
AI features MUST never block the primary user workflow.

**Rationale**: The Gemini API is an external dependency outside the application's
control. Network failures, quota exhaustion, or missing credentials must not render
the app unusable for its primary financial tracking purpose.

### IV. Financial Data Integrity

Monetary amounts MUST be stored and manipulated as integers (minor currency units, e.g.,
centavos) or with explicit decimal precision — never as raw floating-point values.
All balance and debt calculations MUST be deterministic and produce consistent results
regardless of transaction ordering. Every mutation of financial state (add/remove
transaction, mark payment) MUST be auditable through the `payments` / `transactions`
history.

**Rationale**: Floating-point arithmetic is unsuitable for financial calculations
(0.1 + 0.2 ≠ 0.3). The application manages real credit card debt; incorrect totals
erode user trust and can cause financial harm.

### V. Simplicity & YAGNI

Features MUST be built to meet the current requirement, not anticipated future ones.
Abstractions are only introduced when the same logic appears in three or more places.
New pages, services, or utilities MUST have a clear, immediate purpose. Complexity
beyond what the task requires MUST be justified in writing before implementation.

**Rationale**: cc-manager is a personal finance tool at an early stage. Premature
abstraction and speculative architecture have a high cost relative to the small team
size and focused scope.

## Technology Standards

This section defines non-negotiable stack constraints. Deviations require a constitution
amendment.

- **Framework**: Vike (SSR) with React — all pages use Vike's `+Page.tsx` convention
- **Language**: TypeScript (strict mode) — JavaScript files are not permitted in `pages/`
  or any feature module
- **Styling**: Tailwind CSS utility classes — no raw CSS files except the root
  `Layout.css` (kept for global resets only); no CSS-in-JS libraries
- **Icons**: Lucide React — no additional icon libraries without explicit justification
- **AI**: Gemini API via `fetch` — no additional AI SDK dependencies unless Gemini SDK
  is formally adopted
- **PDF parsing**: pdf.js loaded dynamically via CDN script injection — no bundled
  binary parser that inflates build size
- **Testing**: Not yet established — MUST be defined before the first feature spec that
  requires automated verification

## Development Workflow

All feature work MUST follow the speckit flow in order:

1. **Spec** (`/speckit.spec`) — user stories and acceptance criteria defined before
   any code is written
2. **Plan** (`/speckit.plan`) — technical approach, constitution check gate, and
   project structure documented
3. **Tasks** (`/speckit.tasks`) — atomic task list derived from spec and plan
4. **Implementation** — tasks executed; each task committed individually or in
   logical groups
5. **Checklist** (`/speckit.checklist`) — optional pre-merge verification

No implementation work may begin on a feature without a passing Constitution Check
in the plan. The Constitution Check MUST explicitly verify compliance with each
active principle (I–V) before Phase 0 research proceeds.

## Governance

This constitution supersedes all other development practices and conventions within
cc-manager. When a practice conflicts with a principle stated here, the constitution
takes precedence.

**Amendment procedure**:
1. Identify the principle or section requiring change and document the motivation.
2. Update this file via the `/speckit.constitution` command, which performs the full
   consistency propagation checklist.
3. Increment the version following semantic versioning:
   - MAJOR: principle removed, redefined, or governance restructured
   - MINOR: new principle or section added, or material guidance expanded
   - PATCH: wording clarification, typo fix, non-semantic refinement
4. Update `LAST_AMENDED_DATE` to the date of the amendment.

**Compliance**: All PRs and task reviews MUST verify that the work does not violate
any active principle. Violations found during review block merge until resolved or
formally exempted via a constitution amendment.

**Runtime guidance**: For day-to-day agent development guidance, refer to the speckit
command files in `.specify/` and the implementation plan for the active feature.

**Version**: 1.0.0 | **Ratified**: 2026-04-04 | **Last Amended**: 2026-04-04

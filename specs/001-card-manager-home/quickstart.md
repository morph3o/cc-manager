# Quickstart: Card Manager as Home

**Branch**: `001-card-manager-home`
**Purpose**: Verify the Card Manager renders at the root route after implementation.

## Prerequisites

- Node.js installed
- Dependencies installed: `npm install`

## Run the App

```bash
npm run dev
```

The dev server starts at `http://localhost:3000` by default.

## Validation Steps

### 1. Root Route Renders Card Manager

Open `http://localhost:3000/` in a browser.

**Expected**: The Card Manager UI loads with:
- Page title: "Card Manager" (or "cc-manager") in the browser tab
- The Dashboard tab active by default
- Cards section showing example cards (Visa Platinum, Mastercard Black)
- No "My Vike app" heading or Counter widget visible

### 2. Example Routes Return 404

Navigate to the following URLs — each MUST return the error/not-found page:

- `http://localhost:3000/star-wars`
- `http://localhost:3000/todo`
- `http://localhost:3000/card-manager`

**Expected**: The `_error` page is rendered (not a server crash).

### 3. Card Manager Features Work

From the root `/`, exercise each tab:

| Tab | Action | Expected |
|-----|--------|----------|
| Dashboard | Load page | Shows total debt, card summaries, AI advice button |
| Transactions | Add a transaction | Transaction appears in list |
| History | Mark a debt as paid | Payment recorded in history |
| Cards | Add a new card | Card appears in the list |

### 4. Build Check

```bash
npm run build
```

**Expected**: Build completes with zero TypeScript errors and zero warnings about
missing pages or broken imports.

# Test Strategy — InsureCo Policy Dashboard
**Base URL:** `http://localhost:4200`  
**Stack:** Playwright · TypeScript  
**App:** React + Vite frontend | Spring Boot backend (port 8080)

---

## 1. Scope

| In Scope | Out of Scope |
|---|---|
| UI functional tests via Playwright | Backend unit tests (covered by JUnit) |
| API contract smoke tests (via `page.request`) | Performance / load testing |
| Visual regression (screenshots) | Security penetration testing |
| Cross-browser (Chromium first; Firefox/WebKit optional) | Mobile native apps |

---

## 2. Test Pyramid

```
        ___________
       /  E2E (10%) \       ← full user journeys, slow
      /_______________\
     / Integration(30%)\    ← API contracts + component wiring
    /___________________ \
   /   UI Unit (60%)      \  ← individual component assertions, fast
  /_________________________\
```

Playwright covers the **top two layers**. JUnit covers the base.

---

## 3. Test Suite Structure

```
Playwright/
├── playwright.config.ts
├── tests/
│   ├── smoke/
│   │   └── page-load.spec.ts          TC-01 to TC-03
│   ├── kpi/
│   │   └── policy-overview.spec.ts    TC-04 to TC-09
│   ├── transactions/
│   │   └── recent-transactions.spec.ts TC-10 to TC-14
│   ├── charts/
│   │   └── charts-render.spec.ts      TC-15 to TC-18
│   ├── claims/
│   │   └── claim-history.spec.ts      TC-19 to TC-23
│   ├── theme/
│   │   └── theme-toggle.spec.ts       TC-24 to TC-25
│   └── api/
│       └── api-contracts.spec.ts      TC-26 to TC-30
```

---

## 4. Critical Test Cases

### 4.1 Smoke — Page Load & Layout

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-01 | Navigate to `http://localhost:4200` | HTTP 200, no console errors | P0 |
| TC-02 | Header renders correctly | Title "Policy Overview Dashboard" and subtitle "Insurance Claims Processing System" visible | P0 |
| TC-03 | All six dashboard sections render | PolicyOverview, CategoryAnalysis, CategoryPie, BudgetVsActual, RecentTransactions, ClaimHistory all present | P0 |

### 4.2 KPI Cards — Policy Overview

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-04 | All 6 KPI card labels present | "Total Policies", "Total Premium", "Total Claims", "Open Claims", "Paid Out", "Claims Ratio" visible | P0 |
| TC-05 | Total Policies card shows a numeric value | Value is a positive integer | P0 |
| TC-06 | Total Premium card value is currency-formatted | Matches `$X,XXX` pattern | P1 |
| TC-07 | Claims Ratio card is colour-coded | Green when ratio ≤ 100%, rose/red when ratio > 100% | P1 |
| TC-08 | Active Policies hint text present under Total Policies | Hint text contains "active" | P1 |
| TC-09 | KPI cards do not show loading spinner after data loads | Loader is absent after network response | P1 |

### 4.3 Recent Transactions Table

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-10 | Table renders with correct column headers | "Claim", "Holder", "Category", "Filed", "Amount", "Status" all present | P0 |
| TC-11 | Table contains exactly 10 rows | `tbody tr` count === 10 | P0 |
| TC-12 | Each row has a non-empty Claim Number | `POL-XXXXX` pattern present in first column | P1 |
| TC-13 | Status badges are colour-coded | OPEN=blue, IN_REVIEW=amber, APPROVED=indigo, PAID=green, DENIED=red | P1 |
| TC-14 | Amount values are currency-formatted | Each amount cell matches `$X,XXX.XX` | P1 |

### 4.4 Charts — Render Verification

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-15 | Category Analysis bar chart renders | SVG element present inside "Category Analysis" card | P1 |
| TC-16 | Category Pie chart renders | SVG with pie/sector elements present | P1 |
| TC-17 | Budget vs Actual chart renders | SVG with two bar series ("Budget", "Actual") visible in legend | P1 |
| TC-18 | Chart cards show titles | "Budget vs Actual", "Category Analysis" card headings visible | P1 |

### 4.5 Claim History Panel

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-19 | Claim History card renders for POL001 | Card subtitle contains "POL001" | P0 |
| TC-20 | Claim History table headers are correct | "Date", "Amount", "Category", "Status" columns present | P0 |
| TC-21 | Claim History shows rows (data not empty) | At least 1 `tbody tr` is present | P1 |
| TC-22 | Status badges show APPROVED / PENDING / REJECTED only | No unexpected status values rendered | P1 |
| TC-23 | Empty state message shown when no claims | "No claims found for this policy." text shown (mock with no-data policy) | P2 |

### 4.6 Theme Toggle

| ID | Test Case | Expected Result | Priority |
|---|---|---|---|
| TC-24 | Dark mode toggle switches theme | `dark` class applied to `<html>` element after click | P1 |
| TC-25 | Light mode restored on second toggle | `dark` class removed from `<html>` element | P1 |

### 4.7 API Contract Tests (via `page.request`)

| ID | Test Case | Endpoint | Expected Result | Priority |
|---|---|---|---|---|
| TC-26 | Overview API returns valid shape | `GET /api/overview` | 200, JSON with `totalPolicies`, `activePolicies`, `claimsRatio` fields | P0 |
| TC-27 | Transactions API returns 10 records | `GET /api/transactions/recent?limit=10` | 200, array length === 10 | P0 |
| TC-28 | Category Analysis API returns array | `GET /api/analysis/by-category` | 200, non-empty array with `category`, `claimCount`, `totalAmount` | P1 |
| TC-29 | Budget vs Actual API returns data | `GET /api/budget-vs-actual` | 200, non-empty array with `budget` and `actual` fields | P1 |
| TC-30 | Claim History API returns paginated shape | `GET /api/policies/POL001/claims` | 200, response contains `claims`, `totalCount`, `page`, `pageSize` | P0 |

---

## 5. Automation Plan

### Phase 1 — Foundation (Week 1)
- Set up `playwright.config.ts` with `baseURL`, reporters, retry config
- Implement all **P0** smoke and KPI tests (TC-01 to TC-05, TC-10 to TC-11, TC-19 to TC-20, TC-26 to TC-27, TC-30)
- Add to CI pipeline as a gate on every pull request

### Phase 2 — Core Coverage (Week 2)
- Implement remaining **P1** tests (TC-06 to TC-09, TC-12 to TC-18, TC-21 to TC-22, TC-24 to TC-25, TC-28 to TC-29)
- Introduce Playwright fixtures for shared page-setup logic
- Add screenshot-on-failure in `playwright.config.ts`

### Phase 3 — Resilience & Reporting (Week 3)
- Implement **P2** edge-case tests (TC-23)
- Add HTML reporter + Allure integration for test run dashboards
- Parameterise API contract tests using `test.each`
- Add visual regression snapshots for KPI cards and chart sections

---

## 6. Playwright Configuration Highlights

```ts
// playwright.config.ts
use: {
  baseURL: 'http://localhost:4200',
  trace: 'on-first-retry',       // captures trace on flaky re-runs
  screenshot: 'only-on-failure', // saves PNG on failure
  video: 'retain-on-failure',    // records video on failure
}
```

---

## 7. Folder Conventions

| Convention | Detail |
|---|---|
| File naming | `<feature>.spec.ts` |
| Test IDs | Prefix comments with `TC-XX` matching this document |
| Selectors | Prefer `getByRole` / `getByText` over CSS; avoid `nth-child` |
| Waits | Use `waitForSelector` / `expect(locator).toBeVisible()` — no hard `page.waitForTimeout` |
| API mocking | Use `page.route()` only for error-state and empty-state tests; real backend for happy path |

---

## 8. Priority Legend

| Priority | Meaning |
|---|---|
| P0 | Blocker — must pass before any release |
| P1 | High — included in every PR run |
| P2 | Medium — run nightly or on release branch |

# FR-02.03: Platform Administrator dashboard — system evidence

## 2026-12-01 Organizations / Finance overview slice

**Result:** final run **7 passed / 0 failed**, exit **0** (3 dashboard journeys + 4 REQ-064 regression journeys), desktop **1366 x 900** and mobile **375 x 812**. Local isolated slice, not production readiness.

Actual UI URL: `http://127.0.0.1:8092/platform-admin/dashboard` (API `http://127.0.0.1:18084`). Project `alg-platform-dashboard-20261201`, isolated volumes, test-only subscription runtime with loopback provider fixtures. No real payment, shared-data reset, commit or deployment. The stack was stopped afterwards; volumes are preserved.

## Reproduce

From repository root:

```powershell
docker compose -p alg-platform-dashboard-20261201 -f .\compose.dev.yml -f .\compose.subscription-test.yml -f .\compose.organizations-test.yml up --build -d --wait --wait-timeout 300 postgres neo4j mailpit api web
# knowledge-seed exited 1 in this run (unrelated to this slice) and blocked web; web was then started without dependencies:
docker compose -p alg-platform-dashboard-20261201 -f .\compose.dev.yml -f .\compose.subscription-test.yml -f .\compose.organizations-test.yml up --no-deps --no-build -d web
```

Readiness: API healthy; anonymous `GET /api/v1/platform/finance/summary` returned 401 (endpoint present); `/api/v1/system/status` through 8092 returned 200.

From `frontend`:

```powershell
$env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'
npm.cmd run test:system:f02 -- FR-02-03-platform-dashboard.spec.ts REQ-064-manage-organizations.spec.ts --output=test-results/FR-02-03-dashboard-20261201-r2
```

## Acceptance mapping

| Acceptance | Observable outcome | Result |
| --- | --- | --- |
| Navigation / default | Platform sign-in lands on `/platform-admin/dashboard`; "Dashboard" is the first sidebar link; Organizations sub-tab selected by default | Passed |
| Organizations tab | KPI values equal counts computed from real `GET /api/v1/platform/workspaces`; current-plan distribution shows the seeded Starter plan | Passed |
| Finance tab | URL becomes `?tab=finance` and survives reload; KPI values equal the real summary (paid revenue formatted VND, paid/pending/failed counts); 12 monthly bars; 3 revenue types; seeded PAID order's organization appears in recent transactions | Passed |
| Authorization | Anonymous 401; organization System Administrator 403 on the finance summary | Passed |
| Loading / error | Delayed request shows Loading…; controlled 503 shows the message; Try again loads real data | Passed |
| Responsive / clean run | No horizontal document overflow at both viewports; no page errors, unexpected failed requests or console errors after sign-in | Passed |
| Regression (REQ-064) | Organizations directory journeys pass; landing assertion updated to the approved dashboard default | Passed |

Screenshots inspected: [desktop organizations](../../../frontend/test-results/FR-02-03-dashboard-20261201-r2/FR-02-03-platform-dashboar-2c94e-d-finance-overviews-1366px--system-chrome/dashboard-organizations.png), [desktop finance](../../../frontend/test-results/FR-02-03-dashboard-20261201-r2/FR-02-03-platform-dashboar-2c94e-d-finance-overviews-1366px--system-chrome/dashboard-finance.png), [mobile finance](../../../frontend/test-results/FR-02-03-dashboard-20261201-r2/FR-02-03-platform-dashboar-903a5-nd-finance-overviews-375px--system-chrome/dashboard-finance.png). The mobile transactions table scrolls inside its card.

## Run history

| Run | Result | Diagnosis |
| --- | --- | --- |
| `FR-02-03-dashboard-20261201` | 2 passed, 1 failed | First desktop journey timed out while the fresh Vite dev server compiled the lazy dashboard chunk (screenshot shows the Suspense "Loading…" fallback). No code change. |
| `FR-02-03-dashboard-20261201-r2` | 7 passed, exit 0 | Warm server; all journeys and REQ-064 regression pass. |

## Manual checklist

1. Start the stack above; open `http://127.0.0.1:8092/login` and sign in as a Platform Administrator (seeded via `/api/v1/__subscription-test/registrant?platform=true` in the test runtime).
2. Expect redirect to `/platform-admin/dashboard`, sidebar "Dashboard" highlighted, Organizations tab selected with KPI cards, setup/coverage/plan distributions and newest organizations.
3. Click **Finance**: URL gets `?tab=finance`; paid revenue, paid/pending/failed counts, monthly chart, revenue by type, orders by status and recent transactions appear. Reload keeps the Finance tab.
4. Click **Refresh**: the active tab refetches.
5. Sign in as an organization administrator and call `/api/v1/platform/finance/summary`: expect 403.

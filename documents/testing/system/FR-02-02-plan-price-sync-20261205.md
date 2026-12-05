# FR-02.02 — Plan price sync system evidence

- **Date:** 2026-12-05
- **URL:** http://127.0.0.1:8092 (Compose stack `alg-report5-wf01`, api rebuilt with V90, browser Chrome desktop)
- **Spec:** `frontend/system-tests/FR-02-02-plan-price-sync.spec.ts`
- **Command:** `cd frontend; $env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'; npx playwright test --config=playwright.system.config.ts FR-02-02-plan-price-sync --output=test-results/fr-02-02-plan-price-sync`
- **Result:** 1 passed (1.1 min). No console errors and no failed API requests on either the org-admin or the platform-admin page.

| Step | Expected | Actual | Status |
| --- | --- | --- | --- |
| Org admin buys Starter; checkout shows the order total | Equals the effective Starter price | 5.900 VND | Passed |
| Current plan and payment history after payment | Plan price, order total and verified received all equal the effective price | 5.900 VND / 5.900 VND / 5.900 VND | Passed |
| Payment receipt page | Shows the effective price | 5.900 VND | Passed |
| Platform finance API `recentTransactions`, PAID non-seat-add-on rows | `amountVnd` equals the plan's effective price from `/api/v1/platform/subscription-plans` | All rows match, including migrated purchases and the renewal | Passed |
| Finance dashboard table | Shows the Starter effective price | ₫5,900 | Passed |

Artifacts (local, not committed): `frontend/test-results/fr-02-02-plan-price-sync/**/checkout-order-total.png`, `subscription-current-plan.png`, `payment-receipt.png`, `finance-effective-prices.png`.

## Manual checklist

1. Prerequisites: the stack is migrated to V90, a platform admin account exists, and an org admin has a paid Starter subscription.
2. Platform admin: open `/platform-admin/dashboard?tab=finance`. Every confirmed new purchase or renewal shows the plan's current price (Starter ₫5,900, Growth ₫12,250, Enterprise ₫24,500; a renewal additionally includes any carried add-on seats). Seat add-on rows keep their own amount.
3. Org admin: open Subscription. The current plan price, order total and verified received for the paid Starter order are all 5.900 VND.
4. Open the order from Payment history. The receipt shows 5.900 VND.

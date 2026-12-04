# FR-03.07: Additional seat price from the average of platform plans (unit evidence)

Feature: [FR-03.07 Purchase additional Employee seats](../../features/Subscription%20lifecycle/README.md#fr-03-07)

## Run 2026-12-04 (local Windows, offline Maven, Vitest)

Rule under test: daily seat rate = (average plan price) / (average plan seats) / (average plan months × 30), using every plan in effect at quote or order time. Charge = rate × seats × days, kept as an exact fraction and rounded up once, with a minimum of 1 VND. For INCREASE, days = whole days remaining (at least 1). For SHORTFALL and same-plan renewal, days = plan months × 30.

| ID | Check | Command | Expected | Result |
| --- | --- | --- | --- | --- |
| U-1 | Demo catalog (4,900/20, 12,250/50, 24,500/200, 1 month each) gives a daily rate of 5.14 VND | `backend> .\mvnw.cmd -o test "-Dtest=SeatAddonPricingTest,SubscriptionMappingsTest"` | `dailyVnd()` = 5.14 | Passed |
| U-2 | Charge is rounded up once and is at least 1 VND | same | 3 seats × 10 days = 155; 3 × 30 = 463; 1 × 1 = 6 | Passed |
| U-3 | Averaging also works with a different number of plans | same | Two-plan catalog gives the exact fraction | Passed |
| U-4 | Remaining days use whole elapsed days (minimum 1); an ended period is rejected; period days = months × 30 | same | As specified | Passed (SeatAddonPricingTest 4/4) |
| U-5 | `renewalAddonAmountVnd` and the new quote fields are mapped to the API | same (`SubscriptionMappingsTest`) | Fields mapped | Passed (5/5) |
| U-6 | Quote panel shows the price per seat per day and the days charged; renewal sends `expectedAddonAmountVnd` and the total includes the server-computed add-on | `frontend> npx vitest run src/features/administration/subscription src/features/subscription` | `SeatAddonPanel` and `PlanCatalog` tests pass | Passed: 46/47 overall. The only failure is the unrelated `WorkspaceBoundary.test.tsx` route assertion (`/expert/target-roles`), which also failed before this change |
| U-7 | Type check | `frontend> npx tsc -b --noEmit` | Exit 0 | Passed |

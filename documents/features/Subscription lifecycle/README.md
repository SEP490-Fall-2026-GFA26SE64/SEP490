# Subscription Lifecycle

**Source:** [Version 2](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md), section 3.2(c), Functional Requirements.

**Aligned:** 2026-10-28. **Source requirements in this domain:** 6.

Each record below corresponds to one source bullet. Unspecified fields are intentionally blank; they are not approved designs or completed acceptance criteria. See the [catalog rules](../README.md#reading-rules) and [complete source coverage](../README.md#source-coverage).

## Current Implementation

**Source-inspected:** 2026-10-28. Statuses follow the [implementation legend](../README.md#current-implementation-overview); live payOS acceptance is not claimed.

| Requirement | Status | Current behavior | Remaining boundary |
| --- | --- | --- | --- |
| [FR-01.02](#fr-01-02) | API-backed slice | Guest pages load existing plans and display name, description, price, currency, calendar-month duration and Employee seats. Order creation supplies the selected plan/version. | Current currency is VND only; selection does not activate an entitlement before verified payment/application. |
| [FR-01.03](#fr-01-03) | API-backed slice | Purchase orders, payOS checkout, order-specific results, reconciliation and replacement/retry flows use backend state and persisted order snapshots. | Retry/replacement eligibility depends on the existing order outcome; unresolved provider state is not treated as an unpaid terminal result. |
| [FR-02.02](#fr-02-02) | Partial | Platform Administrators edit existing plan name, description, price, duration and seat limit. A saved edit becomes a new version that takes effect at 00:00 on the first day of next month (Asia/Ho_Chi_Minh); until then, catalogs and new orders use the current terms, and purchased terms or orders created earlier keep their snapshot. A later edit replaces the pending change, and administrators can cancel it (`POST /api/v1/platform/subscription-plans/{planId}/scheduled-change/cancel`). Stale versions are rejected. Prices are whole VND with no conversion. A one-time migration (V90) aligned completed plan purchase and renewal orders with each plan's current effective price, so orders, the current subscription, receipts and the finance dashboard show the same plan price; open orders and seat add-on orders were left unchanged. | Currency is displayed read-only in the UI and the backend rejects non-VND values. The source's currency-update capability is therefore constrained, not fully delivered. Only unit tests cover the scheduling ([evidence](../../testing/unit/REQ-032-F01-plan-change-next-month.md)); integration and browser checks have not been run. |
| [FR-03.06](#fr-03-06) | API-backed slice | System Administrators view current/scheduled paid periods, allocated/used seats and payment history, select a plan and pay for renewal. | This is the connected billing slice, not cancellation, refunds, invoices or all organization administration. |
| [FR-03.07](#fr-03-07) | API-backed slice (approved extension) | Organization Administrators buy 1–50 extra Employee seats for the current paid period, priced at a daily per-seat rate averaged over all platform plans × remaining days. The seats carry over to same-plan renewals and can be reduced from the next renewal. A paid scheduled period gets a separate shortfall payment. | Local/dev verified with the test payment double; live payOS not accepted. No refunds or mid-period seat removal. |
| [FR-07.02](#fr-07-02) | API-backed slice | The payOS adapter creates/queries payment links and verifies webhooks. Durable jobs record observations, validate the order and apply paid outcomes idempotently. | External credentials/provider availability are prerequisites. Browser callbacks alone cannot authorize payment application; live-provider acceptance remains separate. |
| [FR-07.04](#fr-07-04) | API-backed slice | Stored paid periods and seat counts drive purchase/renewal state, serialized Employee-seat admission and request-time workspace access, including suspension and administrator recovery access. | Entitlement checks do not replace the missing catalog-specific trusted actor/assignment integration described in [cross-domain boundaries](../README.md#cross-domain-boundaries). |

**Current inputs/rules:** plans require nonblank name/description, positive whole-VND price, positive calendar-month duration and positive Employee seats. Orders include expected plan version and an idempotency key. Member edits include a revision; purchased terms are immutable. These are observed implementation rules, not newly approved general product policies.

**Local/dev payOS option (2026-10-30):** `PAYOS_ENABLED` defaults to true. When explicitly disabled in local/dev, a fresh order uses an idempotent development bypass to activate its selected subscription/workspace without provider calls. Receipts/history label it **Development bypass (not paid)**, with no received amount or payment-confirmation timestamp. Existing external pending/paid orders are not converted; ordinary actor, plan/version, seat and workspace checks remain. Webhooks are rejected while payOS is disabled. Production/non-development environments refuse disabled integrations. This is a development convenience, not a free production subscription or verified payment. See [environment options](../../../.env.example) and [dated evidence](../../testing/system/REQ-060-061-028-integration-flags-20261030.md).

**Entry points:** `/packages`, `/guest/plans`, `/guest/checkout`, `/guest/payment-result`, `/admin/subscription`, `/admin/subscription/payment-result`, `/platform-admin/subscriptions`.

**Code references:** [subscription client](../../../frontend/src/features/subscription/subscriptionApi.ts), [plan editor](../../../frontend/src/features/subscription/PlatformPlansPage.tsx), [lifecycle API](../../../backend/src/main/java/com/adaptlearngraph/apis/SubscriptionLifecycleController.java), [plan terms](../../../backend/src/main/java/com/adaptlearngraph/entities/PlanTerms.java), [payment processor](../../../backend/src/main/java/com/adaptlearngraph/services/PaymentProcessor.java), [workspace/seat persistence](../../../backend/src/main/java/com/adaptlearngraph/repository/JdbcSubscriptionWorkspaceStore.java). Dated local evidence and external-service exclusions remain in the [testing guide](../../testing/README.md).

## Requirements

<a id="fr-01-02"></a>

### FR-01.02: Select a subscription

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-01.02 |
| 2. Requirement Name | Select a subscription |
| 3. Description | The Guest shall view existing subscription plans, compare their price, currency, duration, and allocated Employee seats, and select a plan. |
| 4. Actor | Guest |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-01-03"></a>

### FR-01.03: Pay for a subscription

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-01.03 |
| 2. Requirement Name | Pay for a subscription |
| 3. Description | The Guest shall pay for the selected subscription, view payment status, and retry an unsuccessful payment. |
| 4. Actor | Guest |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-02-02"></a>

### FR-02.02: Configure subscriptions

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-02.02 |
| 2. Requirement Name | Configure subscriptions |
| 3. Description | The Platform Administrator shall update existing subscription plans’ name, description, price, currency, duration, and allocated Employee-seat limit. |
| 4. Actor | Platform Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-03-06"></a>

### FR-03.06: Manage organization subscription

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.06 |
| 2. Requirement Name | Manage organization subscription |
| 3. Description | The System Administrator shall view subscription details, the paid period, allocated and used Employee seats, and payment history; select an existing plan for renewal; and pay to renew the subscription. |
| 4. Actor | System Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-03-07"></a>

### FR-03.07: Purchase additional Employee seats

Approved scope extension (2026-11-19); not a Version 2 source bullet.

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.07 |
| 2. Requirement Name | Purchase additional Employee seats |
| 3. Description | The Organization Administrator shall buy a few extra Employee seats without changing plan, keep them on later same-plan renewals and reduce them for the next renewal. |
| 4. Actor | Organization (System) Administrator of the same organization |
| 5. Preconditions | The current paid period is ACTIVE and has not ended. No renewal or seat payment is unresolved. |
| 6. Main Flow | On `/admin/subscription`, **Additional Employee seats** shows plan seats, additional seats and the total. The administrator enters 1–50 seats and gets a quote. The daily per-seat rate is (average price ÷ average seats ÷ (average months × 30)) across all plans in effect when the quote or order is made, not only the current plan. The price is rate × seats × whole days left in the period (at least 1), rounded up once to whole VND (at least 1 VND). The quote shows the rate (2 decimals) and the days charged. The administrator then pays through the existing payment flow. A verified payment raises the allocated seats and admission limit once and sends an "Additional Employee seats" confirmation email. |
| 7. Alternative / Exception Flows | Invalid quantity → inline error, 400. Another organization or a non-administrator → 403. A stale expected add-on value → 409. A pending renewal or seat order blocks new seat purchases and renewals until it is resolved. A reduction that would leave fewer seats than active Employees is rejected. If a paid period is already scheduled, an increase covers only the current period; a shortfall banner offers a fixed-quantity SHORTFALL payment at the same daily rate for the scheduled period's full length (months × 30 days). Until it is paid, admission stays at the scheduled ceiling. |
| 8. Postconditions | Add-on seats persist until reduced. A reduction takes effect at the next renewal, with no refund. Same-plan renewals include the add-ons at the daily rate × the plan's months × 30 days. The server computes this amount, and if the client's expected add-on amount is stale it returns 409. Existing orders keep their price snapshots. Renewing to a different plan resets add-ons to 0. Applied add-ons and order price snapshots are immutable. SEAT_ADDON orders appear in payment history. |
| 9. Acceptance Criteria | Dated evidence: [unit](../../testing/unit/FR-03-07-subscription-seat-addon-20261119.md), [integration](../../testing/integration/FR-03-07-subscription-seat-addon-20261119.md), [system](../../testing/system/FR-03-07-subscription-seat-addon-20261119.md). Average-plan seat pricing (2026-12-04): [unit](../../testing/unit/FR-03-07-seat-price-average-20261204.md), [integration](../../testing/integration/FR-03-07-seat-price-average-20261204.md), [system](../../testing/system/FR-03-07-seat-price-average-20261204.md). |

### FR-07.02: Process subscription payments

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-07.02 |
| 2. Requirement Name | Process subscription payments |
| 3. Description | The System shall create payment requests, verify payment outcomes, and record payment status and transaction history. |
| 4. Actor | System |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-07-04"></a>

### FR-07.04: Maintain subscription entitlements

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-07.04 |
| 2. Requirement Name | Maintain subscription entitlements |
| 3. Description | The System shall update subscription and renewal status, track allocated and used Employee seats, and control workspace access. |
| 4. Actor | System |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

## Legacy ID Traceability

These anchors preserve existing references, not additional functional requirements. They identify related source-level records only; former subfunctions, UI choices, policies and implementation claims are not reconfirmed by this mapping. Historical test results retain their original scope. Legacy IDs remain reserved and must not be reassigned.

| Legacy reference | Current source record / disposition |
| --- | --- |
| <a id="req-028"></a>REQ-028 | [FR-01.02](#fr-01-02); [FR-01.03](#fr-01-03); [FR-03.06](#fr-03-06); [FR-07.02](#fr-07-02) |
| <a id="req-028-f01"></a>REQ-028-F01 | [FR-01.02](#fr-01-02); [FR-03.06](#fr-03-06) |
| <a id="req-028-f02"></a>REQ-028-F02 | [FR-01.03](#fr-01-03); [FR-03.06](#fr-03-06); [FR-07.02](#fr-07-02) |
| <a id="req-028-f03"></a>REQ-028-F03 | [FR-01.03](#fr-01-03); [FR-03.06](#fr-03-06) |
| <a id="req-028-f04"></a>REQ-028-F04 | [FR-01.03](#fr-01-03) |
| <a id="req-032"></a>REQ-032 | [FR-02.02](#fr-02-02) |
| <a id="req-032-f01"></a>REQ-032-F01 | [FR-02.02](#fr-02-02) |
| <a id="req-045"></a>REQ-045 | [FR-07.02](#fr-07-02); [FR-07.03](../Organization%20onboarding/README.md#fr-07-03); [FR-07.04](#fr-07-04) |
| <a id="req-045-f01"></a>REQ-045-F01 | [FR-07.02](#fr-07-02) |
| <a id="req-045-f02"></a>REQ-045-F02 | [FR-07.03](../Organization%20onboarding/README.md#fr-07-03); [FR-07.04](#fr-07-04) |
| <a id="req-062"></a>REQ-062 | [FR-07.04](#fr-07-04) |
| <a id="req-062-f01"></a>REQ-062-F01 | [FR-07.04](#fr-07-04) |
| <a id="req-062-f02"></a>REQ-062-F02 | [FR-07.04](#fr-07-04) |
| <a id="req-062-f03"></a>REQ-062-F03 | [FR-07.04](#fr-07-04) |
| <a id="req-066"></a>REQ-066 | [FR-03.06](#fr-03-06) |
| <a id="req-066-f01"></a>REQ-066-F01 | [FR-03.06](#fr-03-06) |
| <a id="req-066-f02"></a>REQ-066-F02 | [FR-03.06](#fr-03-06) |

## Historical Links

<a id="follow-up-p101-r1-payos-missing-order-response-2026-10-26"></a>
<a id="local-delivery-2026-10-23"></a>
<a id="revision-2-implementation-overview"></a>
<a id="revision-3-amendment-shared-json-dependency"></a>
<a id="w2-administrator-pages-refactor--awaiting-approval"></a>

Older documents link here for implementation briefs or delivery records that are no longer part of this functional-requirements catalog. These compatibility anchors do not reproduce or reconfirm those designs, approvals or completion claims. Consult the dated [testing guides and evidence](../../testing/README.md) for recorded verification; the source-level requirements above do not certify runtime behavior.

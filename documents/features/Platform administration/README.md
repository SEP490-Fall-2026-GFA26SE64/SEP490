# Platform Administration

**Source:** [Version 2](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md), section 3.2(c), Functional Requirements.

**Aligned:** 2026-10-28. **Source requirements in this domain:** 2.

Each record below corresponds to one source bullet. Unspecified fields are intentionally blank; they are not approved designs or completed acceptance criteria. See the [catalog rules](../README.md#reading-rules) and [complete source coverage](../README.md#source-coverage).

## Current Implementation

**Source-inspected:** 2026-10-28. See the [implementation legend](../README.md#current-implementation-overview).

**FR-02.01 follow-up, 2026-11-04:** the provisioned-organization directory now includes real administrator assignments and subscription coverage. Organization details remain intentionally read-only in this delivered slice.

**Layout follow-up, 2026-11-13:** the real directory now uses the earlier Platform Administrator sidebar/header, KPI cards and organization table. Search covers organization name/ID and administrator name/email; workspace-access filters and 10-row pagination do not change global KPI totals. Unsupported prototype fields/actions are not restored. [Local verification and manual checklist](../../testing/system/REQ-064-manage-organizations-20261104.md#2026-11-13-platform-layout-restoration).

**Profile follow-up, 2026-11-14:** each row shows the onboarding profile (workspace URL, industry, country, created date) and the System Administrator with email and phone; a read-only "View details" dialog adds organization ID, company size, all administrators and subscription. Search also matches workspace URL and phone. [Local verification and manual checklist](../../testing/system/REQ-064-manage-organizations-20261104.md#2026-11-14-organization-profile-and-system-administrator-phone).
| Requirement | Status | Current behavior | Remaining boundary |
| --- | --- | --- | --- |
| [FR-02.01](#fr-02-01) | API-backed slice | The active organizations route lists provisioned organizations with their onboarding profile (workspace URL, industry, company size, country, created date), separate workspace access/setup states, subscription status/current paid plan/period, and current organization-administrator assignments with names, emails and active/inactive status. Named confirmation precedes persisted suspension/reactivation. | Organization details are read-only; profile editing and registrations without a provisioned workspace remain outside this slice. This is not completion of the full source requirement. |
| [FR-02.03](#fr-02-03) | Partial (API-backed dashboard) + Prototype | `/platform-admin/dashboard` (default Platform Administrator landing, first sidebar item) has two sub-tabs selected by `?tab=organizations|finance`. **Organizations** aggregates the real workspace directory: total, active/suspended access, setup ready/provisioning/failed, subscription active/scheduled/expired/none, current-plan distribution, five newest organizations, new organizations this month and per month (12 months), subscription coverage, employee seats used versus allocated across all organizations, subscriptions ending within 30 days and organizations needing attention (suspended or failed setup). **Finance** reads the real payment-order ledger: paid revenue (VND), paying organizations, average order value, revenue per paying organization, current month and month-over-month change, payment success rate, partially paid orders flagged for reconciliation, 12-month revenue, revenue by purchase/renewal/seat add-on and by plan, orders by payment status in three groups (Payment Confirmed, Pending, Unpaid) and the ten newest transactions. Each tab offers a section picker. The Learning upload limits page is hidden (no navigation item; its route redirects to the dashboard). The separate Activity route still displays browser-stored sample audit events and fixed health indicators. | Registration outcomes, service errors and administrative audit events are not yet backed by persisted telemetry; the Activity page remains a prototype and a health badge is not a service check. No date-range filter or export on the dashboard. |

**Entry points:** `/platform-admin` redirects to `/platform-admin/dashboard` ([PlatformDashboardPage](../../../frontend/src/features/platform-admin/PlatformDashboardPage.tsx)). `/platform-admin/organizations` renders [PlatformWorkspacePage](../../../frontend/src/features/subscription/PlatformWorkspaceControls.tsx), not the older [organization prototype](../../../frontend/src/features/platform-admin/PlatformOrganizationsPage.tsx). `/platform-admin/activity` renders the [activity prototype](../../../frontend/src/features/platform-admin/PlatformActivityMonitoringPage.tsx), backed by the [platform browser store](../../../frontend/src/features/platform-admin/platformAdminStore.ts). Plan administration is covered under [Subscription lifecycle](../Subscription%20lifecycle/README.md#current-implementation).

**Backend reference:** [lifecycle API](../../../backend/src/main/java/com/adaptlearngraph/apis/SubscriptionLifecycleController.java) and [workspace persistence](../../../backend/src/main/java/com/adaptlearngraph/repository/JpaSubscriptionWorkspaceStore.java). Password-only seeded Platform Administrator identity is a separate implemented slice; see [Workspace administration](../Workspace%20administration/README.md#implemented-policy-reference).

### Implemented organization-directory rules

- Only an authenticated Platform Administrator can use this cross-organization directory and its workspace controls. Organization users do not receive platform authority.
- Displayed administrators are current organization-administrator role assignments, including inactive assignments, rather than a permanent copy of the original registration contact. A missing display name, missing administrator assignment or absent current subscription period remains explicit.
- Only the administrator whose account created the registration is labelled System Administrator and shows the onboarding phone ("Not provided" when absent). Profile fields missing on older registrations display "Not provided"; the policies-acceptance timestamp is not shown.
- Administrative suspension, provisioning readiness and paid coverage are distinct. Current plan dates come from the purchased paid period; expired or future coverage is not shown as currently active.
- Suspend/reactivate requires confirmation naming the organization. Cancel leaves it unchanged; API errors remain visible and retryable. Reactivation does not renew subscriptions or complete workspace setup. Existing trusted audit and entitlement rules remain in force.
- No organization-profile editing, administrator reassignment, payment mutation or provisioning-retry action is supplied here. [Local verification and manual checklist](../../testing/system/REQ-064-manage-organizations-20261104.md).

### Implemented dashboard rules (FR-02.03)

- Only an authenticated Platform Administrator can read the dashboard and `GET /api/v1/platform/finance/summary`; anonymous callers receive 401 and organization users 403. The dashboard is read-only.
- Revenue counts only orders with confirmed payment (PAID), using the observed paid amount, grouped by payment date in Asia/Ho_Chi_Minh. Partially paid orders are shown separately as needing reconciliation and are not revenue. The payment-status chart groups orders as Payment Confirmed (paid), Pending (creating/pending/awaiting confirmation/partially paid) and Unpaid (unpaid-terminal/payment exception); development-bypass orders are not payments and are left out of these groups and never counted as revenue, so local stacks without payOS may show zero revenue. Payment labels use a plain "-" (for example "Unpaid - retry eligible"). Seat totals use each organization's current paid period (employee plus extra seats) and its active Employee memberships.
- Organization metrics reuse the same directory rules as FR-02.01 (access, setup and paid coverage remain distinct). Loading, error-with-retry and empty states are explicit. [Local verification and manual checklist](../../testing/system/FR-02-03-platform-dashboard-20261201.md), [round 2](../../testing/system/FR-03-05-FR-04-07-FR-02-03-dashboards-r2-20261223.md).

## Requirements

<a id="fr-02-01"></a>

### FR-02.01: Manage organizations

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-02.01 |
| 2. Requirement Name | Manage organizations |
| 3. Description | The Platform Administrator shall view registered organizations, workspace and subscription status, and designated organization administrators; update organization details; and suspend or reactivate workspaces. |
| 4. Actor | Platform Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-02-03"></a>

### FR-02.03: Monitor platform activity

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-02.03 |
| 2. Requirement Name | Monitor platform activity |
| 3. Description | The Platform Administrator shall view registration and workspace setup outcomes, organization and subscription counts, payment status and amounts, service errors, and administrative audit events. |
| 4. Actor | Platform Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

## Legacy ID Traceability

These anchors preserve existing references, not additional functional requirements. They identify related source-level records only; former subfunctions, UI choices, policies and implementation claims are not reconfirmed by this mapping. Historical test results retain their original scope. Legacy IDs remain reserved and must not be reassigned.

| Legacy reference | Current source record / disposition |
| --- | --- |
| <a id="req-064"></a>REQ-064 | [FR-02.01](#fr-02-01) |
| <a id="req-064-f01"></a>REQ-064-F01 | [FR-02.01](#fr-02-01) |
| <a id="req-064-f02"></a>REQ-064-F02 | [FR-02.01](#fr-02-01) |
| <a id="req-064-f03"></a>REQ-064-F03 | [FR-02.01](#fr-02-01) |
| <a id="req-064-f04"></a>REQ-064-F04 | [FR-02.01](#fr-02-01) |
| <a id="req-030"></a>REQ-030 | [FR-02.03](#fr-02-03) |
| <a id="req-030-f01"></a>REQ-030-F01 | [FR-02.03](#fr-02-03) |
| <a id="req-031"></a>REQ-031 | [FR-02.03](#fr-02-03) |
| <a id="req-031-f01"></a>REQ-031-F01 | [FR-02.03](#fr-02-03) |
| <a id="req-065"></a>REQ-065 | [FR-02.03](#fr-02-03) |
| <a id="req-065-f01"></a>REQ-065-F01 | [FR-02.03](#fr-02-03) |
| <a id="req-065-f02"></a>REQ-065-F02 | [FR-02.03](#fr-02-03) |

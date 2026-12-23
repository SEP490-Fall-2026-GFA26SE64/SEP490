# Workspace Administration and Access

**Source:** [Version 2](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md), section 3.2(c), Functional Requirements.

**Aligned:** 2026-10-28. **Source requirements in this domain:** 5.

Each record below corresponds to one source bullet. Unspecified fields are intentionally blank; they are not approved designs or completed acceptance criteria. See the [catalog rules](../README.md#reading-rules) and [complete source coverage](../README.md#source-coverage).

## Current Implementation

**Source-inspected:** 2026-10-28. See the [implementation legend](../README.md#current-implementation-overview); the existing approved identity policy below is preserved.

| Requirement | Status | Current behavior | Remaining boundary |
| --- | --- | --- | --- |
| [FR-03.01](#fr-03-01) | API-backed slice | System Administrators list/filter members and pending activations, create/resend activation invitations, edit member name/role/department/job position (and Employee target role & starting level persisted through the PostgreSQL member profile reference) and activate/deactivate memberships. Invitees set their own password through a single-use activation flow. Administrators can also bulk-invite up to 50 users per `.xlsx` file (**Import Excel**): a downloadable EN/VI template (Instructions tab first, then Users with the header in row 1, orange required / light-orange optional headers and drop-downs, and Lists with the current departments/job positions/Current roles; styled like the organization-structure template). The optional **Current role** column (renamed from "Target role"; older files with the previous header still parse) assigns an Employee's current published or staged role and starting level; staged roles imported during onboarding are assignable immediately. Import also provides a per-row validation preview mirroring the Create User rules, partial import of valid rows through the same invitation API, and a downloadable error report. | No account hard-delete operation is implied. External activation-email delivery remains environment-dependent. Bulk import is client-side and sends one invitation request per row; template drop-downs are flat lists (combinations are checked in the preview). |
| [FR-03.03](#fr-03-03) | Partial | Member administration assigns one organization-side role and changes membership access with seat/revision checks and last-administrator safeguards. The current policy allows exactly one role per account. | There is no general editable permission matrix. Catalog authorization still uses legacy/local actor mechanisms rather than complete trusted job position/Expert assignment enforcement. |
| [FR-03.04](#fr-03-04) | Prototype | Organization settings show the real workspace slug and address (`/workspace/{slug}`) read-only, and edit company name/contact and browser-stored workspace options. | These changes do not update the backend organization profile or enforce the displayed session, MFA, scoring or notification settings. |
| [FR-03.05](#fr-03-05) | Partial | The System Administrator **Dashboard** tab (`/admin/dashboard`) summarizes the signed-in organization from existing APIs: active/total members, members by role, employee seats used, subscription plan and days remaining, published target roles, departments/job positions with member distribution, and items needing attention (pending/failed/expired invitations, Employees missing a department, job position or target role). Charts visualize seat usage (gauge) with the current subscription period timeline, members by role (donut), members per department stacked by role, account/invitation status with invitations created per week over 8 weeks, Employee setup completeness (department/job position/target role), target-role status with knowledge-graph catalog counts, and confirmed payments with the latest orders. Panels animate in sequence (no motion when reduced motion is preferred). A section picker shows all sections or only Subscription & seats, People & access, or Organization & catalog. The organization knowledge graph itself is opened by the L&D Manager. It shows a display-only warning when seats are ≥ 90 % used or the subscription ends within 14 days without a scheduled period, and a critical alert when seats are full or the subscription is expired, inactive or missing. Each card loads and fails independently with a retry; other roles are denied. ([evidence](../../testing/system/FR-03-05-admin-dashboard-20261119.md), [visualization evidence](../../testing/system/FR-04-07-dashboard-visualization-20261223.md), [round 2](../../testing/system/FR-03-05-FR-04-07-FR-02-03-dashboards-r2-20261223.md)) | There is no activity/audit feed: the backend audit store is not organization-scoped and actual role/content/publication/assessment/pathway events are not aggregated. |
| [FR-07.01](#fr-07-01) | Partial | Real password authentication, current-session lookup, sign-out, Organization Administrator MFA/recovery, member activation, self-service password recovery (`/forgot-password`, `/reset-password` with 15-minute single-use cryptographic tokens and anti-enumeration), profile password management (`/profile` with current password verification and cross-session revocation) and role-specific route entry exist. Identity/billing operations check authenticated principals and access state. Each organization is served under `/workspace/{slug}`; members can enter only their own workspace, and organization-scoped catalog APIs (job positions, competencies, micro-skills, target roles, learning modules, question-bank skills) read and write only the caller organization's graph data. | This is not complete authorization for every feature API: local catalog access/configured Employee identity and client actor/company inputs remain. Prototype pages inside a protected layout are not thereby production-authorized workflows. |

**Member inputs/rules:** full name, email and a single role are used when inviting a member; Employee department and job position are required and the job position must belong to the selected organization department. When editing or creating an Employee, Administrators can also assign a Published Target Role (filtered to the Employee's selected Job Position / Department) and starting Level, which are persisted in the PostgreSQL member profile (`platform.job_position_department_reference` / `platform.organization_membership`) and displayed in the User Directory table, User Details modal, and Edit User dialog. Existing historical references and legitimate nulls for other roles are handled separately. Updates carry a revision, and Employee admission observes subscription seats. The API's role-array shape does not permit multiple account roles.

**Entry points:** `/login`, `/forgot-password`, `/reset-password`, `/profile`, `/activate` (also `/active`), `/workspace/{slug}/admin/users`, `/workspace/{slug}/admin/organization-settings`, `/workspace/{slug}/admin/dashboard` (older `/admin/...` links redirect to the member's own workspace). Login and activation use the same illustrated authentication layout; activation retains its own validation and single-use proof flow. After successful authentication `/login` enters the member's own workspace (or the Platform Administrator directory) automatically, without a confirmation click; freshly issued MFA recovery codes must be acknowledged first, and accounts without exactly one valid role or a workspace address stay on the page with an error. The alias preserves incoming proof fragments. The old `/ld-manager/users` route redirects to administrator user management; it does not grant L&D Managers account-management permission.

**Organization knowledge graph (read-only, local/demo slice):** L&D Managers open **Knowledge Graph** under Learning design (`/workspace/{slug}/ld-manager/knowledge-graph`; moved from the System Administrator portal on 2026-12-23, and the administrator no longer has this entry) to explore their own organization's live catalog as an interactive graph canvas (not a table or list): Job positions → Target roles → Levels → Competencies → Micro-skills, micro-skill prerequisites, Learning modules that teach micro-skills and Certificates required by micro-skills. A filter panel offers name/code search (matches are highlighted on the canvas), node type, a Job position → Target role → Level → Competency scope and Competency/Learning module/Certificate layer toggles. Clicking a node shows its code, status, review status, description and related nodes; double-click or **Explore branch** opens the next layer. Only ACTIVE nodes and relationships are shown (Target roles ACTIVE or PUBLISHED). The view cannot edit the graph. The `GET /api/v1/organizations/{organizationId}/knowledge-graph` API is limited to L&D Managers and Organization Administrators of that organization; other roles and other organizations receive 403 and the page shows "Access denied". [Evidence and manual checklist](../../testing/system/ADMIN-organization-knowledge-graph-20261118.md), [move to L&D Manager](../../testing/system/FR-03-05-FR-04-07-FR-02-03-dashboards-r2-20261223.md).

**Code references:** [real user directory](../../../frontend/src/features/administration/user-management/UserManagementPage.tsx), [bulk Excel import](../../../frontend/src/features/administration/user-management/import/UserImportDialog.tsx) ([evidence](../../testing/system/FR-03-01-bulk-user-import-20261117.md)), [authentication service](../../../backend/src/main/java/com/adaptlearngraph/services/WorkspaceAuthenticationService.java), [password reset service](../../../backend/src/main/java/com/adaptlearngraph/services/PasswordResetService.java), [forgot password page](../../../frontend/src/features/auth/ForgotPasswordPage.tsx), [reset password page](../../../frontend/src/features/auth/ResetPasswordPage.tsx), [profile page](../../../frontend/src/features/profile/ProfilePage.tsx), [activation adapter](../../../backend/src/main/java/com/adaptlearngraph/repository/JdbcMemberActivationAdapter.java), [assignment validation](../../../backend/src/main/java/com/adaptlearngraph/repository/JdbcMemberReferenceValidator.java), [settings prototype](../../../frontend/src/features/administration/settings/OrganizationSettingsPage.tsx), [administrator dashboard](../../../frontend/src/features/administration/dashboard/AdminDashboardPage.tsx), [local catalog boundary](../../../backend/src/main/java/com/adaptlearngraph/config/LocalCatalogSecurityConfiguration.java).

## Requirements

<a id="fr-03-01"></a>

### FR-03.01: Manage user accounts

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.01 |
| 2. Requirement Name | Manage user accounts |
| 3. Description | The System Administrator shall create, view, and update user accounts and activate or deactivate organization memberships. |
| 4. Actor | System Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-03-03"></a>

### FR-03.03: Manage roles and permissions

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.03 |
| 2. Requirement Name | Manage roles and permissions |
| 3. Description | The System Administrator shall assign or remove organization-side roles and manage workspace access permissions. |
| 4. Actor | System Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-03-04"></a>

### FR-03.04: Manage system configuration

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.04 |
| 2. Requirement Name | Manage system configuration |
| 3. Description | The System Administrator shall view and update organization profile details and workspace settings. |
| 4. Actor | System Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-03-05"></a>

### FR-03.05: Monitor system activity

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-03.05 |
| 2. Requirement Name | Monitor system activity |
| 3. Description | The System Administrator shall view workspace activity and audit records, including role and content changes, approvals, publications, assessment submissions, and pathway reviews. |
| 4. Actor | System Administrator |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-07-01"></a>

### FR-07.01: Authenticate users and authorize access

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-07.01 |
| 2. Requirement Name | Authenticate users and authorize access |
| 3. Description | The System shall authenticate users, manage sign-in sessions, and authorize access to platform and organization functions. |
| 4. Actor | System |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

## Implemented Policy Reference

The separately approved [single-role identity policy](../../ARCHITECTURE.md#single-role-identity-and-platform-seed-2026-10-28) implements a bounded portion of FR-03.01/03.03/07.01: one role per account, password-only seeded Platform Admin, preserved Organization Admin MFA, and activated Expert/L&D/Employee entry into their corresponding layouts without MFA. Account edits retain authorization, seat, assignment and history safeguards. The source-only requirement records above remain unchanged; [verification and manual checks](../../testing/system/REQ-037-single-role-activation.md) define the delivered local scope, not completion of the entire domain.

## Legacy ID Traceability

These anchors preserve existing references, not additional functional requirements. They identify related source-level records only; former subfunctions, UI choices, policies and implementation claims are not reconfirmed by this mapping. Historical test results retain their original scope. Legacy IDs remain reserved and must not be reassigned.

| Legacy reference | Current source record / disposition |
| --- | --- |
| <a id="req-022"></a>REQ-022 | [FR-03.01](#fr-03-01); [FR-03.03](#fr-03-03) |
| <a id="req-022-f01"></a>REQ-022-F01 | [FR-03.01](#fr-03-01) |
| <a id="req-022-f02"></a>REQ-022-F02 | [FR-03.01](#fr-03-01) |
| <a id="req-022-f03"></a>REQ-022-F03 | [FR-03.01](#fr-03-01) |
| <a id="req-022-f05"></a>REQ-022-F05 | [FR-03.03](#fr-03-03) |
| <a id="req-022-f06"></a>REQ-022-F06 | [FR-03.01](#fr-03-01) |
| <a id="req-022-f07"></a>REQ-022-F07 | [FR-03.03](#fr-03-03) |
| <a id="req-022-f08"></a>REQ-022-F08 | [FR-03.03](#fr-03-03) |
| <a id="req-037"></a>REQ-037 | [FR-07.01](#fr-07-01) |
| <a id="req-037-f01"></a>REQ-037-F01 | [FR-07.01](#fr-07-01) |
| <a id="req-037-f02"></a>REQ-037-F02 | [FR-07.01](#fr-07-01) |
| <a id="req-040"></a>REQ-040 | Supporting security concern under [Version 2, section 3.2(d)](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md); not a standalone functional requirement. |
| <a id="req-040-f01"></a>REQ-040-F01 | Supporting security concern under [Version 2, section 3.2(d)](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md); not a standalone functional requirement. |
| <a id="req-040-f02"></a>REQ-040-F02 | Supporting security concern under [Version 2, section 3.2(d)](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md); not a standalone functional requirement. |
| <a id="req-057"></a>REQ-057 | [FR-03.04](#fr-03-04) |
| <a id="req-057-f01"></a>REQ-057-F01 | [FR-03.04](#fr-03-04) |
| <a id="req-057-f02"></a>REQ-057-F02 | [FR-03.04](#fr-03-04) |
| <a id="req-058"></a>REQ-058 | [FR-03.05](#fr-03-05) |
| <a id="req-058-f01"></a>REQ-058-F01 | [FR-03.05](#fr-03-05) |
| <a id="req-058-f02"></a>REQ-058-F02 | [FR-03.05](#fr-03-05) |

## Historical Links

<a id="implementation-brief-req-037-f01-login-appearance-restoration"></a>

Older documents link here for implementation briefs or delivery records that are no longer part of this functional-requirements catalog. These compatibility anchors do not reproduce or reconfirm those designs, approvals or completion claims. Consult the dated [testing guides and evidence](../../testing/README.md) for recorded verification; the source-level requirements above do not certify runtime behavior.

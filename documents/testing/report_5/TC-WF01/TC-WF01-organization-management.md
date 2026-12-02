# Organization Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Organization Management |
| Test requirement | Verify that the Platform Administrator can view and suspend organizations, and that members of a suspended organization cannot use its workspace |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F22` – `TC-WF01-F24` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F22-01` – `UT-WF01-F22-06` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F22 | Verify that the Platform Administrator can view, search and filter the organizations and open an organization's details. | 1. Open the sign-in page (`/login`).<br>2. Fill **Email** and **Password** of the Platform Administrator and click **Sign in**.<br>3. Fill **Authenticator code** with the current six-digit code and click **Verify**.<br>4. In the sidebar, click **Organizations** (`/platform-admin/organizations`).<br>5. Review the statistic cards and the organization list.<br>6. Fill **Search organizations**: `Mekong`.<br>7. Click the **Suspended** filter, then click **All organizations**.<br>8. On the row `Mekong Cloud Works`, click **View details**. | - The cards **Provisioned organizations**, **Active workspace access**, **Suspended workspace access** and **Active subscriptions** are shown, and the list shows at most 10 organizations per page.<br>- Searching `Mekong` lists only `Mekong Cloud Works`; with the **Suspended** filter the list shows "No organizations match your search or filter."<br>- The **Organization details** dialog shows the **Organization profile**, **Administrators** and **Subscription** sections. | - Application is running.<br>- The Platform Administrator account is active and has an authenticator enrolled.<br>- Organization `Mekong Cloud Works` (workspace `/workspace/mekong-cloud`) is provisioned with a System Administrator and its workspace access is **Active**. |
| TC-WF01-F23 | Verify that the Platform Administrator can suspend an organization's workspace. | 1. Sign in at `/login` as the Platform Administrator (**Email**, **Password**, **Sign in**, then **Authenticator code** and **Verify**).<br>2. In the sidebar, click **Organizations**.<br>3. Note the value of the **Suspended workspace access** card.<br>4. Fill **Search organizations**: `Mekong`.<br>5. On the row `Mekong Cloud Works`, click **Suspend workspace**.<br>6. In the **Suspend workspace?** dialog, click **Confirm suspension**. | - The dialog shows "Workspace access will be blocked. Subscription periods will not change." and closes after confirmation.<br>- **Workspace access** of `Mekong Cloud Works` changes to **Suspended** and its action button changes to **Reactivate**.<br>- The **Suspended workspace access** card increases by 1. | - Application is running.<br>- The Platform Administrator account is active and has an authenticator enrolled.<br>- Organization `Mekong Cloud Works` is provisioned and its workspace access is **Active**. |
| TC-WF01-F24 | Verify that members of a suspended organization cannot access the workspace. | 1. Open the sign-in page (`/login`).<br>2. Fill **Email**: `employee.qa@mekong-cloud.test`.<br>3. Fill **Password**: `Str0ngPassphrase!` and click **Sign in**.<br>4. Open `/workspace/mekong-cloud/employee/overview`.<br>5. Review the displayed page. | - The **Workspace access** page is displayed instead of the employee overview, with the message "Workspace access is not permitted for this account and entitlement."<br>- No workspace function is available; only the **Sign in** link is offered. | - Application is running.<br>- Organization `Mekong Cloud Works` (workspace `mekong-cloud`) has a ready workspace, a current paid subscription, and its workspace access is **Suspended**.<br>- Employee account `employee.qa@mekong-cloud.test` with password `Str0ngPassphrase!` is active and belongs to that organization. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F22 – View organizations | `UT-WF01-F22-01`, `UT-WF01-F22-02` |
| TC-WF01-F23 – Suspend organization workspace | `UT-WF01-F22-03`, `UT-WF01-F22-05`, `UT-WF01-F22-06` |
| TC-WF01-F24 – Suspended workspace access | `UT-WF01-F22-04`, `UT-WF01-F22-05`, `UT-WF01-F22-06` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F22-01](#ut-wf01-f22-01--authorize-and-list-platform-organizations) | Authorize and list platform organizations | Verify that only a signed-in Platform Administrator can load the list of organizations. | A user is signed in. | `SubscriptionLifecycleService` | `workspaces()` | 6 | 2 | 3 | 1 |
| [UT-WF01-F22-02](#ut-wf01-f22-02--build-organization-directory) | Build organization directory | Verify that each organization is listed with its profile, workspace status, administrators and the correct subscription status for the current time. | Organizations with workspaces exist. | `JpaSubscriptionWorkspaceStore` | `workspaces()` | 11 | 4 | 3 | 4 |
| [UT-WF01-F22-03](#ut-wf01-f22-03--suspend-or-reactivate-organization-workspace) | Suspend or reactivate organization workspace | Verify that only an active Platform Administrator can suspend or reactivate an existing organization's workspace and that every change is recorded. | The organization exists. | `JpaSubscriptionWorkspaceStore` | `suspend()` | 10 | 2 | 5 | 3 |
| [UT-WF01-F22-04](#ut-wf01-f22-04--check-workspace-entry-for-the-signed-in-member) | Check workspace entry for the signed-in member | Verify that a signed-in member is checked against their own organization before entering the workspace, and is refused when not allowed. | A member is signed in. | `SubscriptionLifecycleService` | `requireWorkspace()` | 6 | 2 | 3 | 1 |
| [UT-WF01-F22-05](#ut-wf01-f22-05--enforce-workspace-access-rules-for-an-account) | Enforce workspace access rules for an account | Verify that workspace access is refused when the organization is suspended, unpaid, not ready, unknown or not the member's own, and that only a Platform Administrator may suspend workspaces. | The account exists. | `JpaSubscriptionWorkspaceStore` | `require()` | 13 | 3 | 6 | 4 |
| [UT-WF01-F22-06](#ut-wf01-f22-06--decide-workspace-permission) | Decide workspace permission | Verify that each role is granted or refused each workspace action correctly, including while the workspace is suspended. | None | `SubscriptionAccessPolicy` | `permits()` | 13 | 3 | 6 | 4 |
| **Total** | | | | | | **59** | 16 | 26 | 17 |

### 2.3 Unit Test Specifications

#### UT-WF01-F22-01 – Authorize and list platform organizations

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-01 |
| Function Name | Authorize and list platform organizations |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `List<Workspace> workspaces()` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that only a signed-in Platform Administrator can load the list of organizations. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 | 3 | 1 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-11-04T00:00:00Z (T0) | O | O | O | O | O | O |
|  |  | Signed-in user platform@adaptlearn.test is a Platform Administrator with no organization | O | O |  |  |  | O |
|  |  | Signed-in user admin@acme.test is an Organization Administrator of org-acme |  |  | O |  |  |  |
|  |  | No user is signed in (authentication is required) |  |  |  | O |  |  |
|  |  | Signed-in session has no user account attached |  |  |  |  | O |  |
|  |  | Signed-in user is allowed to manage organization suspension | O | O |  |  |  | O |
|  |  | Signed-in user is not allowed to manage organization suspension |  |  | O |  | O |  |
|  |  | Organizations Acme Learning (active) and Mekong Cloud Works (active) exist | O |  |  |  |  |  |
|  |  | No organizations exist |  | O |  |  |  |  |
|  |  | Organizations Acme Learning (active) and Mekong Cloud Works (suspended) exist |  |  |  |  |  | O |
| **Confirm** | **Return** | `{Workspace(Acme Learning, ACTIVE), Workspace(Mekong Cloud Works, ACTIVE)}` | O |  |  |  |  |  |
|  |  | `{}` |  | O |  |  |  |  |
|  |  | `{Workspace(Acme Learning, ACTIVE), Workspace(Mekong Cloud Works, SUSPENDED)}` |  |  |  |  |  | O |
|  | **Exception** | None | O | O |  |  |  | O |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  | O |  | O |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` (propagated) |  |  |  | O |  |  |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  |  | O |  | O |  |
|  |  | "Complete the required authentication before continuing." |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | A | A | N |
| | **Passed / Failed** | |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |

#### UT-WF01-F22-02 – Build organization directory

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-02 |
| Function Name | Build organization directory |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `List<Workspace> workspaces(Instant now)` |
| Test Class | `PlatformWorkspaceDirectoryTest` |
| Test Requirement | Verify that each organization is listed with its profile, workspace status, administrators and the correct subscription status for the current time. |
| Created By | |
| Executed By | |
| Lines of Code | 28 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 4 | 3 | 4 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-11-04T00:00:00Z (T0) | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Organization org-acme Acme Learning is active with a ready workspace (slug acme) | O |  | O | O | O | O |  | O | O | O | O |
|  |  | Organization org-acme Acme Learning is suspended with a ready workspace (slug acme) |  |  |  |  |  |  | O |  |  |  |  |
|  |  | No organization has a workspace |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Acme profile: Software Engineering & AI, 21 - 50 employees, country VN, created 2026-10-01T00:00:00Z | O |  | O | O | O | O | O | O | O |  | O |
|  |  | Acme was registered by admin@acme.test with phone +84901234567 | O |  | O | O | O | O | O | O | O |  | O |
|  |  | Acme has no industry, headcount, country, created date, registrant or registrant phone |  |  |  |  |  |  |  |  |  | O |  |
|  |  | admin@acme.test (Owner) is an Acme administrator with active membership and active account | O |  | O | O | O | O | O | O |  | O | O |
|  |  | second.admin@acme.test is also an Acme administrator, with no name and unknown membership status |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Acme has no administrators |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Acme has a Gold subscription from T0-30d to T0+30d | O |  |  |  |  |  | O | O | O | O |  |
|  |  | Acme has a Gold subscription from T0 to T0+60s |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Acme has a Gold subscription from T0-60s to T0 |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Acme has a Gold subscription from T0+60s to T0+120s |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Acme has no subscription periods |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Acme has an expired period T0-60d to T0-30d and a future period T0+1d to T0+31d |  |  |  |  |  |  |  |  |  |  | O |
|  | **now** | `T0` | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `{}` |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, READY, Gold ACTIVE, {admin@acme.test System Admin +84901234567})}` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, CurrentPlan(Gold, T0, T0+60s))}` |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, subscription EXPIRED, current plan null)}` |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, subscription SCHEDULED, current plan null)}` |  |  |  |  | O |  |  |  |  |  | O |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, subscription NONE, current plan null)}` |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, SUSPENDED, READY, Gold ACTIVE)}` |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `{Workspace(org-acme, Gold ACTIVE, {admin@acme.test System Admin, second.admin@acme.test (no name, inactive)})}` |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `{Workspace(org-acme, Acme Learning, ACTIVE, Gold ACTIVE, administrators {})}` |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `{Workspace(org-acme, slug acme, profile fields null, {admin@acme.test not System Admin, phone null})}` |  |  |  |  |  |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | N | N | N | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F22-03 – Suspend or reactivate organization workspace

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-03 |
| Function Name | Suspend or reactivate organization workspace |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `void suspend(Actor actor, UUID organizationId, boolean suspended, Instant now)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that only an active Platform Administrator can suspend or reactivate an existing organization's workspace and that every change is recorded. |
| Created By | |
| Executed By | |
| Lines of Code | 8 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 | 5 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-11-04T00:00:00Z (T0) | O | O | O | O | O | O | O | O | O | O |
|  |  | Organization org-acme Acme Learning is active | O |  |  | O | O | O | O | O | O | O |
|  |  | Organization org-acme Acme Learning is suspended |  | O | O |  |  |  |  |  |  |  |
|  |  | Organization org-acme exists | O | O | O |  | O | O | O | O | O | O |
|  |  | Organization org-unknown does not exist |  |  |  | O |  |  |  |  |  |  |
|  |  | platform@adaptlearn.test has an active account with no organization membership | O | O | O |  |  |  |  |  |  |  |
|  |  | platform@adaptlearn.test account is deactivated |  |  |  |  |  |  | O |  |  |  |
|  |  | platform@adaptlearn.test account does not exist |  |  |  |  |  |  |  | O |  |  |
|  |  | platform@adaptlearn.test has an active account and an active membership holding only the Employee role |  |  |  |  |  |  |  |  | O |  |
|  |  | platform@adaptlearn.test account status is not recorded |  |  |  |  |  |  |  |  |  | O |
|  |  | platform@adaptlearn.test is registered as a Platform Administrator | O | O | O |  |  |  | O |  | O | O |
|  |  | admin@acme.test is an active Organization Administrator of org-acme, not a Platform Administrator |  |  |  |  |  | O |  |  |  |  |
|  | **actor** | null |  |  |  |  | O |  |  |  |  |  |
|  | **accountId** | `"acc-platform"` (platform@adaptlearn.test) | O | O | O | O |  |  | O | O | O | O |
|  |  | `"acc-admin"` (admin@acme.test) |  |  |  |  |  | O |  |  |  |  |
|  | **mfaVerified** | true | O | O | O | O |  | O | O | O | O | O |
|  | **mfaRequired** | true | O | O | O | O |  | O | O | O | O | O |
|  | **organizationId** | `"org-acme"` | O | O | O |  | O | O | O | O | O | O |
|  |  | `"org-unknown"` (no such organization) |  |  |  | O |  |  |  |  |  |  |
|  | **suspended** | true | O |  | O | O | O | O | O | O | O | O |
|  |  | false |  | O |  |  |  |  |  |  |  |  |
|  | **now** | `T0` | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O | O | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  | O | O | O | O | O | O | O |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  |  |  | O | O | O | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | A | A | A | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F22-04 – Check workspace entry for the signed-in member

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-04 |
| Function Name | Check workspace entry for the signed-in member |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `void requireWorkspace()` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that a signed-in member is checked against their own organization before entering the workspace, and is refused when not allowed. |
| Created By | |
| Executed By | |
| Lines of Code | 4 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 | 3 | 1 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-11-04T00:00:00Z (T0) | O | O | O | O | O | O |
|  |  | Signed-in user employee@acme.test is an Employee of org-acme | O |  | O |  |  |  |
|  |  | Signed-in user admin@acme.test is an Organization Administrator of org-acme (MFA verified) |  | O |  |  |  |  |
|  |  | Signed-in user platform@adaptlearn.test is a Platform Administrator with no organization |  |  |  |  | O |  |
|  |  | No user is signed in (authentication is required) |  |  |  | O |  |  |
|  |  | Signed-in session has no user account attached |  |  |  |  |  | O |
|  |  | Signed-in user is allowed to enter their organization workspace | O | O |  |  |  |  |
|  |  | Signed-in user is not allowed to enter their organization workspace |  |  | O |  | O |  |
| **Confirm** | **Return** | `void` | O | O |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` (propagated) |  |  | O |  | O |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` (propagated) |  |  |  | O |  |  |
|  |  | `NullPointerException` |  |  |  |  |  | O |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  |  | O |  | O |  |
|  |  | "Complete the required authentication before continuing." |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |

#### UT-WF01-F22-05 – Enforce workspace access rules for an account

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-05 |
| Function Name | Enforce workspace access rules for an account |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `void require(Actor actor, UUID organizationId, Action action, Instant now)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that workspace access is refused when the organization is suspended, unpaid, not ready, unknown or not the member's own, and that only a Platform Administrator may suspend workspaces. |
| Created By | |
| Executed By | |
| Lines of Code | 15 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 3 | 6 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-11-04T00:00:00Z (T0) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Development sample workspace is disabled | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | Development sample workspace is enabled |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | employee@acme.test is an active Employee of org-acme, not a Platform Administrator | O | O |  |  | O | O | O | O |  |  |  | O |  |
|  |  | admin@acme.test is an active Organization Administrator of org-acme, not a Platform Administrator |  |  | O | O |  |  |  |  |  | O |  |  |  |
|  |  | platform@adaptlearn.test is an active Platform Administrator with no organization membership |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Development employee account is an active Employee of the development organization |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Organization org-acme is active, ready and paid | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Organization org-mekong is active, ready and paid |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | Organization org-acme is suspended, ready and paid |  | O | O | O |  |  |  |  |  |  |  |  |  |
|  |  | Organization org-acme is active and ready but unpaid |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Development organization is active and ready but unpaid |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Organization org-acme is active and ready; payment status is unknown |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Organization org-acme is active and paid; setup state is unknown |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Organization org-unknown does not exist |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **actor** | null |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **accountId** | `"acc-employee"` (employee@acme.test) | O | O |  |  | O | O | O | O |  |  |  | O |  |
|  |  | `"acc-admin"` (admin@acme.test) |  |  | O | O |  |  |  |  |  | O |  |  |  |
|  |  | `"acc-platform"` (platform@adaptlearn.test) |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `"01f1fb56-c545-3454-8c3e-68401f6ba3ef"` (development employee account) |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **mfaVerified** | true |  |  | O | O |  |  |  |  | O | O |  |  |  |
|  |  | false | O | O |  |  | O | O | O | O |  |  |  | O | O |
|  | **mfaRequired** | true |  |  | O | O |  |  |  |  | O | O |  |  |  |
|  |  | false | O | O |  |  | O | O | O | O |  |  |  | O | O |
|  | **organizationId** | `"org-acme"` | O | O | O | O | O | O | O |  |  | O | O |  |  |
|  |  | `"org-unknown"` (no such organization) |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `"org-mekong"` (another organization) |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `"00000000-0000-0000-0000-000000000001"` (development organization) |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **action** | `WORKSPACE` | O | O | O |  | O | O | O | O |  |  | O | O | O |
|  |  | `BILLING_READ` |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `SUSPENSION` |  |  |  |  |  |  |  |  | O | O |  |  |  |
|  | **now** | `T0` | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O |  |  | O |  |  |  |  | O |  |  |  | O |
|  | **Exception** | None | O |  |  | O |  |  |  |  | O |  |  |  | O |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  | O | O |  | O | O | O | O |  | O | O | O |  |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  | O | O |  | O | O | O | O |  | O | O | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | N | B | B | B | A | N | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F22-06 – Decide workspace permission

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F22-06 |
| Function Name | Decide workspace permission |
| Class Name | `SubscriptionAccessPolicy` |
| Method Signature | `static boolean permits(Actor actor, Action action, UUID organizationId, boolean workspaceReady, boolean suspended, boolean paid)` |
| Test Class | `SubscriptionAccessPolicyTest` |
| Test Requirement | Verify that each role is granted or refused each workspace action correctly, including while the workspace is suspended. |
| Created By | |
| Executed By | |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 3 | 6 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **actor** | null |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **organizationId (Actor)** | `"org-acme"` | O | O | O | O | O | O | O |  | O | O | O |  | O |
|  |  | null |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **accountActive** | true | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **membershipActive** | true | O | O | O | O | O | O | O |  | O | O | O |  | O |
|  |  | false |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **roles** | `{EMPLOYEE}` | O | O | O |  |  |  |  |  |  |  |  |  | O |
|  |  | `{ORGANIZATION_ADMINISTRATOR}` |  |  |  | O | O | O | O |  |  | O |  |  |  |
|  |  | `{PLATFORM_ADMINISTRATOR}` |  |  |  |  |  |  |  | O | O |  |  |  |  |
|  |  | `{EMPLOYEE, ORGANIZATION_ADMINISTRATOR}` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **mfaVerified** | true |  |  |  | O | O |  |  | O | O | O | O |  |  |
|  |  | false | O | O | O |  |  | O | O |  |  |  |  |  | O |
|  | **mfaRequired** | true |  |  |  | O | O | O |  | O | O | O | O |  |  |
|  |  | false | O | O | O |  |  |  | O |  |  |  |  |  | O |
|  | **action** | `WORKSPACE` | O | O | O |  |  |  |  |  | O |  | O | O |  |
|  |  | `BILLING_READ` |  |  |  | O |  | O | O |  |  |  |  |  |  |
|  |  | `RENEW` |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `SUSPENSION` |  |  |  |  |  |  |  | O |  | O |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | `"org-acme"` | O | O | O | O | O | O | O |  | O | O | O | O | O |
|  |  | null |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **workspaceReady** | true | O | O | O | O | O | O | O |  | O | O | O | O | O |
|  |  | false |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **suspended** | false | O |  | O |  |  | O | O | O | O | O | O | O | O |
|  |  | true |  | O |  | O | O |  |  |  |  |  |  |  |  |
|  | **paid** | true | O | O |  | O | O | O | O |  | O | O | O | O | O |
|  |  | false |  |  | O |  |  |  |  | O |  |  |  |  |  |
| **Confirm** | **Return** | true | O |  |  | O |  |  | O | O |  |  |  |  |  |
|  |  | false |  | O | O |  | O | O |  |  | O | O | O | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | `NullPointerException` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "action" |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | B | N | A | A | B | N | B | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

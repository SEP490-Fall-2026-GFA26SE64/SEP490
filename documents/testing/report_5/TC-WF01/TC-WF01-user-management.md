# User Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | User Management |
| Test requirement | Verify that the System Administrator can create, edit and deactivate an organization member's account |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F16` – `TC-WF01-F18` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F16-01` – `UT-WF01-F16-07` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F16 | Verify that the System Administrator can create a member account by sending an activation link. | 1. Sign in at `/login` with the System Administrator **Email** and **Password**, click **Sign in**, then fill **Authenticator code** and click **Verify**.<br>2. In the sidebar, click **User Accounts** (`/admin/users`).<br>3. Click **Create User**.<br>4. Fill **Full name**: `Nguyen Van An`.<br>5. Fill **Email**: `employee01@lotus-digital.example.com`.<br>6. In **Organization role**, select **Employee**.<br>7. In **Select Department**, choose `ENG - Engineering` and click **Add Department**.<br>8. In **Job Position for** the selected department, choose `Software Developers` and click **Assign Job Position**.<br>9. Click **Send activation link**. | - The toast **Invitation sent** is displayed.<br>- `employee01@lotus-digital.example.com` is listed with status **Awaiting activation**.<br>- The mailbox `employee01@lotus-digital.example.com` receives an activation email. | - Application and mail server are running.<br>- The System Administrator account has an authenticator enrolled.<br>- The workspace subscription is active and at least one seat is free.<br>- The workspace has the active department `ENG - Engineering` with job position `Software Developers`.<br>- No account or pending invitation exists for `employee01@lotus-digital.example.com`. |
| TC-WF01-F17 | Verify that the System Administrator can edit a member account. | 1. Sign in at `/login` with the System Administrator **Email** and **Password**, click **Sign in**, then fill **Authenticator code** and click **Verify**.<br>2. In the sidebar, click **User Accounts** (`/admin/users`).<br>3. Click **Edit** on the row of `employee01@lotus-digital.example.com`.<br>4. In **Edit User**, change **Full name** to `Nguyen Van Binh`.<br>5. In **Organization role**, select **Expert**.<br>6. Click **Save changes**. | - The toast **User saved** is displayed.<br>- The row shows `Nguyen Van Binh` with role **Expert**; department and job position are unchanged.<br>- **Email** is read-only in **Edit User**. | - Application is running.<br>- The System Administrator account has an authenticator enrolled.<br>- The workspace subscription is active.<br>- An active member `employee01@lotus-digital.example.com` exists with Full name `Nguyen Van An`, role Employee, Department `ENG - Engineering` and Job position `Software Developers`. |
| TC-WF01-F18 | Verify that the System Administrator can deactivate a member account and the member can no longer sign in. | 1. Sign in at `/login` with the System Administrator **Email** and **Password**, click **Sign in**, then fill **Authenticator code** and click **Verify**.<br>2. In the sidebar, click **User Accounts** (`/admin/users`).<br>3. Click **Deactivate** on the row of `employee01@lotus-digital.example.com`.<br>4. In **Confirm membership change**, click **Confirm**.<br>5. Open the user menu and click **Log Out**.<br>6. On `/login`, fill **Email**: `employee01@lotus-digital.example.com` and **Password**: `Str0ngPassphrase!`.<br>7. Click **Sign in**. | - The toast **Membership updated** is displayed.<br>- The member status changes to **Inactive** and **Seat Usage** decreases by one.<br>- Sign-in is refused with "No active, ready workspace membership is available. Resume onboarding or contact your administrator." | - Application is running.<br>- The System Administrator account has an authenticator enrolled.<br>- The workspace is not suspended.<br>- An active Employee member `employee01@lotus-digital.example.com` exists with password `Str0ngPassphrase!`. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F16 – Create member | `UT-WF01-F16-01`, `UT-WF01-F16-02` |
| TC-WF01-F17 – Edit member | `UT-WF01-F16-03`, `UT-WF01-F16-04`, `UT-WF01-F16-02` |
| TC-WF01-F18 – Deactivate member | `UT-WF01-F16-05`, `UT-WF01-F16-06`, `UT-WF01-F16-07` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F16-01](#ut-wf01-f16-01--create-member-invitation) | Create member invitation | Verify that the System Administrator can invite a new member with exactly one role, and that invalid details, existing accounts, recent invitations and too many sends are refused. | The System Administrator is signed in to an active, paid workspace. | `JpaMemberActivationAdapter` | `invite()` | 13 | 2 | 7 | 4 |
| [UT-WF01-F16-02](#ut-wf01-f16-02--validate-department-and-job-position-assignment) | Validate department and job position assignment | Verify that an employee must have both a department and a job position, and that only departments and job positions belonging to the organization are accepted. | The organization has departments and job positions set up. | `JpaMemberReferenceValidator` | `validate()` | 13 | 5 | 5 | 3 |
| [UT-WF01-F16-03](#ut-wf01-f16-03--validate-edited-member-details) | Validate edited member details | Verify that edited member details are accepted only with a full name of up to 120 characters, exactly one organization role and a valid version number. | None | `MemberProfileUpdate` | `MemberProfileUpdate()` | 12 | 1 | 6 | 5 |
| [UT-WF01-F16-04](#ut-wf01-f16-04--update-member-profile) | Update member profile | Verify that the System Administrator can update a member's name, role, department and job position, and that outdated edits, missing seats and removal of the last administrator are refused. | The System Administrator is signed in to an active, paid workspace and the member belongs to the organization. | `JpaSubscriptionWorkspaceStore` | `updateMember()` | 10 | 3 | 5 | 2 |
| [UT-WF01-F16-05](#ut-wf01-f16-05--change-member-activation-and-role) | Change member activation and role | Verify that the System Administrator can deactivate or reactivate a member, while at least one active administrator is kept and the seat limit is respected. | The System Administrator is signed in and the member belongs to the organization. | `JpaSubscriptionWorkspaceStore` | `changeMember()` | 11 | 2 | 6 | 3 |
| [UT-WF01-F16-06](#ut-wf01-f16-06--check-administrator-access-to-member-management) | Check administrator access to member management | Verify that only an active, MFA-verified administrator of the same organization can manage members, and that members cannot be deactivated while the workspace is suspended. | None | `SubscriptionAccessPolicy` | `permits()` | 13 | 2 | 8 | 3 |
| [UT-WF01-F16-07](#ut-wf01-f16-07--sign-in-to-workspace) | Sign in to workspace | Verify that a deactivated member can no longer sign in to the workspace, while an active member with correct credentials can. | The member account exists in the workspace. | `WorkspaceAuthenticationService` | `signIn()` | 11 | 2 | 6 | 3 |
| **Total** | | | | | | **83** | 17 | 43 | 23 |

### 2.3 Unit Test Specifications

#### UT-WF01-F16-01 – Create member invitation

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-01 |
| Function Name | Create member invitation |
| Class Name | `JpaMemberActivationAdapter` |
| Method Signature | `Invitation invite(UUID organization, Input input)` |
| Test Class | `JpaMemberActivationAdapterTest` |
| Test Requirement | Verify that the System Administrator can invite a new member with exactly one role, and that invalid details, existing accounts, recent invitations and too many sends are refused. |
| Created By | |
| Executed By | |
| Lines of Code | 52 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 7 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-01T03:00:00Z | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Signed-in user is System Administrator admin@lotus-digital.example.com of org-lotus | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Mail service and secret keys are configured; administrator may view org-lotus billing | O | O |  |  |  |  |  | O | O | O | O | O | O |
|  |  | org-lotus subscription is paid and its workspace is ready | O | O |  |  |  |  |  | O | O | O | O | O |  |
|  |  | org-lotus subscription is not paid |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Department dept-eng and job position job-15-1252.00 belong to org-lotus and are active | O | O |  |  |  |  |  | O | O | O | O | O |  |
|  |  | No account registered for employee01@lotus-digital.example.com | O | O |  |  |  |  |  |  | O | O | O | O |  |
|  |  | Email employee01@lotus-digital.example.com already registered |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | No pending activation for employee01@lotus-digital.example.com | O | O |  |  |  |  |  |  |  |  |  | O |  |
|  |  | Pending activation in org-lotus, last sent 59 seconds ago |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Pending activation (generation 2) in org-lotus, last sent 60 seconds ago |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Pending activation in another organization org-other, last sent 1 hour ago |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | No activation emails sent to this address in the current hour | O | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | 1 activation email sent to this address in the hour window started 60 seconds ago |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | 5 activation emails already sent to this address in the hour window started 30 minutes ago |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **organization** | `"org-lotus"` | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **fullName** | "Nguyen Van An" | O | O |  |  | O | O | O | O | O | O | O | O | O |
|  |  | "   " (blank) |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "a" × 121 |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **email** | " Employee01@Lotus-Digital.example.com " | O | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | "employee01@lotus-digital" (no domain suffix) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **roles** | {"EMPLOYEE"} | O |  | O | O | O |  |  | O | O | O | O | O | O |
|  |  | {"LD_MANAGER"} |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | {"EMPLOYEE", "LD_MANAGER"} |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | {"PLATFORM_ADMINISTRATOR"} |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **departmentId** | `"dept-eng"` | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **jobPositionReferenceId** | `"job-15-1252.00"` | O |  | O | O | O | O | O | O | O | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  | **departmentName** | null | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **jobPositionName** | null | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Invitation(newId, employee01@lotus-digital.example.com, 2026-12-01T03:10:00Z, PENDING)` | O | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Invitation(existingId, employee01@lotus-digital.example.com, 2026-12-01T03:10:00Z, PENDING)` |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT` |  |  | O | O | O | O | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CONFLICT` |  |  |  |  |  |  |  | O | O |  | O |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 3600` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Supply a name, valid email and exactly one organization role." |  |  | O | O | O | O | O |  |  |  |  |  |  |
|  |  | "An account already exists for this email." |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "An activation is pending. Wait before resending." |  |  |  |  |  |  |  |  | O |  | O |  |  |
|  |  | "Wait before sending another activation." |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | A | A | A | A | B | B | A | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-02 – Validate department and job position assignment

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-02 |
| Function Name | Validate department and job position assignment |
| Class Name | `JpaMemberReferenceValidator` |
| Method Signature | `ValidatedReferences validate(UUID organization, Set<String> roles, UUID department, UUID jobPosition, String departmentName, String jobPositionName, boolean preserveHistoricalReferences)` |
| Test Class | `JpaMemberReferenceValidatorTest` |
| Test Requirement | Verify that an employee must have both a department and a job position, and that only departments and job positions belonging to the organization are accepted. |
| Created By | |
| Executed By | |
| Lines of Code | 48 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 5 | 5 | 3 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Department dept-eng belongs to org-lotus | O | O |  |  |  |  |  |  | O |  | O | O | O |
|  |  | Department dept-eng belongs to another organization org-other |  |  |  |  |  | O | O | O |  |  |  |  |  |
|  |  | Department dept-eng has no owning organization recorded yet |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Department dept-eng is active and can be assigned in org-lotus | O | O |  |  |  |  |  |  |  |  | O | O | O |
|  |  | Department dept-eng is not active for new assignments in org-lotus |  |  |  |  |  |  |  |  | O | O |  |  |  |
|  |  | Department reference can be saved |  |  |  |  |  |  | O |  |  | O |  |  |  |
|  |  | Saving the department reference fails (database error) |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Job position job-15-1252.00 belongs to org-lotus | O |  |  |  |  |  | O |  |  | O |  |  | O |
|  |  | Job position job-15-1252.00 belongs to another organization org-other |  |  |  |  |  |  |  |  |  |  | O | O |  |
|  |  | Job position reference can be saved |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **organization** | `"org-lotus"` | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **roles** | {"EMPLOYEE"} | O |  |  | O | O | O | O | O | O | O | O | O | O |
|  |  | {"LD_MANAGER"} |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | {"ORGANIZATION_ADMINISTRATOR"} |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **department** | `"dept-eng"` | O | O |  | O |  | O | O | O | O | O | O | O | O |
|  |  | null |  |  | O |  | O |  |  |  |  |  |  |  |  |
|  | **jobPosition** | `"job-15-1252.00"` | O |  |  |  | O | O | O | O | O | O | O | O | O |
|  |  | null |  | O | O | O |  |  |  |  |  |  |  |  |  |
|  | **departmentName** | null | O | O | O | O | O | O |  |  | O | O | O | O | O |
|  |  | "ENG - Engineering" |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "Department 1" (placeholder name) |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **jobPositionName** | null | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  |  | "Software Developers" |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **preserveHistoricalReferences** | false | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | true |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | `ValidatedReferences(dept-eng, job-15-1252.00)` | O |  |  |  |  |  |  |  |  | O |  |  | O |
|  |  | `ValidatedReferences(dept-eng, null)` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `ValidatedReferences(null, null)` |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `ValidatedReferences(UUID("org-lotus:department:dept-eng"), job-15-1252.00)` |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `ValidatedReferences(dept-eng, UUID("org-lotus:job_pos:job-15-1252.00"))` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O |  |  |  | O |  |  | O |  | O | O |
|  |  | `SubscriptionFailure` – `REFERENCE_DATA_REQUIRED` |  |  |  | O | O | O |  | O | O |  | O |  |  |
|  | **Log Message** | "Employee department and jobPosition are required." |  |  |  | O | O |  |  |  |  |  |  |  |  |
|  |  | "Select a valid organization department." |  |  |  |  |  | O |  | O | O |  |  |  |  |
|  |  | "Select an jobPosition in the selected department." |  |  |  |  |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | B | B | A | N | A | B | N |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-03 – Validate edited member details

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-03 |
| Function Name | Validate edited member details |
| Class Name | `MemberProfileUpdate` |
| Method Signature | `MemberProfileUpdate(String fullName, Set<String> roles, UUID departmentId, UUID jobPositionReferenceId, long revision, String departmentName, String jobPositionName, String targetRoleId, String targetRoleCode, String targetRoleName, String targetRoleLevel)` |
| Test Class | `MemberProfileUpdateTest` |
| Test Requirement | Verify that edited member details are accepted only with a full name of up to 120 characters, exactly one organization role and a valid version number. |
| Created By | |
| Executed By | |
| Lines of Code | 14 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 1 | 6 | 5 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **fullName** | "  Nguyen Van An  " | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | "Administrator" |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "a" × 120 |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "a" × 121 |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | " " + "a" × 120 + " " (120 characters after trimming) |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "   " (blank) |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "Nguyen Van An" |  |  |  |  |  |  |  | O | O | O | O | O |
|  | **roles** | {"EMPLOYEE"} | O |  | O | O | O | O | O |  |  |  | O |  |
|  |  | {"ORGANIZATION_ADMINISTRATOR"} |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | {"EMPLOYEE", "DOMAIN_EXPERT"} |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | {"PLATFORM_ADMINISTRATOR"} |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | {null} |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **departmentId** | `"dept-eng"` | O |  | O | O | O | O | O | O | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **jobPositionReferenceId** | `"job-15-1252.00"` | O |  | O | O | O | O | O | O | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **revision** | 3 | O |  | O | O | O | O | O | O | O | O |  | O |
|  |  | 0 |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | -1 |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **departmentName** | null | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **jobPositionName** | null | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleId** | null | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleCode** | null | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleName** | null | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleLevel** | null | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `MemberProfileUpdate(Nguyen Van An, {EMPLOYEE}, dept-eng, job-15-1252.00, 3)` | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `MemberProfileUpdate(Administrator, {ORGANIZATION_ADMINISTRATOR}, null, null, 0)` |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `MemberProfileUpdate("a" × 120, {EMPLOYEE}, dept-eng, job-15-1252.00, 3)` |  |  | O |  | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `fullName` |  |  |  | O |  | O | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `roles` |  |  |  |  |  |  |  | O | O | O |  | O |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `revision` |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "Enter a full name of at most 120 characters." |  |  |  | O |  | O | O |  |  |  |  |  |
|  |  | "Select exactly one organization role." |  |  |  |  |  |  |  | O | O | O |  | O |
|  |  | "A valid membership revision is required." |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | B | A | A | A | A | A | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-04 – Update member profile

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-04 |
| Function Name | Update member profile |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `Member updateMember(Actor actor, UUID organizationId, UUID memberId, MemberProfileUpdate update, Instant now)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that the System Administrator can update a member's name, role, department and job position, and that outdated edits, missing seats and removal of the last administrator are refused. |
| Created By | |
| Executed By | |
| Lines of Code | 27 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 3 | 5 | 2 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-01T03:00:00Z | O | O | O | O | O | O | O | O | O | O |
|  |  | Organization org-lotus exists | O | O | O | O | O | O | O | O | O | O |
|  |  | Member member-an has account employee01@lotus-digital.example.com, membership version 3 | O | O | O | O |  | O | O | O | O | O |
|  |  | member-an is an active Employee of org-lotus in dept-eng / job-15-1252.00 | O | O | O | O |  | O | O |  |  | O |
|  |  | member-an is an active System Administrator of org-lotus in dept-eng / job-15-1252.00 |  |  |  |  |  |  |  | O | O |  |
|  |  | member-an is not a member of org-lotus |  |  |  |  | O |  |  |  |  |  |
|  |  | admin@lotus-digital.example.com is an active, MFA-verified System Administrator of org-lotus | O | O | O | O | O | O | O | O | O | O |
|  |  | org-lotus workspace is ready, active and paid | O | O | O | O | O |  | O | O | O | O |
|  |  | org-lotus workspace is ready and active but the subscription has expired |  |  |  |  |  | O |  |  |  |  |
|  |  | Requested department and job position belong to org-lotus and are active | O | O | O |  |  |  | O | O | O |  |
|  |  | org-lotus has 1 active System Administrator |  |  |  |  |  |  |  | O |  |  |
|  |  | org-lotus has 2 active System Administrators |  |  |  |  |  |  |  |  | O |  |
|  |  | Account employee01@lotus-digital.example.com is active | O | O | O |  |  |  | O |  | O |  |
|  |  | All 10 seats of org-lotus are used |  |  |  |  |  |  |  |  | O |  |
|  |  | employee01@lotus-digital.example.com has a verified workspace profile | O | O | O |  |  |  |  |  |  |  |
|  |  | employee01@lotus-digital.example.com has no verified workspace profile |  |  |  |  |  |  | O |  |  |  |
|  | **accountId** | `"acc-admin"` (account of admin@lotus-digital.example.com) | O | O | O | O | O | O | O | O | O | O |
|  | **mfaVerified** | true | O | O | O | O | O | O | O | O | O | O |
|  | **mfaRequired** | true | O | O | O | O | O | O | O | O | O | O |
|  | **organizationId** | `"org-lotus"` | O | O | O | O | O | O | O | O | O | O |
|  | **memberId** | `"member-an"` | O | O | O | O | O | O | O | O | O | O |
|  | **fullName** | "Nguyen Van Binh" | O | O | O | O | O | O | O | O | O | O |
|  | **roles** | {"EMPLOYEE"} | O | O |  | O | O | O | O | O | O | O |
|  |  | {"DOMAIN_EXPERT"} |  |  | O |  |  |  |  |  |  |  |
|  | **departmentId** | `"dept-eng"` | O |  | O | O | O | O | O | O | O | O |
|  |  | `"dept-qa"` (another active department of `"org-lotus"`) |  | O |  |  |  |  |  |  |  |  |
|  | **jobPositionReferenceId** | `"job-15-1252.00"` | O |  | O | O | O | O | O | O | O |  |
|  |  | `"job-15-1253.00"` (active job position of `"dept-qa"`) |  | O |  |  |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  | O |
|  | **revision** | 3 | O | O | O |  | O | O | O | O | O | O |
|  |  | 2 (stale) |  |  |  | O |  |  |  |  |  |  |
|  | **departmentName** | null | O | O | O | O | O | O | O | O | O | O |
|  | **jobPositionName** | null | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleId** | null | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleCode** | null | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleName** | null | O | O | O | O | O | O | O | O | O | O |
|  | **targetRoleLevel** | null | O | O | O | O | O | O | O | O | O | O |
|  | **now** | `2026-12-01T03:00:00Z` | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | Refreshed member `"member-an"` read from the membership list | O | O | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CONFLICT` |  |  |  | O |  |  | O | O |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `CAPACITY_EXCEEDED` |  |  |  |  |  |  |  |  | O |  |
|  |  | `SubscriptionFailure` – `REFERENCE_DATA_REQUIRED` |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Membership changed. Refresh and retry." |  |  |  | O |  |  |  |  |  |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  | O | O |  |  |  |  |
|  |  | "The account does not have a verified workspace profile." |  |  |  |  |  |  | O |  |  |  |
|  |  | "The last active System Administrator cannot be removed." |  |  |  |  |  |  |  | O |  |  |
|  |  | "No seat is available." |  |  |  |  |  |  |  |  | O |  |
|  |  | "Employee department and jobPosition are required." |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | A | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-05 – Change member activation and role

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-05 |
| Function Name | Change member activation and role |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `void changeMember(Actor actor, UUID organizationId, UUID memberId, boolean active, Set<String> roles, long revision, Instant now)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that the System Administrator can deactivate or reactivate a member, while at least one active administrator is kept and the seat limit is respected. |
| Created By | |
| Executed By | |
| Lines of Code | 36 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 2 | 6 | 3 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-01T03:00:00Z | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Organization org-lotus exists | O | O | O | O | O | O | O |  |  | O | O |
|  |  | Member member-an has account employee01@lotus-digital.example.com, membership version 3 | O | O | O | O | O | O | O |  |  |  | O |
|  |  | member-an is an active Employee of org-lotus in dept-eng / job-15-1252.00 | O |  |  | O |  |  | O |  |  |  |  |
|  |  | member-an is an inactive Employee of org-lotus in dept-eng / job-15-1252.00 |  | O | O |  |  |  |  |  |  |  |  |
|  |  | member-an is an active System Administrator of org-lotus |  |  |  |  | O | O |  |  |  |  |  |
|  |  | member-an is an active Employee of org-lotus with no department assigned |  |  |  |  |  |  |  |  |  |  | O |
|  |  | member-an is not a member of org-lotus |  |  |  |  |  |  |  |  |  | O |  |
|  |  | admin@lotus-digital.example.com is an active, MFA-verified System Administrator of org-lotus | O | O | O | O | O | O | O |  |  | O | O |
|  |  | org-lotus workspace is ready, active and paid | O | O | O | O | O | O |  |  |  | O | O |
|  |  | org-lotus workspace is ready but suspended |  |  |  |  |  |  | O |  |  |  |  |
|  |  | org-lotus has 1 active System Administrator |  |  |  |  | O |  |  |  |  |  |  |
|  |  | org-lotus has 2 active System Administrators |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Account employee01@lotus-digital.example.com is active | O | O | O |  |  | O |  |  |  |  |  |
|  |  | 9 of 10 seats of org-lotus are used |  | O |  |  |  |  |  |  |  |  |  |
|  |  | All 10 seats of org-lotus are used |  |  | O |  |  |  |  |  |  |  |  |
|  | **accountId** | `"acc-admin"` (account of admin@lotus-digital.example.com) | O | O | O | O | O | O | O | O | O | O | O |
|  | **mfaVerified** | true | O | O | O | O | O | O | O | O | O | O | O |
|  | **mfaRequired** | true | O | O | O | O | O | O | O | O | O | O | O |
|  | **organizationId** | `"org-lotus"` | O | O | O | O | O | O | O | O | O | O | O |
|  | **memberId** | `"member-an"` | O | O | O | O | O | O | O | O | O | O | O |
|  | **active** | false (deactivate) | O |  |  | O | O | O | O | O | O | O | O |
|  |  | true (reactivate) |  | O | O |  |  |  |  |  |  |  |  |
|  | **roles** | {"EMPLOYEE"} | O | O | O | O |  |  | O |  |  | O | O |
|  |  | {"ORGANIZATION_ADMINISTRATOR"} |  |  |  |  | O | O |  |  |  |  |  |
|  |  | {} (empty) |  |  |  |  |  |  |  | O |  |  |  |
|  |  | {"EMPLOYEE", "LD_MANAGER"} |  |  |  |  |  |  |  |  | O |  |  |
|  | **revision** | 3 | O | O | O |  | O | O | O | O | O | O | O |
|  |  | 2 (stale) |  |  |  | O |  |  |  |  |  |  |  |
|  | **now** | `2026-12-01T03:00:00Z` | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O | O |  |  |  | O |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CAPACITY_EXCEEDED` |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CONFLICT` |  |  |  | O | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  |  | O |  |  | O |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `roles` |  |  |  |  |  |  |  | O | O |  |  |
|  |  | `SubscriptionFailure` – `REFERENCE_DATA_REQUIRED` |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "No seat is available." |  |  | O |  |  |  |  |  |  |  |  |
|  |  | "Membership changed. Refresh and retry." |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "The last active System Administrator cannot be removed." |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  |  |  | O |  |  | O |  |
|  |  | "Select exactly one organization role." |  |  |  |  |  |  |  | O | O |  |  |
|  |  | "Employee department and jobPosition are required." |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | B | B | A | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-06 – Check administrator access to member management

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-06 |
| Function Name | Check administrator access to member management |
| Class Name | `SubscriptionAccessPolicy` |
| Method Signature | `static boolean permits(Actor actor, Action action, UUID organizationId, boolean workspaceReady, boolean suspended, boolean paid)` |
| Test Class | `SubscriptionAccessPolicyTest` |
| Test Requirement | Verify that only an active, MFA-verified administrator of the same organization can manage members, and that members cannot be deactivated while the workspace is suspended. |
| Created By | |
| Executed By | |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 8 | 3 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **actor** | null |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **organizationId (actor)** | `"org-lotus"` | O | O | O | O | O | O | O | O | O | O |  | O | O |
|  | **accountActive** | true | O | O | O | O | O | O | O | O |  | O |  | O | O |
|  |  | false |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **membershipActive** | true | O | O | O | O | O | O | O | O | O | O |  | O | O |
|  | **roles** | {"ORGANIZATION_ADMINISTRATOR"} | O | O | O | O |  | O | O | O | O |  |  | O | O |
|  |  | {"EMPLOYEE"} |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | {"ORGANIZATION_ADMINISTRATOR", "EMPLOYEE"} |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **mfaVerified** | true | O | O | O | O |  |  |  | O | O |  |  | O | O |
|  |  | false |  |  |  |  | O | O | O |  |  | O |  |  |  |
|  | **mfaRequired** | true | O | O | O | O | O | O |  | O | O | O |  | O | O |
|  |  | false |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **action** | `SEAT_REDUCTION` | O |  |  | O | O |  |  |  | O | O | O |  |  |
|  |  | `WORKSPACE` |  | O | O |  |  |  |  |  |  |  |  | O |  |
|  |  | `BILLING_READ` |  |  |  |  |  | O | O | O |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | `"org-lotus"` | O | O | O | O | O | O | O |  | O | O | O | O | O |
|  |  | `"org-other"` (another organization) |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **workspaceReady** | true | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  |  | false |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **suspended** | false | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | true |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **paid** | true | O | O |  | O | O | O | O | O | O | O | O | O | O |
|  |  | false |  |  | O |  |  |  |  |  |  |  |  |  |  |
| **Confirm** | **Return** | true | O | O |  |  |  |  | O |  |  |  |  |  |  |
|  |  | false |  |  | O | O | O | O |  | O | O | O | O | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | `NullPointerException` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "action" |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | A | A | B | A | A | B | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F16-07 – Sign in to workspace

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F16-07 |
| Function Name | Sign in to workspace |
| Class Name | `WorkspaceAuthenticationService` |
| Method Signature | `WorkspacePrincipal signIn(String email, String password, String address)` |
| Test Class | `WorkspaceAuthenticationServiceTest` |
| Test Requirement | Verify that a deactivated member can no longer sign in to the workspace, while an active member with correct credentials can. |
| Created By | |
| Executed By | |
| Lines of Code | 25 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 2 | 6 | 3 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-01T03:00:00Z | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Password secret service is available | O | O | O | O | O | O | O | O |  |  | O |
|  |  | No recent failed sign-in attempts for the account or IP 203.0.113.10 | O | O | O | O | O | O | O |  |  |  | O |
|  |  | Account has 4 failed sign-in attempts in the last 5 minutes; IP has none |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Account employee01@lotus-digital.example.com exists | O |  | O | O | O | O |  | O |  |  | O |
|  |  | Account admin@lotus-digital.example.com exists |  | O |  |  |  |  |  |  |  |  |  |
|  |  | No account exists for unknown@lotus-digital.example.com |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Employee account active, membership active, workspace ready, email verified | O |  |  |  |  | O |  | O |  |  |  |
|  |  | Administrator account active with authenticator enrolled, membership active, workspace ready, email verified |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Employee account is active but the membership is deactivated |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Employee account is active but the workspace is not ready |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Employee account is inactive |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Employee account is active but the email is not verified |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Entered password matches the stored password | O | O | O | O |  |  |  |  |  |  | O |
|  |  | Entered password does not match the stored password |  |  |  |  |  | O | O | O |  |  |  |
|  | **email** | " Employee01@Lotus-Digital.example.com " | O |  | O | O | O | O |  | O |  | O | O |
|  |  | "admin@lotus-digital.example.com" |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "unknown@lotus-digital.example.com" |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "a" × 242 + "@example.test" (255 characters) |  |  |  |  |  |  |  |  | O |  |  |
|  | **password** | "Str0ngPassphrase!" | O | O | O | O | O |  | O |  | O |  | O |
|  |  | "WrongPassphrase1" |  |  |  |  |  | O |  | O |  |  |  |
|  |  | "a" × 257 |  |  |  |  |  |  |  |  |  | O |  |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `WorkspacePrincipal(employee01 accountId, FULL, false, authVersion, 2026-12-01T03:00:00Z)` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `WorkspacePrincipal(admin accountId, PASSWORD, false, authVersion, 2026-12-01T03:00:00Z)` |  | O |  |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  | O | O |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  | O | O | O |  | O | O | O |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 900` |  |  |  |  |  |  |  | O |  |  |  |
|  | **Log Message** | "No active, ready workspace membership is available. Resume onboarding or contact your administrator." |  |  | O | O |  |  |  |  |  |  |  |
|  |  | "Email or password is incorrect, or the account is unavailable." |  |  |  |  | O | O | O |  | O | O | O |
|  |  | "Too many attempts. Wait before trying again." |  |  |  |  |  |  |  | O |  |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | A | A | A | B | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

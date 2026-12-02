# Monitor User Development – Test Cases

| Item | Value |
| --- | --- |
| Feature | Monitor user development |
| Test requirement | Verify that the L&D Manager can view employee development statistics, the employee list and each employee's development profile |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F19` – `TC-WF01-F21` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F19-01` – `UT-WF01-F19-05` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F19 | Verify that the L&D Manager can view the development statistics of employees. | 1. Open the workspace sign-in page (`/workspace/acme-learning/login`).<br>2. Fill **Email**: `ld.manager@acme.example.test`.<br>3. Fill **Password**: `Str0ngPassphrase!` and click **Sign in**.<br>4. Fill **Authenticator code** with the current six-digit code and confirm.<br>5. In the sidebar, click **Dashboard**.<br>6. Review the statistic cards and charts of the **Development dashboard**.<br>7. In the **Department** filter, select `Engineering`.<br>8. Click the **Needs attention** card. | - The cards **Employees**, **With target role**, **Avg. pathway progress**, **Assessment pass rate**, **Official levels achieved** and **Needs attention** and the charts **Development status**, **Department development summary**, **Assessment outcomes**, **Pathway timeline**, **Popular target roles** and **Readiness by job position** are displayed.<br>- After selecting `Engineering`, the toolbar shows "1 / 2 employees in scope" and the statistics count only `Ana Nguyen`.<br>- Clicking **Needs attention** opens the **Employees** page with the `Engineering` department and the **Needs attention** status filter applied. | - Application is running and workspace `acme-learning` is active.<br>- An active L&D Manager account `ld.manager@acme.example.test` with password `Str0ngPassphrase!` and an enrolled authenticator exists.<br>- The organization has exactly 2 Employee accounts: `Ana Nguyen` (department `Engineering`, job position `Backend Developer`, target role selected, approved pathway in progress, 1 finalized assessment) and `Ben Tran` (department `Sales`, no target role, no pathway, no assessment). |
| TC-WF01-F20 | Verify that the L&D Manager can view, search, filter and sort the employee list. | 1. Sign in at `/workspace/acme-learning/login` with **Email** `ld.manager@acme.example.test`, **Password** `Str0ngPassphrase!` and the current **Authenticator code**.<br>2. In the sidebar, click **Employees**.<br>3. In **Search name, email or target role…**, type `Ana`.<br>4. Clear the search box.<br>5. Click the status chip **No target role**.<br>6. Click the status chip **All**.<br>7. Click the column header **Pathway progress**. | - Each row shows **Employee · Department · Position**, **Target role**, **Status**, **Pathway progress**, **Outcomes** and **Last activity**; the first page lists 10 of the 12 employees and a second page is available.<br>- Searching `Ana` lists only `Ana Nguyen`; the **No target role** chip lists only `Ben Tran`.<br>- After sorting by **Pathway progress**, `Ana Nguyen` (highest progress) is the first row. | - Application is running and workspace `acme-learning` is active.<br>- An active L&D Manager account `ld.manager@acme.example.test` with password `Str0ngPassphrase!` and an enrolled authenticator exists.<br>- The organization has 12 Employee accounts; `Ana Nguyen` (`Engineering`) has the highest pathway progress (3 of 4 required steps fulfilled); `Ben Tran` (`Sales`) is the only employee with no target role and no pathway; no other employee name, email, department, job position or target role contains `Ana`. |
| TC-WF01-F21 | Verify that the L&D Manager can view the development profile of an employee. | 1. Sign in at `/workspace/acme-learning/login` with **Email** `ld.manager@acme.example.test`, **Password** `Str0ngPassphrase!` and the current **Authenticator code**.<br>2. In the sidebar, click **Employees**.<br>3. Click the row `Ana Nguyen`.<br>4. Open the tabs **Competency profile**, **Skill gaps**, **Learning pathway**, **Assessment outcomes** and **Achievements**.<br>5. Click **Back to employees** and click the row `Ben Tran`.<br>6. Open the tabs **Competency profile** and **Assessment outcomes**. | - `Ana Nguyen`'s profile shows **Department** `Engineering`, **Job position** `Backend Developer`, her **Target role** with level, **Start** / **Deadline**, the statistic cards, and her data in every tab.<br>- `Ben Tran`'s profile shows **Target role**: "Not selected" and **Competency profile** shows "The employee has not selected a target role yet, so there is nothing to compare against."<br>- `Ben Tran`'s **Assessment outcomes** tab shows "No assessments yet". | - Application is running and workspace `acme-learning` is active.<br>- An active L&D Manager account `ld.manager@acme.example.test` with password `Str0ngPassphrase!` and an enrolled authenticator exists.<br>- Employee `Ana Nguyen` (`Engineering`, `Backend Developer`) has a selected target role with level, an approved learning pathway, at least 1 finalized assessment and at least 1 official achievement.<br>- Employee `Ben Tran` (`Sales`) has no target role, no pathway and no assessment attempt. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F19 – Development dashboard | `UT-WF01-F19-01`, `UT-WF01-F19-02` |
| TC-WF01-F20 – Employee list | `UT-WF01-F19-01`, `UT-WF01-F19-03` |
| TC-WF01-F21 – Employee development profile | `UT-WF01-F19-01`, `UT-WF01-F19-04`, `UT-WF01-F19-05` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F19-01](#ut-wf01-f19-01--resolve-the-ld-manager-organization) | Resolve the L&D Manager organization | Verify that only a signed-in L&D Manager with access to the workspace can read development data, and only for their own organization. | The user is signed in to the organization workspace. | `RequirementPathwayConfiguration` | `developmentReportManagers()` | 10 | 1 | 7 | 2 |
| [UT-WF01-F19-02](#ut-wf01-f19-02--aggregate-development-statistics-per-employee) | Aggregate development statistics per employee | Verify that each employee's target role, pathway progress, assessment results, achieved levels, completed modules and last activity are combined correctly from the recorded learning data. | The L&D Manager is signed in and the organization has employees. | `EmployeeDevelopmentReportService` | `employees()` | 10 | 4 | 3 | 3 |
| [UT-WF01-F19-03](#ut-wf01-f19-03--list-organization-employees-in-name-order) | List organization employees in name order | Verify that the employee list contains only members with the Employee role and is ordered alphabetically by name. | The L&D Manager is signed in. | `EmployeeDevelopmentReportService` | `employees()` | 9 | 2 | 2 | 5 |
| [UT-WF01-F19-04](#ut-wf01-f19-04--load-employee-development-profile) | Load employee development profile | Verify that the L&D Manager can open the profile of an employee in their own organization, and that sections without data explain why instead of showing invented values. | The L&D Manager is signed in and the organization has employees. | `EmployeeDevelopmentReportService` | `employee()` | 13 | 3 | 7 | 3 |
| [UT-WF01-F19-05](#ut-wf01-f19-05--load-employee-assessment-and-achievement-history) | Load employee assessment and achievement history | Verify that the employee's assessment attempts are shown with their skill-group results and that official achievements are listed newest first. | The L&D Manager is signed in and the selected employee belongs to the organization. | `EmployeeDevelopmentReportService` | `employee()` | 9 | 4 | 1 | 4 |
| **Total** | | | | | | **51** | 14 | 20 | 17 |

### 2.3 Unit Test Specifications

#### UT-WF01-F19-01 – Resolve the L&D Manager organization

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F19-01 |
| Function Name | Resolve the L&D Manager organization |
| Class Name | `RequirementPathwayConfiguration` |
| Method Signature | `EmployeeDevelopmentReportService.Managers developmentReportManagers(SubscriptionIdentity identity, SubscriptionWorkspaceStore workspaces)` (tested through the returned `UUID requireOrganization()`) |
| Test Class | `RequirementPathwayConfigurationTest` |
| Test Requirement | Verify that only a signed-in L&D Manager with access to the workspace can read development data, and only for their own organization. |
| Created By | |
| Executed By | |
| Lines of Code | 15 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 1 | 7 | 2 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Manager has access to the organization workspace | O |  |  |  |  |  |  |  |  |  |
|  |  | Workspace access check fails: user is not signed in |  |  |  |  |  | O |  |  |  |  |
|  |  | Workspace access check fails: access is forbidden |  |  |  |  |  |  | O |  |  |  |
|  |  | Session cannot be read: user is not signed in |  |  |  |  |  |  |  | O |  |  |
|  |  | Session cannot be read: access is forbidden |  |  |  |  |  |  |  |  | O |  |
|  |  | Session store is unavailable |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | `org-acme` | O |  | O | O | O | O | O |  |  |  |
|  |  | null |  | O |  |  |  |  |  |  |  |  |
|  | **roles** | `{LD_MANAGER}` | O | O |  |  |  | O | O |  |  |  |
|  |  | `{EMPLOYEE}` |  |  | O |  |  |  |  |  |  |  |
|  |  | `{LD_MANAGER, EMPLOYEE}` |  |  |  | O |  |  |  |  |  |  |
|  |  | `{}` (empty set) |  |  |  |  | O |  |  |  |  |  |
| **Confirm** | **Return** | `org-acme` | O |  |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O |  |  |  |  |  |  |  |  |  |
|  |  | `InitialPathwayFailure` – status 403, code `FORBIDDEN` |  | O | O | O | O |  |  |  |  |  |
|  |  | `InitialPathwayFailure` – status 401, code `UNAUTHORIZED_WORKSPACE` |  |  |  |  |  | O |  | O |  |  |
|  |  | `InitialPathwayFailure` – status 403, code `UNAUTHORIZED_WORKSPACE` |  |  |  |  |  |  | O |  | O |  |
|  |  | `IllegalStateException` (propagated unchanged) |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "FORBIDDEN" |  | O | O | O | O |  |  |  |  |  |
|  |  | "UNAUTHORIZED_WORKSPACE" |  |  |  |  |  | O | O | O | O |  |
|  |  | "Session store unavailable" |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | B | B | A | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F19-02 – Aggregate development statistics per employee

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F19-02 |
| Function Name | Aggregate development statistics per employee |
| Class Name | `EmployeeDevelopmentReportService` |
| Method Signature | `Report employees()` |
| Test Class | `EmployeeDevelopmentReportServiceTest` |
| Test Requirement | Verify that each employee's target role, pathway progress, assessment results, achieved levels, completed modules and last activity are combined correctly from the recorded learning data. |
| Created By | |
| Executed By | |
| Lines of Code | 12 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 4 | 3 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | L&D Manager belongs to organization org-acme | O | O | O | O | O | O | O | O |  | O |
|  |  | Signed-in user is not allowed to view development reports (forbidden) |  |  |  |  |  |  |  |  | O |  |
|  |  | Ana Nguyen is an active Employee in Engineering / Backend Developer | O | O | O | O | O | O | O |  |  | O |
|  |  | Ana Nguyen is an Employee whose account is inactive |  |  |  |  |  |  |  | O |  |  |
|  |  | Ana Nguyen has pathway request-1: 3 of 4 required steps fulfilled, in progress since 2026-10-01 | O |  |  |  |  |  |  |  |  |  |
|  |  | Ana Nguyen has two pathways: request-2 (started 2026-11-10) is newer than request-1 |  |  |  | O |  |  |  |  |  |  |
|  |  | No employee has a learning pathway |  | O | O |  | O | O | O | O |  | O |
|  |  | Ana Nguyen has 3 assessment attempts (2 finalized, 1 in progress), 5 of 6 skill groups passed, last on 2026-11-02 | O |  | O |  |  |  |  |  |  |  |
|  |  | No assessment attempts recorded |  | O |  | O | O | O | O | O |  |  |
|  |  | Assessment data cannot be loaded (database timeout) |  |  |  |  |  |  |  |  |  | O |
|  |  | Ana Nguyen has 2 achieved levels, 1 needing review, last achieved 2026-11-05 |  |  | O |  |  |  |  |  |  |  |
|  |  | No achieved levels recorded | O | O |  | O | O | O | O | O |  |  |
|  |  | Ana Nguyen completed 3 modules, last on 2026-10-20 | O |  |  |  |  |  |  |  |  |  |
|  |  | No completed modules recorded |  | O | O | O | O | O | O | O |  |  |
|  |  | Ana Nguyen has not selected a target role | O | O | O | O |  |  |  | O |  |  |
|  |  | Ana Nguyen selected target role Backend Developer (levels L1 Foundation, L2 Intermediate) |  |  |  |  | O | O |  |  |  |  |
|  |  | Selected level is L2, selected on 2026-12-01 |  |  |  |  | O |  |  |  |  |  |
|  |  | Selected level is L9 (not a level of the role), selected on 2026-12-01 |  |  |  |  |  | O |  |  |  |  |
|  |  | Target role selection cannot be loaded (store error) |  |  |  |  |  |  | O |  |  |  |
| **Confirm** | **Return** | `Report({Ana Nguyen(Engineering, Backend Developer, active, request-1 3/4 steps, 5/6 groups, 3 modules, 2026-11-02)})` | O |  |  |  |  |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(pathway null, target null, assessments 0, evidence 0, last activity null)})` |  | O |  |  |  |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(2 achieved levels, 1 need review, last achieved 2026-11-05, last activity 2026-11-05)})` |  |  | O |  |  |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(pathway request-2, last activity 2026-11-10)})` |  |  |  | O |  |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(target Backend Developer L2 Intermediate, last activity 2026-12-01)})` |  |  |  |  | O |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(target Backend Developer L9, level name null)})` |  |  |  |  |  | O |  |  |  |  |
|  |  | `Report({Ana Nguyen(target null)})` |  |  |  |  |  |  | O |  |  |  |
|  |  | `Report({Ana Nguyen(active false)})` |  |  |  |  |  |  |  | O |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O |  |  |
|  |  | `InitialPathwayFailure` – status 403, code `FORBIDDEN` (propagated) |  |  |  |  |  |  |  |  | O |  |
|  |  | `QueryTimeoutException` (propagated unchanged) |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "FORBIDDEN" |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | B | N | B | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F19-03 – List organization employees in name order

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F19-03 |
| Function Name | List organization employees in name order |
| Class Name | `EmployeeDevelopmentReportService` |
| Method Signature | `Report employees()` |
| Test Class | `EmployeeDevelopmentReportServiceTest` |
| Test Requirement | Verify that the employee list contains only members with the Employee role and is ordered alphabetically by name. |
| Created By | |
| Executed By | |
| Lines of Code | 12 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 9 | 2 | 2 | 5 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | L&D Manager belongs to organization org-acme | O | O | O | O | O | O | O | O | O |
|  |  | No pathways, assessments, achieved levels or completed modules recorded | O | O | O | O | O | O | O | O | O |
|  |  | No employee has selected a target role | O | O | O | O | O | O | O | O | O |
|  |  | Members: Ben Tran (Employee), Chen Li (Domain Expert), Ana Nguyen (Employee, Engineering / Backend Developer) | O |  |  |  |  |  |  |  |  |
|  |  | Members: ben tran, Ana Nguyen, amy le (all Employees, mixed letter case) |  | O |  |  |  |  |  |  |  |
|  |  | Two Employees named Ana Nguyen: account emp-ana-b listed before emp-ana-a |  |  | O |  |  |  |  |  |  |
|  |  | Members: Ana Nguyen (Employee) and an Employee with no name |  |  |  | O |  |  |  |  |  |
|  |  | Members: Ana Nguyen (Employee) and Eve Ho with no roles recorded |  |  |  |  | O |  |  |  |  |
|  |  | Member Dan Pham is both an Employee and an L&D Manager |  |  |  |  |  | O |  |  |  |
|  |  | Organization has no members |  |  |  |  |  |  | O |  |  |
|  |  | Members: Chen Li (Domain Expert) and Olivia Ross (Organization Administrator), no Employees |  |  |  |  |  |  |  | O |  |
|  |  | Member Ana Nguyen (Employee) has no department and no job position |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | `Report({Ana Nguyen(Engineering, Backend Developer), Ben Tran})` | O |  |  |  |  |  |  |  |  |
|  |  | `Report({amy le, Ana Nguyen, ben tran})` |  | O |  |  |  |  |  |  |  |
|  |  | `Report({Ana Nguyen(emp-ana-a), Ana Nguyen(emp-ana-b)})` |  |  | O |  |  |  |  |  |  |
|  |  | `Report({Employee(fullName null), Ana Nguyen})` |  |  |  | O |  |  |  |  |  |
|  |  | `Report({Ana Nguyen})` |  |  |  |  | O |  |  |  |  |
|  |  | `Report({Dan Pham})` |  |  |  |  |  | O |  |  |  |
|  |  | `Report({})` |  |  |  |  |  |  | O | O |  |
|  |  | `Report({Ana Nguyen(department null, job position null)})` |  |  |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | A | B | B | A | N |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F19-04 – Load employee development profile

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F19-04 |
| Function Name | Load employee development profile |
| Class Name | `EmployeeDevelopmentReportService` |
| Method Signature | `Detail employee(UUID accountId)` |
| Test Class | `EmployeeDevelopmentReportServiceTest` |
| Test Requirement | Verify that the L&D Manager can open the profile of an employee in their own organization, and that sections without data explain why instead of showing invented values. |
| Created By | |
| Executed By | |
| Lines of Code | 17 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 3 | 7 | 3 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Members: Ana Nguyen (Employee) and Chen Li (Domain Expert) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | No assessment, achieved-level or module statistics recorded | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Ana Nguyen has no assessment attempts and no achievements | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | L&D Manager belongs to organization org-acme | O | O | O | O | O | O | O | O | O | O | O |  |  |
|  |  | Signed-in user is not allowed to view development reports (forbidden) |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Pathways exist for Ben Tran (request-9) and Ana Nguyen (request-1) | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | No employee has a learning pathway |  | O | O | O | O | O | O | O | O |  |  |  |  |
|  |  | Ana Nguyen selected target role Backend Developer at level L2 | O |  | O | O |  |  |  |  |  |  |  |  |  |
|  |  | Ana Nguyen has not selected a target role |  | O |  |  | O | O | O | O | O |  |  |  |  |
|  |  | Competency overview of Ana Nguyen is available | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Competency overview of Ana Nguyen is not available |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Competency overview cannot be built: target level is required |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Current pathway of Ana Nguyen is available | O | O | O | O |  |  |  |  |  |  |  |  |  |
|  |  | Ana Nguyen has not started a pathway |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Pathway cannot be loaded: pathway revision integrity failure |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Pathway cannot be loaded (unexpected error) |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Pathway access is forbidden |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Pathway access fails: user is not signed in |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **accountId** | `emp-ana` | O | O | O | O | O | O | O | O | O |  |  |  | O |
|  |  | `exp-chen` (member without the Employee role) |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `emp-unknown` (random account ID not in the organization) |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  | O |  |
| **Confirm** | **Return** | `Detail(Ana Nguyen(request-1, Backend Developer L2), competency overview, pathway view)` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Detail(Ana Nguyen, competency TARGET_NOT_SELECTED, pathway view)` |  | O | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `Detail(Ana Nguyen, competency LEVEL_REQUIRED, pathway view)` |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Detail(Ana Nguyen, competency TARGET_NOT_SELECTED, pathway PATHWAY_NOT_STARTED)` |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `Detail(Ana Nguyen, competency TARGET_NOT_SELECTED, pathway PATHWAY_REVISION_INTEGRITY_FAILURE)` |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `Detail(Ana Nguyen, competency TARGET_NOT_SELECTED, pathway DEPENDENCY_UNAVAILABLE)` |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O |  |  |  |  |  |  |
|  |  | `InitialPathwayFailure` – status 403, code `FORBIDDEN` (propagated) |  |  |  |  |  |  |  | O |  |  |  |  | O |
|  |  | `InitialPathwayFailure` – status 401, code `UNAUTHENTICATED` (propagated) |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `InitialPathwayFailure` – status 404, code `EMPLOYEE_NOT_FOUND` |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | `InitialPathwayFailure` – status 400, code `INVALID_REQUEST` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "FORBIDDEN" |  |  |  |  |  |  |  | O |  |  |  |  | O |
|  |  | "UNAUTHENTICATED" |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "EMPLOYEE_NOT_FOUND" |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | "INVALID_REQUEST" |  |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | N | A | A | A | B | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F19-05 – Load employee assessment and achievement history

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F19-05 |
| Function Name | Load employee assessment and achievement history |
| Class Name | `EmployeeDevelopmentReportService` |
| Method Signature | `Detail employee(UUID accountId)` |
| Test Class | `EmployeeDevelopmentReportServiceTest` |
| Test Requirement | Verify that the employee's assessment attempts are shown with their skill-group results and that official achievements are listed newest first. |
| Created By | |
| Executed By | |
| Lines of Code | 17 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 9 | 4 | 1 | 4 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | L&D Manager belongs to organization org-acme | O | O | O | O | O | O | O | O | O |
|  |  | Ana Nguyen is an Employee of the organization | O | O | O | O | O | O | O | O | O |
|  |  | Ana Nguyen has no target role and no started pathway | O | O | O | O | O | O | O | O | O |
|  |  | No pathway, assessment, achieved-level or module statistics recorded | O | O | O | O | O | O | O | O | O |
|  |  | Ana Nguyen has finalized skill assessment attempt-skill, then finalized baseline attempt-baseline | O |  |  |  |  |  |  |  |  |
|  |  | Ana Nguyen has one in-progress skill assessment attempt-open |  | O |  |  |  |  |  |  |  |
|  |  | Ana Nguyen has no assessment attempts |  |  | O |  |  |  | O | O |  |
|  |  | Ana Nguyen has in-progress attempt-open, then finalized attempt-skill |  |  |  | O |  |  |  |  |  |
|  |  | Finalized attempt-skill has step ID "not-a-uuid", blank module ID and module revision "x" |  |  |  |  | O |  |  |  |  |
|  |  | Finalized attempt-skill is on module module-sql revision 3 with a valid step ID |  |  |  |  |  | O |  |  |  |
|  |  | Assessment history cannot be loaded (database timeout) |  |  |  |  |  |  |  |  | O |
|  |  | attempt-skill: SQL group passed, Java group failed (veto); attempt-baseline: baseline group passed | O |  |  |  |  |  |  |  |  |
|  |  | attempt-skill: SQL group passed |  |  |  | O |  |  |  |  |  |
|  |  | No skill-group results recorded |  |  |  |  | O | O |  |  |  |
|  |  | Ana Nguyen achieved SQL Foundation through a module assessment on 2026-10-01 |  |  |  |  |  |  | O | O |  |
|  |  | Ana Nguyen also achieved Java Intermediate through a certificate on 2026-11-15 |  |  |  |  |  |  | O |  |  |
|  |  | Ana Nguyen has no achievements | O | O | O | O | O | O |  |  |  |
|  | **accountId** | `emp-ana` | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Detail(assessments {attempt-skill{group-sql, group-java}, attempt-baseline{group-baseline}}, achievements {})` | O |  |  |  |  |  |  |  |  |
|  |  | `Detail(assessments {attempt-open{}}, achievements {})` |  | O |  |  |  |  |  |  |  |
|  |  | `Detail(assessments {}, achievements {})` |  |  | O |  |  |  |  |  |  |
|  |  | `Detail(assessments {attempt-open{}, attempt-skill{group-sql}}, achievements {})` |  |  |  | O |  |  |  |  |  |
|  |  | `Detail(assessments {attempt-skill(step null, module null, revision null, {})}, achievements {})` |  |  |  |  | O |  |  |  |  |
|  |  | `Detail(assessments {attempt-skill(step b0000000-…0001, module-sql, revision 3, {})}, achievements {})` |  |  |  |  |  | O |  |  |  |
|  |  | `Detail(assessments {}, achievements {java INTERMEDIATE 2026-11-15, sql FOUNDATION 2026-10-01})` |  |  |  |  |  |  | O |  |  |
|  |  | `Detail(assessments {}, achievements {sql FOUNDATION 2026-10-01})` |  |  |  |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O |  |
|  |  | `QueryTimeoutException` (propagated unchanged) |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | B | N | N | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |

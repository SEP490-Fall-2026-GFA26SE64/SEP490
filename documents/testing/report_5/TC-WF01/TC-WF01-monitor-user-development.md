# Monitor User Development – Test Cases

| Item | Value |
| --- | --- |
| Feature | Monitor user development |
| Test requirement | Verify that L&D manager can view employee statistics and development |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F19 | Verify that the L&D Manager can view the development statistics of employees | 1. Open **Development dashboard** (`/workspace/<slug>/ld-manager/dashboard`).<br>2. Review the statistic cards and charts.<br>3. Select a **Department** or **Job position** filter. | - The cards **Employees**, **With target role**, **Avg. pathway progress**, **Assessment pass rate**, **Official levels achieved** and **Needs attention** are displayed.<br>- The charts show development status, department summary, assessment outcomes, pathway timeline, target roles and job position readiness.<br>- The statistics are recalculated for the selected filter. | - Signed in as the L&D Manager.<br>- The organization has Employee accounts. |
| TC-WF01-F20 | Verify that the L&D Manager can view and filter the employee list | 1. Open **Employees** (`/workspace/<slug>/ld-manager/employees`).<br>2. Search by name or email.<br>3. Select a status chip or a **Department** / **Job position** filter.<br>4. Sort by a column. | - Each employee row shows department, job position, target role, status, pathway progress, outcomes and last activity.<br>- The list shows only matching employees, 10 per page. | - Signed in as the L&D Manager.<br>- The organization has Employee accounts. |
| TC-WF01-F21 | Verify that the L&D Manager can view the development profile of an employee | 1. Open **Employees** (`/workspace/<slug>/ld-manager/employees`).<br>2. Select an employee row.<br>3. Open the tabs **Competency profile**, **Skill gaps**, **Learning pathway**, **Assessment outcomes** and **Achievements**. | - The profile shows the employee details, target role, timeline and statistic cards.<br>- Each tab shows the employee's data or a message explaining why it is empty. | - Signed in as the L&D Manager.<br>- The organization has Employee accounts. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used.

### TC-WF01-F19 – View development dashboard

| Function Code | TC-WF01-F19 | Function Name | View development statistics |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the L&D Manager can view the development statistics of employees | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 3 / 1 / 2 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | X |
|  |  | Server disconnected | X | X | X | X | X | O |
|  | Employees | With assessments | O | O | O | X | X | O |
|  |  | Without assessments | X | X | X | X | O | X |
|  |  | None | X | X | X | O | X | X |
|  | Filter | None | O | X | O | O | O | O |
|  |  | Department selected | X | O | X | X | X | X |
|  | Action | Open `/workspace/<slug>/ld-manager/dashboard` | O | O | X | O | O | O |
|  |  | Click **Needs attention** card | X | X | O | X | X | X |
| **Confirm** | Return | Statistic cards and charts displayed | O | X | X | X | X | X |
|  |  | Statistics recalculated, "x / y employees in scope" | X | O | X | X | X | X |
|  |  | Redirect to `/ld-manager/employees?status=at_risk` | X | X | O | X | X | X |
|  |  | "No employees yet" | X | X | X | O | X | X |
|  |  | **Assessment pass rate** "—", "No finalized assessments yet" | X | X | X | X | O | X |
|  |  | "Development data could not be loaded", **Retry** displayed | X | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O | X |
|  |  | Network error | X | X | X | X | X | O |
|  | Log message | None | O | O | O | X | O | X |
|  |  | "Employees appear here once the organization administrator adds members with the Employee role." | X | X | X | O | X | X |
|  |  | "The server could not be reached. Check your connection and retry." | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | B | B | A |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F20 – View employee list

| Function Code | TC-WF01-F20 | Function Name | View and filter employee list |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the L&D Manager can view and filter the employee list | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 3 / 1 / 2 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | X |
|  |  | Server disconnected | X | X | X | X | X | O |
|  | Search | Empty | O | X | O | X | O | O |
|  |  | Existing employee name | X | O | X | X | X | X |
|  |  | Not matching any employee | X | X | X | O | X | X |
|  | Status | All | O | O | X | O | O | O |
|  |  | **Needs attention** | X | X | O | X | X | X |
|  | Action | Open `/workspace/<slug>/ld-manager/employees` | O | O | O | O | X | O |
|  |  | Click **Pathway progress** header | X | X | X | X | O | X |
| **Confirm** | Return | Employee rows displayed, 10 per page | O | X | X | X | X | X |
|  |  | Only matching employees listed | X | O | X | X | X | X |
|  |  | Only **Needs attention** employees listed | X | X | O | X | X | X |
|  |  | "No employees match these filters", **Reset filters** displayed | X | X | X | O | X | X |
|  |  | Rows sorted by progress, highest first | X | X | X | X | O | X |
|  |  | "Employees could not be loaded", **Retry** displayed | X | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O | X |
|  |  | Network error | X | X | X | X | X | O |
|  | Log message | None | O | O | O | X | O | X |
|  |  | "Adjust the search, department, job position or status filters." | X | X | X | O | X | X |
|  |  | "The server could not be reached. Check your connection and retry." | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | B | B | A |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F21 – View employee development

| Function Code | TC-WF01-F21 | Function Name | View employee development profile |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the L&D Manager can view the development profile of an employee | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 / 1 / 3 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  | Employee | Target role, approved pathway, assessments | O | O | X | X | X | X |
|  |  | No target role | X | X | O | X | X | X |
|  |  | Target role, no pathway | X | X | X | O | X | X |
|  |  | Target role, no assessments | X | X | X | X | O | X |
|  |  | Not in organization | X | X | X | X | X | O |
|  | Tab | **Competency profile** | O | X | O | X | X | X |
|  |  | **Learning pathway** | X | O | X | O | X | X |
|  |  | **Assessment outcomes** | X | X | X | X | O | X |
|  | Action | Open `/workspace/<slug>/ld-manager/employees/<accountId>` | O | O | O | O | O | O |
| **Confirm** | Return | Profile, target role, statistic cards and competency displayed | O | X | X | X | X | X |
|  |  | Pathway graph, fulfilled / waived / remaining steps | X | O | X | X | X | X |
|  |  | **Target role**: Not selected | X | X | O | X | X | X |
|  |  | Pathway notice displayed | X | X | X | O | X | X |
|  |  | "No assessments yet" | X | X | X | X | O | X |
|  |  | "Development profile could not be loaded", **Retry** displayed | X | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O | X |
|  |  | EMPLOYEE_NOT_FOUND | X | X | X | X | X | O |
|  | Log message | None | O | O | X | X | X | X |
|  |  | "The employee has not selected a target role yet, so there is nothing to compare against." | X | X | O | X | X | X |
|  |  | "No learning pathway has been requested for the current target yet." | X | X | X | O | X | X |
|  |  | "Baseline and skill assessment attempts appear here once the employee starts them." | X | X | X | X | O | X |
|  |  | "This employee is not part of your organization or no longer has the Employee role." | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | B | B | A |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

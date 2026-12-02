# Department Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Department Management |
| Test requirement | Verify that the System Administrator can create, edit and delete a department |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F25` – `TC-WF01-F27` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F25-01` – `UT-WF01-F25-06` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F25 | Verify that the System Administrator can create a department. | 1. Open `/login` and sign in as the System Administrator with email, password and the current authenticator code.<br>2. In the sidebar, click **Departments** (`/admin/departments`).<br>3. Click **Create Department**.<br>4. Fill **Department Code**: `ENG-QA`.<br>5. Fill **Department Name**: `Quality Assurance`.<br>6. Fill **Department Description & Responsibilities**: `Owns test strategy and release quality.`<br>7. In **Select Job Position to Connect**, select `15-1253.00 — Software Quality Assurance Analysts and Testers` and click **Add Job Position**.<br>8. Click **Create Department**. | - Toast **Department Created** shows "Created Quality Assurance (ENG-QA) successfully."<br>- The list shows `ENG-QA` – `Quality Assurance` with job position `15-1253.00` and status **ACTIVE**; **Total Departments** increases by 1.<br>- After reloading the page, the department is still listed. | - Application is running.<br>- A System Administrator account with an enrolled authenticator exists for the workspace.<br>- No department with code `ENG-QA` exists.<br>- Job position `15-1253.00` (Software Quality Assurance Analysts and Testers) is available in the workspace. |
| TC-WF01-F26 | Verify that the System Administrator can edit a department. | 1. Open `/login` and sign in as the System Administrator with email, password and the current authenticator code.<br>2. In the sidebar, click **Departments** (`/admin/departments`).<br>3. In the row `ENG-QA`, click **Edit Department**.<br>4. Change **Department Name** to `QA & Testing`.<br>5. In **Connected Job Positions**, click **Remove connection** on `15-1253.00`.<br>6. In **Select Job Position to Connect**, select `15-1252.00 — Software Developers` and click **Add Job Position**.<br>7. Click **Save Changes**. | - Toast **Department Updated** shows "Successfully modified QA & Testing in the organization catalog."<br>- The row `ENG-QA` shows the name `QA & Testing` and only job position `15-1252.00`.<br>- After reloading the page, the changes are still shown. | - Application is running.<br>- A System Administrator account with an enrolled authenticator exists for the workspace.<br>- Department `ENG-QA` – `Quality Assurance` exists and is connected only to job position `15-1253.00`.<br>- Job position `15-1252.00` (Software Developers) is available in the workspace. |
| TC-WF01-F27 | Verify that the System Administrator can delete a department. | 1. Open `/login` and sign in as the System Administrator with email, password and the current authenticator code.<br>2. In the sidebar, click **Departments** (`/admin/departments`).<br>3. In the row `ENG-QA`, click **Delete Department**.<br>4. In the **Delete Department** dialog, check that it asks to delete `Quality Assurance`, then click **Delete Department**. | - Toast **Department Removed** shows "Quality Assurance has been removed from the directory."<br>- `ENG-QA` is no longer listed (also after reloading) and **Total Departments** decreases by 1.<br>- Members previously assigned to `Quality Assurance` have no department assigned. | - Application is running.<br>- A System Administrator account with an enrolled authenticator exists for the workspace.<br>- Department `ENG-QA` – `Quality Assurance` exists and at least one workspace member is assigned to it. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F25 – Create department | `UT-WF01-F25-01`, `UT-WF01-F25-02`, `UT-WF01-F25-03` |
| TC-WF01-F26 – Edit department | `UT-WF01-F25-04`, `UT-WF01-F25-02`, `UT-WF01-F25-03` |
| TC-WF01-F27 – Delete department | `UT-WF01-F25-05`, `UT-WF01-F25-06` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F25-01](#ut-wf01-f25-01--build-new-department-from-create-request) | Build new department from create request | Verify that a new department is saved with tidied-up details, an automatically generated identifier when none is given, status Active by default, and the selected job positions. | The System Administrator is signed in to the organization workspace. | `DepartmentApplicationService` | `createDepartment()` | 11 | 5 | 3 | 3 |
| [UT-WF01-F25-02](#ut-wf01-f25-02--save-department-and-its-job-position-links) | Save department and its job position links | Verify that a department is saved only for the signed-in organization, that missing details get safe defaults, and that its connected job positions are replaced by the selected ones. | The System Administrator is signed in to the organization workspace. | `Neo4jDepartmentRepository` | `save()` | 12 | 3 | 4 | 5 |
| [UT-WF01-F25-03](#ut-wf01-f25-03--reject-department-writes-owned-by-another-organization) | Reject department writes owned by another organization | Verify that a department cannot be saved when it belongs to another organization or when no organization is given, without revealing that the other organization exists. | The organization catalog is available. | `Neo4jTenantGuard` | `requireOwnedOrAbsent()` | 10 | 2 | 5 | 3 |
| [UT-WF01-F25-04](#ut-wf01-f25-04--build-updated-department-from-edit-request) | Build updated department from edit request | Verify that the edited name, description and connected job positions are saved for the existing department, keeping its original identifier and creation time. | The department exists in the organization workspace. | `DepartmentApplicationService` | `updateDepartment()` | 10 | 4 | 3 | 3 |
| [UT-WF01-F25-05](#ut-wf01-f25-05--delete-department-and-unassign-its-members) | Delete department and unassign its members | Verify that deleting a department removes it, unassigns its members and removes its job position references, and that the department is still deleted when the member clean-up fails. | The department exists in the organization workspace. | `DepartmentApplicationService` | `deleteDepartment()` | 12 | 4 | 4 | 4 |
| [UT-WF01-F25-06](#ut-wf01-f25-06--remove-department-from-the-knowledge-graph) | Remove department from the knowledge graph | Verify that a department, found by its identifier or code, is removed from the organization catalog and that a missing department reference is refused. | The System Administrator is signed in to the organization workspace. | `Neo4jDepartmentRepository` | `delete()` | 7 | 2 | 2 | 3 |
| **Total** | | | | | | **62** | 20 | 21 | 21 |

### 2.3 Unit Test Specifications

#### UT-WF01-F25-01 – Build new department from create request

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-01 |
| Function Name | Build new department from create request |
| Class Name | `DepartmentApplicationService` |
| Method Signature | `public DepartmentResponse createDepartment(String organizationId, SaveDepartmentRequest request)` |
| Test Class | `DepartmentApplicationServiceTest` |
| Test Requirement | Verify that a new department is saved with tidied-up details, an automatically generated identifier when none is given, status Active by default, and the selected job positions. |
| Created By | |
| Executed By | |
| Lines of Code | 17 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 5 | 3 | 3 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Department is saved successfully and returned with its saved values | O | O | O | O | O | O | O | O | O | O |  |
|  |  | Department ENG-QA belongs to another organization |  |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | "org-1" | O | O | O | O | O | O | O | O | O | O | O |
|  | **id** | "3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41" | O |  | O | O | O |  |  |  |  | O | O |
|  |  | null |  | O |  |  |  |  |  | O | O |  |  |
|  |  | "   " (blank) |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "  dept-qa  " |  |  |  |  |  |  | O |  |  |  |  |
|  | **code** | "ENG-QA" | O | O | O | O | O | O |  |  |  | O | O |
|  |  | "  ENG-QA  " |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "eng-qa" (lowercase) |  |  |  |  |  |  |  | O |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |
|  | **name** | "Quality Assurance" | O | O | O | O | O | O |  | O | O |  | O |
|  |  | "  Quality Assurance  " |  |  |  |  |  |  | O |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  | O |  |
|  | **description** | "Owns test strategy and release quality." | O | O | O | O | O | O |  | O | O |  | O |
|  |  | "  Owns test strategy and release quality.  " |  |  |  |  |  |  | O |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  | O |  |
|  | **status** | null | O | O |  | O | O | O | O | O | O | O | O |
|  |  | "INACTIVE" |  |  | O |  |  |  |  |  |  |  |  |
|  | **linkedJobPositions** | ["15-1253.00"] | O | O | O |  |  | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |
|  |  | ["15-1253.00", "15-1252.00"] |  |  |  |  | O |  |  |  |  |  |  |
| **Confirm** | **Return** | `DepartmentResponse(3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `DepartmentResponse(dept-eng-qa, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` |  | O |  |  |  | O |  |  |  |  |  |
|  |  | `DepartmentResponse(3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41, ENG-QA, Quality Assurance, INACTIVE, {15-1253.00})` |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `DepartmentResponse(3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41, ENG-QA, Quality Assurance, ACTIVE, {})` |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `DepartmentResponse(3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00, 15-1252.00})` |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `DepartmentResponse(dept-qa, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `DepartmentResponse(dept-eng-qa, eng-qa, Quality Assurance, ACTIVE, {15-1253.00})` |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `DepartmentResponse(dept-, "", Quality Assurance, ACTIVE, {15-1253.00})` |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `DepartmentResponse(3b2f6c1e-7a4d-4c2b-9e1f-0a5d8c7b6e41, ENG-QA, "", ACTIVE, {15-1253.00})` |  |  |  |  |  |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O |  |
|  |  | `CrossTenantWriteException` (propagated unchanged) |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "The requested catalog item was not found in this organization." |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | N | N | B | B | B | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F25-02 – Save department and its job position links

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-02 |
| Function Name | Save department and its job position links |
| Class Name | `Neo4jDepartmentRepository` |
| Method Signature | `public Department save(String organizationId, Department d)` |
| Test Class | `Neo4jDepartmentRepositoryTest` |
| Test Requirement | Verify that a department is saved only for the signed-in organization, that missing details get safe defaults, and that its connected job positions are replaced by the selected ones. |
| Created By | |
| Executed By | |
| Lines of Code | 28 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 3 | 4 | 5 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Department id is not used by another organization | O | O | O | O | O | O | O | O |  |  |  | O |
|  |  | Department dept-qa belongs to another organization |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **organizationId** | "org-1" | O | O | O | O | O | O | O | O |  |  | O | O |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "   " (blank) |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **id** | "dept-qa" | O |  |  | O | O | O | O |  | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "   " (blank) |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "ENG-QA" (same as code) |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **code** | "ENG-QA" | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **name** | "Quality Assurance" | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **description** | "Owns test strategy and release quality." | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **status** | "ACTIVE" | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **createdAt** | "2026-12-01T00:00:00Z" | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **updatedAt** | "2026-12-01T00:00:00Z" | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **jobPositionCodes** | ["15-1253.00"] | O | O | O | O |  |  |  | O | O | O | O | O |
|  |  | null |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | [] (empty) |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | ["15-1253.00", null, "  "] |  |  |  |  |  |  | O |  |  |  |  |  |
| **Confirm** | **Return** | `Department(dept-qa, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` (input d) | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Department(null, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` (input d) |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `Department("   ", ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` (input d) |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Department(dept-qa, ENG-QA, Quality Assurance, null, {15-1253.00})` (input d) |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `Department(dept-qa, ENG-QA, Quality Assurance, ACTIVE, null)` (input d) |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `Department(dept-qa, ENG-QA, Quality Assurance, ACTIVE, {})` (input d) |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `Department(dept-qa, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00, null, "  "})` (input d) |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `Department(ENG-QA, ENG-QA, Quality Assurance, ACTIVE, {15-1253.00})` (input d) |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `Department(dept-qa, null, Quality Assurance, ACTIVE, {15-1253.00})` (input d) |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O | O | O | O | O | O |  |  |  | O |
|  |  | `CrossTenantWriteException` |  |  |  |  |  |  |  |  | O | O | O |  |
|  | **Log Message** | "The requested catalog item was not found in this organization." |  |  |  |  |  |  |  |  | O | O | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | N | B | B | B | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F25-03 – Reject department writes owned by another organization

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-03 |
| Function Name | Reject department writes owned by another organization |
| Class Name | `Neo4jTenantGuard` |
| Method Signature | `public static void requireOwnedOrAbsent(Neo4jClient client, String label, String id, String organizationId)` |
| Test Class | `Neo4jTenantGuardTest` |
| Test Requirement | Verify that a department cannot be saved when it belongs to another organization or when no organization is given, without revealing that the other organization exists. |
| Created By | |
| Executed By | |
| Lines of Code | 6 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 | 5 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Record dept-qa is not owned by another organization | O |  |  |  |  |  | O |  |  |  |
|  |  | Record dept-qa belongs to another organization |  | O |  |  |  |  |  |  |  |  |
|  |  | Ownership check gives no answer for dept-qa |  |  |  |  |  |  |  |  | O |  |
|  | **label** | "Department" | O | O | O | O | O | O |  |  | O | O |
|  |  | "JobPosition" |  |  |  |  |  |  | O |  |  |  |
|  |  | "Employee" (not in the allowed list) |  |  |  |  |  |  |  | O |  |  |
|  | **id** | "dept-qa" | O | O |  |  | O | O | O | O | O |  |
|  |  | null |  |  | O |  |  |  |  |  |  | O |
|  |  | "   " (blank) |  |  |  | O |  |  |  |  |  |  |
|  | **organizationId** | "org-1" | O | O | O | O |  |  | O | O | O |  |
|  |  | null |  |  |  |  | O |  |  |  |  | O |
|  |  | "   " (blank) |  |  |  |  |  | O |  |  |  |  |
| **Confirm** | **Return** | void | O |  | O | O |  |  | O |  |  |  |
|  | **Exception** | None | O |  | O | O |  |  | O |  |  |  |
|  |  | `CrossTenantWriteException` |  | O |  |  | O | O |  |  |  | O |
|  |  | `IllegalArgumentException` |  |  |  |  |  |  |  | O |  |  |
|  |  | `NoSuchElementException` |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "The requested catalog item was not found in this organization." |  | O |  |  | O | O |  |  |  | O |
|  |  | "Unsupported catalog label" |  |  |  |  |  |  |  | O |  |  |
|  |  | "No value present" |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | B | B | A | A | N | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F25-04 – Build updated department from edit request

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-04 |
| Function Name | Build updated department from edit request |
| Class Name | `DepartmentApplicationService` |
| Method Signature | `public DepartmentResponse updateDepartment(String organizationId, String id, SaveDepartmentRequest request)` |
| Test Class | `DepartmentApplicationServiceTest` |
| Test Requirement | Verify that the edited name, description and connected job positions are saved for the existing department, keeping its original identifier and creation time. |
| Created By | |
| Executed By | |
| Lines of Code | 16 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 4 | 3 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Department dept-qa is saved successfully and returned with its saved values | O | O | O | O | O | O | O | O | O |  |
|  |  | Department dept-qa belongs to another organization |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | "org-1" | O | O | O | O | O | O | O | O | O | O |
|  | **id** | "dept-qa" | O | O | O | O | O | O | O | O | O | O |
|  | **code** | "ENG-QA" | O |  |  |  | O | O | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |
|  |  | "   " (blank) |  |  | O |  |  |  |  |  |  |  |
|  |  | "  ENG-QA  " |  |  |  | O |  |  |  |  |  |  |
|  | **name** | "QA & Testing" | O | O | O | O | O | O | O |  |  | O |
|  |  | "   " (blank) |  |  |  |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |
|  | **description** | "Owns test strategy and release quality." | O | O | O | O | O | O | O | O |  | O |
|  |  | null |  |  |  |  |  |  |  |  | O |  |
|  | **status** | "ACTIVE" | O | O | O | O | O | O |  | O | O | O |
|  |  | null |  |  |  |  |  |  | O |  |  |  |
|  | **linkedJobPositions** | ["15-1252.00"] | O | O | O | O |  |  | O | O | O | O |
|  |  | null |  |  |  |  | O |  |  |  |  |  |
|  |  | [] (empty) |  |  |  |  |  | O |  |  |  |  |
| **Confirm** | **Return** | `DepartmentResponse(dept-qa, ENG-QA, QA & Testing, Owns test strategy and release quality., ACTIVE, {15-1252.00})` | O |  |  | O |  |  | O |  |  |  |
|  |  | `DepartmentResponse(dept-qa, dept-qa, QA & Testing, Owns test strategy and release quality., ACTIVE, {15-1252.00})` |  | O | O |  |  |  |  |  |  |  |
|  |  | `DepartmentResponse(dept-qa, ENG-QA, QA & Testing, Owns test strategy and release quality., ACTIVE, null)` |  |  |  |  | O |  |  |  |  |  |
|  |  | `DepartmentResponse(dept-qa, ENG-QA, QA & Testing, Owns test strategy and release quality., ACTIVE, {})` |  |  |  |  |  | O |  |  |  |  |
|  |  | `DepartmentResponse(dept-qa, ENG-QA, "", Owns test strategy and release quality., ACTIVE, {15-1252.00})` |  |  |  |  |  |  |  | O |  |  |
|  |  | `DepartmentResponse(dept-qa, ENG-QA, "", "", ACTIVE, {15-1252.00})` |  |  |  |  |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O |  |
|  |  | `CrossTenantWriteException` (propagated unchanged) |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "The requested catalog item was not found in this organization." |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | N | N | N | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F25-05 – Delete department and unassign its members

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-05 |
| Function Name | Delete department and unassign its members |
| Class Name | `DepartmentApplicationService` |
| Method Signature | `public void deleteDepartment(String organizationId, String idOrCode)` |
| Test Class | `DepartmentApplicationServiceTest` |
| Test Requirement | Verify that deleting a department removes it, unassigns its members and removes its job position references, and that the department is still deleted when the member clean-up fails. |
| Created By | |
| Executed By | |
| Lines of Code | 61 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 4 | 4 | 4 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Member clean-up runs inside a database transaction | O | O | O | O | O |  |  | O | O | O | O | O |
|  |  | Member clean-up runs without a database transaction |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Member records store is not available, so member clean-up is skipped |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Department dept-qa (ENG-QA, Quality Assurance) exists | O | O |  | O | O | O |  |  |  | O |  |  |
|  |  | Department dept-qa exists with untrimmed code "  ENG-QA  " and name "  Quality Assurance  " |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Department dept-qa does not exist |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Member records reference department a1b2c3d4-0000-4000-8000-000000000001 | O | O | O |  |  | O |  |  |  | O |  | O |
|  |  | Member records lookup gives no result |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Member records reference only the department id derived from ENG-QA |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Member clean-up fails (database timeout) |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Department removal rejects a missing department reference |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **organizationId** | "6f1d0c2e-1b2a-4c3d-8e4f-5a6b7c8d9e01" | O | O | O | O | O | O | O |  | O | O |  | O |
|  |  | "org-technova" (not a UUID) |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **idOrCode** | "dept-qa" | O |  | O | O | O | O | O | O |  | O | O | O |
|  |  | "a1b2c3d4-0000-4000-8000-000000000001" |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |  |
| **Confirm** | **Return** | void | O | O | O | O | O | O | O | O |  | O | O | O |
|  | **Exception** | None | O | O | O | O | O | O | O | O |  | O | O | O |
|  |  | `NullPointerException` (propagated unchanged) |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **Log Message** | "idOrCode" |  |  |  |  |  |  |  |  | O |  |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | B | N | N | A | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F25-06 – Remove department from the knowledge graph

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F25-06 |
| Function Name | Remove department from the knowledge graph |
| Class Name | `Neo4jDepartmentRepository` |
| Method Signature | `public void delete(String organizationId, String idOrCode)` |
| Test Class | `Neo4jDepartmentRepositoryTest` |
| Test Requirement | Verify that a department, found by its identifier or code, is removed from the organization catalog and that a missing department reference is refused. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 | 2 | 3 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Knowledge graph accepts the department removal | O | O | O |  |  | O | O |
|  |  | Knowledge graph is unavailable |  |  |  |  | O |  |  |
|  | **organizationId** | "org-1" | O | O |  | O | O | O | O |
|  |  | null |  |  | O |  |  |  |  |
|  | **idOrCode** | "dept-qa" | O |  |  |  | O |  |  |
|  |  | "ENG-QA" |  | O | O |  |  |  |  |
|  |  | null |  |  |  | O |  |  |  |
|  |  | "" (empty) |  |  |  |  |  | O |  |
|  |  | "UNKNOWN-99" (no such department) |  |  |  |  |  |  | O |
| **Confirm** | **Return** | void | O | O | O |  |  | O | O |
|  | **Exception** | None | O | O | O |  |  | O | O |
|  |  | `NullPointerException` |  |  |  | O |  |  |  |
|  |  | `TransientDataAccessResourceException` (propagated unchanged) |  |  |  |  | O |  |  |
|  | **Log Message** | "idOrCode" |  |  |  | O |  |  |  |
|  |  | "Neo4j unavailable" |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |

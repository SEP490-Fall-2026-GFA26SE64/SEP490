# Target Role Lifecycle Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Target Role Lifecycle Management |
| Test requirement | Verify that L&D Managers and Domain Experts can create, edit, configure, review/reject, reconfigure, publish, unpublish, and version target roles. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF02-F10` – `TC-WF02-F17`, `TC-WF02-F22`, `TC-WF02-F23` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF02-F10` – `UT-WF02-F17`, `UT-WF02-F22`, `UT-WF02-F23` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F10 | Verify L&D Manager creates Role and assigns Domain Expert | 1. Log in as L&D Manager and navigate to Roles.<br>2. Click "Create" to open the Role creation modal.<br>3. Enter Role Code, Role Title,and define Levels with durations and descriptions.<br>4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged). | 1. Role is created in DRAFT / STAGED with defined level hierarchy.<br>2. Dispatched role (SENT) appears in the assigned Expert's queue. | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. |
| TC-WF02-F11 | Verify L&D Manager edit existing Role with the DRAFT/STAGED status | 1. Log in as L&D Manager and navigate to Roles.<br>2. Click "Edit" to open the Role edit modal.<br>3. Modify Role Code, Role Title,and define Levels with durations, descriptions.<br>4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged). | 1. Role is modified and still keep the status DRAFT / STAGED with defined level hierarchy.<br>2. Dispatched role (SENT) appears in the assigned Expert's queue. | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. |
| TC-WF02-F12 | Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level | 1. Log in as assigned Expert and open assigned role in SENT status.<br>2. Select a level tab.<br>3. Add Competencies and micro-skills.<br>4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.<br>5. Click "Save Draft" / "Submitted To L&D Manager". | 1. Adding a competency successfully to the level; micro-skills are mapped to the specific level.<br>2. Clicking "Save Draft" persists configuration and shows toast "Draft Saved" ("Draft configuration for {title} (v{version}) saved successfully.").<br>3. Clicking "Submit To L&D Manager" persists configuration and shows toast "Role Submit To L&D Manager". | 1. Target role is dispatched to the Expert in SENT status. |
| TC-WF02-F13 | Verify L&D Manager review with revision feedback | 1. Expert clicks "Submit to L&D Manager" -> role transitions to SUBMITTED.<br>2. L&D Manager opens View Details, clicks "Return for Revision", enters feedback, and clicks "Confirm Return".<br>3. Role status transitions to REJECTED. | 1. Expert submission shows toast "Configuration Submitted to L&D Manager".<br>2. Returning without feedback triggers toast "Revision Feedback Required". | 1. Target role is submitted by Expert. |
| TC-WF02-F14 | Verify Expert Reconfigure Role with the REJECTED status | 1. Log in as assigned Expert and open assigned role in REJECTED status with revision reason.<br>2. Select a level tab.<br>3. Add Competencies and micro-skills base on revision reason.<br>4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.<br>5. Click "Save Draft" or "Re-submit to L&D Manager". | 1. Role is modified and still keep the status REJECTED with defined level hierarchy.<br>2. Dispatched role (Submitted) appears in the assigned Expert's queue. | 1. Expert is on the Role Configuration screen. |
| TC-WF02-F15 | Verify L&D Manager publishes approved role | 1. L&D Manager opens View Details on a SUBMITTED role and clicks "Approve & Publish".<br>2. Role transitions to PUBLISHED; direct editing is locked (immutable). | 1. Role publishes with toast "Target Role published" and status badge PUBLISHED.<br>2. Published role cannot be directly edited. | 1. Role is fully configured in SUBMITTED status. |
| TC-WF02-F16 | Verify L&D Manager unpublishes approved role | 1. Log in as L&D Manager and click "Unpublish Target Role" on a published role -> confirm dialog -> role transitions to UNPUBLISHED.<br>2. Log in as Domain Expert and inspect the same role -> see role as "UNPUBLISHED". | 1. L&D Manager unpublishes the role with toast "Target Role Unpublished".<br>2. Expert see the role with the status UNPUBLISHED. | 1. A target role is in PUBLISHED status. |
| TC-WF02-F17 | Verify L&D Manager and Domain Expert can create predecessor of PUBLISHED/UNPUBLISHED role | 1. Log in as Domain Expert or L&D Manager <br>2. Click "Create Next Version Draft" on the published/unpublished role row to spawn v1.1. | 1. Clicking "Create Next Version Draft" creates v1.1 in DRAFT with toast "Next Version Draft Created" while previous version still keep their status.<br>2. Successor drafts can still created from PUBLISHED/UNPUBLISHED roles for future revisions.<br>3. Verify predecessor role inherits all previous levels, competencies, and skills in DRAFT status. | 1. A target role is in PUBLISHED/UNPUBLISHED status. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF02-F10 – Verify L&D Manager creates Role and assigns Domain Expert | `UT-WF02-F10` |
| TC-WF02-F11 – Verify L&D Manager edit existing Role with the DRAFT/STAGED status | `UT-WF02-F11` |
| TC-WF02-F12 – Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level | `UT-WF02-F12` |
| TC-WF02-F13 – Verify L&D Manager review with revision feedback | `UT-WF02-F13` |
| TC-WF02-F14 – Verify Expert Reconfigure Role with the REJECTED status | `UT-WF02-F14` |
| TC-WF02-F15 – Verify L&D Manager publishes approved role | `UT-WF02-F15` |
| TC-WF02-F16 – Verify L&D Manager unpublishes approved role | `UT-WF02-F16` |
| TC-WF02-F17 – Verify L&D Manager and Domain Expert can create predecessor of PUBLISHED/UNPUBLISHED role | `UT-WF02-F17` |
| TC-WF02-F22 – Verify Target Role state transition: DRAFT to SENT (and DRAFT to DRAFT) | `UT-WF02-F22` |
| TC-WF02-F23 – Verify Target Role state transition: STAGED to SENT (and STAGED to STAGED) | `UT-WF02-F23` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF02-F10](#ut-wf02-f10-createtargetrole-create-target-role-with-levels-and-optional-expert) | createTargetRole — Create target role with levels and optional expert | Verify that creating a target role validates title length (2-128 chars), non-blank code, career levels, and optional assignedExpertId, and rejects duplicate role codes. | 1. Organization "org-1" exists; role code "SEC-APP" is available or already registered.<br>2. Assigned domain expert account exists in organization "org-1" when provided. | `TargetRoleService` | `createTargetRole()` | 7 | 2 | 3 | 2 |
| [UT-WF02-F11](#ut-wf02-f11-updatetargetrole-update-draftstaged-target-role-metadata-and-levels) | updateTargetRole — Update DRAFT/STAGED target role metadata and levels | Verify that updating an existing target role validates title and description length, preserves immutable code, returns Optional.of(TargetRole) on success, and returns Optional.empty() when not found. | 1. Target role exists in organization "org-1" in DRAFT or STAGED status.<br>2. Non-existent roleId is absent from the repository. | `TargetRoleService` | `updateTargetRole()` | 7 | 2 | 3 | 2 |
| [UT-WF02-F12](#ut-wf02-f12-updatetargetrole-configure-sent-target-role-requirements-and-status) | updateTargetRole — Configure SENT target role requirements and status | Verify that updating a SENT target role persists skillTargets, levelCompetencies, and status transitions (SENT/SUBMITTED), returns Optional.empty() if missing, and rejects null roleId or invalid status. | 1. Target role exists in organization "org-1" in SENT status.<br>2. Competency "COMP-API" and micro-skill "MS-REST-DESIGN" exist in organization "org-1". | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 8 | 3 | 3 | 2 |
| [UT-WF02-F13](#ut-wf02-f13-updatetargetrole-reject-submitted-role-with-revision-feedback-validation) | updateTargetRole — Reject SUBMITTED role with revision feedback validation | Verify that rejecting a SUBMITTED target role persists rejectionReason when length is within 2-500 characters and throws IllegalArgumentException when below 2 or above 500 characters. | 1. Target role exists in organization "org-1" in SUBMITTED status awaiting review. | `TargetRoleService` | `updateTargetRole()` | 5 | 1 | 0 | 4 |
| [UT-WF02-F14](#ut-wf02-f14-updatetargetrole-reconfigure-rejected-target-role-and-resubmit) | updateTargetRole — Reconfigure REJECTED target role and resubmit | Verify that reconfiguring a REJECTED target role persists updated skillTargets, levelCompetencies, and status transitions (REJECTED/SUBMITTED), returns Optional.empty() if missing, and rejects null roleId or invalid status. | 1. Target role exists in organization "org-1" in REJECTED status with revision feedback.<br>2. Competency "COMP-API" and micro-skill "MS-REST-DESIGN" exist in organization "org-1". | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 8 | 3 | 3 | 2 |
| [UT-WF02-F15](#ut-wf02-f15-updatetargetrole-publish-submitted-target-role-with-per-level-guard) | updateTargetRole — Publish SUBMITTED target role with per-level guard | Verify that publishing a SUBMITTED target role succeeds when every role level has >=1 competency and >=1 micro-skill, throws IncompleteRoleRequirementsException otherwise, and returns Optional.empty() if missing. | 1. Target role "DEVOPS-ENG" exists in organization "org-1" in SUBMITTED status.<br>2. Role levels are complete or missing competencies/micro-skills per test case. | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 5 | 1 | 4 | 0 |
| [UT-WF02-F16](#ut-wf02-f16-updatetargetrole-unpublish-published-target-role) | updateTargetRole — Unpublish PUBLISHED target role | Verify that unpublishing a PUBLISHED target role accepts UNPUBLISHED and UNPUBLISH alias, preserves existing learner pathways, returns Optional.empty() when missing, and throws NullPointerException on null roleId. | 1. Target role "DEVOPS-ENG" exists in organization "org-1" in PUBLISHED status (with 0 or 3 active learners).<br>2. Non-existent roleId "ROLE-INVALID" is absent from the repository. | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 5 | 1 | 2 | 2 |
| [UT-WF02-F17](#ut-wf02-f17-createtargetrole-create-next-version-draft-from-released-role) | createTargetRole — Create next version draft from released role | Verify that creating a next-version DRAFT target role succeeds when no active revision exists, auto-generates code/defaults version when blank/null, and rejects invalid status, active-draft conflicts (409), or duplicate versions. | 1. Predecessor version "1.0" of "DEVOPS-ENG" is PUBLISHED or UNPUBLISHED.<br>2. Active draft or duplicate version "1.0" exists for conflict test cases. | `OrganizationTargetRoleApplicationService` | `createTargetRole()` | 6 | 2 | 3 | 1 |
| [UT-WF02-F22](#ut-wf02-f22-updatetargetrole-target-role-state-transition-draft-to-sent) | updateTargetRole — Target Role state transition: DRAFT to SENT | Verify that a DRAFT target role transitions to SENT when dispatched to an assigned expert (or remains DRAFT when saved), returns Optional.empty() if missing, and rejects null roleId or invalid status. | 1. Target role "role-draft-1" exists in organization "org-1" in DRAFT status.<br>2. Assigned domain expert "expert-1" exists in organization "org-1". | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 5 | 1 | 3 | 1 |
| [UT-WF02-F23](#ut-wf02-f23-updatetargetrole-target-role-state-transition-staged-to-sent) | updateTargetRole — Target Role state transition: STAGED to SENT | Verify that a STAGED target role transitions to SENT when dispatched to an assigned expert (or remains STAGED when saved), returns Optional.empty() if missing, and rejects null roleId or invalid status. | 1. Target role "role-staged-1" exists in organization "org-1" in STAGED status.<br>2. Assigned domain expert "expert-1" exists in organization "org-1". | `OrganizationTargetRoleApplicationService` | `updateTargetRole()` | 5 | 1 | 3 | 1 |
| **Total** | | | | | | **61** | 17 | 27 | 17 |

### 2.3 Unit Test Specifications

#### UT-WF02-F10 – createTargetRole — Create target role with levels and optional expert

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F10 (Sheet `TC-WF02-F10`) |
| Function Name | createTargetRole — Create target role with levels and optional expert |
| Class Name | `TargetRoleService` |
| Method Signature | `TargetRole createTargetRole(CreateTargetRoleCommand command)` |
| Test Class | `TargetRoleServiceTest` |
| Test Requirement | Verify that creating a target role validates title length (2-128 chars), non-blank code, career levels, and optional assignedExpertId, and rejects duplicate role codes. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 70 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 2 | 3 | 2 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Organization "org-1" exists; target role code "SEC-APP" is not yet registered | O |  | O | O | O | O | O |
|  |  | Target role code "SEC-APP" already exists in organization "org-1" |  | O |  |  |  |  |  |
|  |  | Assigned domain expert account "David Thompson" exists in organization "org-1" | O | O | O | O |  | O | O |
|  | **Role Title** | Application Security Specialist | O | O |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  |  |  |  | O |
|  |  | "" |  |  | O |  |  |  |  |
|  | **Role Code** | SEC-APP | O |  | O | O | O |  | O |
|  |  | SEC-APP (duplicate) |  | O |  |  |  |  |  |
|  |  | "" |  |  |  |  |  | O |  |
|  | **Career Levels Hierarchy** | 3 Levels: Junior (Rank 3), Mid (Rank 2), Senior (Rank 1) | O | O | O |  | O | O | O |
|  |  | 1 Level: Solo Lead (Min boundary) |  |  |  | O |  |  |  |
|  | **Assigned Expert** | David Thompson | O | O | O | O |  | O | O |
|  |  | null / "" (optional in DRAFT; allowed by backend) |  |  |  |  | O |  |  |
| **Confirm** | **Return** | TargetRole (persisted with version "1.0") | O |  |  | O | O |  | O |
|  |  | None (throws exception) |  | O | O |  |  | O |  |
|  | **Exception** | None | O |  |  | O | O |  | O |
|  |  | IllegalArgumentException |  |  | O |  |  | O |  |
|  |  | DuplicateTargetRoleException |  | O |  |  |  |  |  |
|  | **Log message** | None (returns saved TargetRole) | O |  |  | O | O |  | O |
|  |  | Target role with code 'SEC-APP' already exists in organization 'org-1' |  | O |  |  |  |  |  |
|  |  | Role title must be between 2 and 128 characters. |  |  | O |  |  |  |  |
|  |  | code cannot be blank |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | B | N | A | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

#### UT-WF02-F11 – updateTargetRole — Update DRAFT/STAGED target role metadata and levels

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F11 (Sheet `TC-WF02-F11`) |
| Function Name | updateTargetRole — Update DRAFT/STAGED target role metadata and levels |
| Class Name | `TargetRoleService` |
| Method Signature | `Optional<TargetRole> updateTargetRole(UpdateTargetRoleCommand command)` |
| Test Class | `TargetRoleServiceTest` |
| Test Requirement | Verify that updating an existing target role validates title and description length, preserves immutable code, returns Optional.of(TargetRole) on success, and returns Optional.empty() when not found. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 65 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 2 | 3 | 2 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role exists in organization "org-1" in DRAFT or STAGED status | O |  | O | O | O | O | O |
|  |  | Target role does not exist in organization "org-1" |  | O |  |  |  |  |  |
|  |  | Target role catalog is available | O | O | O | O | O | O | O |
|  | **roleId** | Existing roleId (DRAFT/STAGED) | O |  | O | O | O | O | O |
|  |  | Non-existent roleId |  | O |  |  |  |  |  |
|  | **Role Title** | Application Security Specialist | O | O |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  |  |  |  | O |
|  |  | "" |  |  | O |  |  |  |  |
|  | **Description** | Valid target role description | O | O | O | O | O |  | O |
|  |  | "x" (1 char, below min 2 chars) |  |  |  |  |  | O |  |
|  | **Career Levels Hierarchy** | 3 Levels: Junior (Rank 3), Middle (Rank 2), Senior (Rank 1) | O | O | O |  | O | O | O |
|  |  | 1 Level: Solo Lead (Min boundary) |  |  |  | O |  |  |  |
|  | **Assigned Expert** | David Thompson | O | O | O | O |  | O | O |
|  |  | null / "" (optional in DRAFT/STAGED) |  |  |  |  | O |  |  |
| **Confirm** | **Return** | Optional.of(TargetRole) (updated and persisted) | O |  |  | O | O |  | O |
|  |  | Optional.empty() |  | O |  |  |  |  |  |
|  |  | None (throws exception) |  |  | O |  |  | O |  |
|  | **Exception** | None | O | O |  | O | O |  | O |
|  |  | IllegalArgumentException |  |  | O |  |  | O |  |
|  | **Log message** | None (returns Optional.of(TargetRole)) | O |  |  | O | O |  | O |
|  |  | None (returns Optional.empty() when roleId does not exist) |  | O |  |  |  |  |  |
|  |  | Role title must be between 2 and 128 characters. |  |  | O |  |  |  |  |
|  |  | Role description must be between 2 and 128 characters. |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | B | N | A | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

#### UT-WF02-F12 – updateTargetRole — Configure SENT target role requirements and status

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F12 (Sheet `TC-WF02-F12`) |
| Function Name | updateTargetRole — Configure SENT target role requirements and status |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that updating a SENT target role persists skillTargets, levelCompetencies, and status transitions (SENT/SUBMITTED), returns Optional.empty() if missing, and rejects null roleId or invalid status. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 3 | 3 | 2 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role exists in organization "org-1" in SENT status and is assigned to the domain expert | O |  | O | O | O | O | O | O |
|  |  | Target role does not exist in organization "org-1" |  | O |  |  |  |  |  |  |
|  |  | Competency "COMP-API" and micro-skill "MS-REST-DESIGN" exist in organization "org-1" | O |  | O | O |  |  | O | O |
|  | **roleId** | "role-sent-1" (existing SENT role) | O |  | O | O |  | O | O | O |
|  |  | "role-nonexistent" (not in repository) |  | O |  |  |  |  |  |  |
|  |  | null |  |  |  |  | O |  |  |  |
|  | **status** | "SENT" (save in-progress configuration) | O | O | O | O | O |  | O |  |
|  |  | "SUBMITTED" (submit configured role) |  |  |  |  |  |  |  | O |
|  |  | "UNKNOWN_STATUS" (invalid enum) |  |  |  |  |  | O |  |  |
|  | **skillTargets** | [{"skillId":"MS-REST-DESIGN","level":"Intermediate"}] | O | O | O |  | O | O |  | O |
|  |  | [{"skillId":"MS-REST-DESIGN","level":"Foundation"}] (min boundary) |  |  |  | O |  |  |  |  |
|  |  | [{"skillId":"MS-REST-DESIGN","level":"Advanced"}] (max boundary) |  |  |  |  |  |  | O |  |
|  | **levelCompetencies** | {"LEVEL-02": ["COMP-API"]} | O | O |  | O | O | O | O | O |
|  |  | {"LEVEL-01": ["COMP-API"]} |  |  | O |  |  |  |  |  |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse) (persisted skillTargets & levelCompetencies) | O |  | O | O |  |  | O | O |
|  |  | Optional.empty() |  | O |  |  |  |  |  |  |
|  |  | None (throws exception) |  |  |  |  | O | O |  |  |
|  | **Exception** | None | O | O | O | O |  |  | O | O |
|  |  | NullPointerException |  |  |  |  | O |  |  |  |
|  |  | IllegalArgumentException |  |  |  |  |  | O |  |  |
|  | **Log message** | None (returns Optional.of(TargetRoleResponse) with status SENT) | O |  | O | O |  |  | O |  |
|  |  | None (returns Optional.of(TargetRoleResponse) with status SUBMITTED) |  |  |  |  |  |  |  | O |
|  |  | None (returns Optional.empty() when roleId does not exist) |  | O |  |  |  |  |  |  |
|  |  | id string cannot be null |  |  |  |  | O |  |  |  |
|  |  | No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | N | B | A | A | B | N |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F13 – updateTargetRole — Reject SUBMITTED role with revision feedback validation

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F13 (Sheet `TC-WF02-F13`) |
| Function Name | updateTargetRole — Reject SUBMITTED role with revision feedback validation |
| Class Name | `TargetRoleService` |
| Method Signature | `Optional<TargetRole> updateTargetRole(UpdateTargetRoleCommand command)` |
| Test Class | `TargetRoleServiceTest` |
| Test Requirement | Verify that rejecting a SUBMITTED target role persists rejectionReason when length is within 2-500 characters and throws IllegalArgumentException when below 2 or above 500 characters. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 45 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 1 | 0 | 4 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role exists in organization "org-1" in SUBMITTED status awaiting L&D Manager review | O | O | O | O | O |
|  |  | Target role catalog is available | O | O | O | O | O |
|  | **Feedback Comment** | Please add Docker containerization skill to Level 2 requirements. | O |  |  |  |  |
|  |  | "x" (1 char, below min boundary 2 chars) |  | O |  |  |  |
|  |  | No (Boundary Min 2 char) |  |  | O |  |  |
|  |  | Added Docker containerization to the Level 2 requirements. Containerizing services at this tier standardizes local setup, isolates dependencies, and aligns development environments with staging and production workflows. Let us make sure the requirement clearly covers building images, managing volumes and networks, and running multi-container setups cleanly via Docker Compose so engineers have practical, verifiable skills without adding unnecessary complexity before Level 3. (Boundary Max 500 char) |  |  |  | O |  |
|  | **status & boundary length** | 501 chars feedback (above max boundary 500 chars) |  |  |  |  | O |
|  |  | RoleStatus.REJECTED (valid 2–500 chars or 1 char invalid) | O | O | O | O |  |
| **Confirm** | **Return** | Optional.of(TargetRole) (status = REJECTED, rejectionReason persisted) | O |  | O | O |  |
|  |  | None (throws IllegalArgumentException) |  | O |  |  | O |
|  | **Exception** | IllegalArgumentException |  | O |  |  | O |
|  | **Log message** | None (returns Optional.of(TargetRole) with status REJECTED) | O |  | O | O |  |
|  |  | Revision feedback must be between 2 and 500 characters. |  | O |  |  | O |
|  |  | None |  |  |  |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | B |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

#### UT-WF02-F14 – updateTargetRole — Reconfigure REJECTED target role and resubmit

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F14 (Sheet `TC-WF02-F14`) |
| Function Name | updateTargetRole — Reconfigure REJECTED target role and resubmit |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that reconfiguring a REJECTED target role persists updated skillTargets, levelCompetencies, and status transitions (REJECTED/SUBMITTED), returns Optional.empty() if missing, and rejects null roleId or invalid status. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 3 | 3 | 2 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role exists in organization "org-1" in REJECTED status with L&D revision feedback | O |  | O | O | O | O | O | O |
|  |  | Target role does not exist in organization "org-1" |  | O |  |  |  |  |  |  |
|  |  | Competency "COMP-API" and micro-skill "MS-REST-DESIGN" exist in organization "org-1" | O |  | O | O |  |  | O | O |
|  | **roleId** | "role-rej-1" (existing REJECTED role) | O |  | O | O |  | O | O | O |
|  |  | "role-nonexistent" (not in repository) |  | O |  |  |  |  |  |  |
|  |  | null |  |  |  |  | O |  |  |  |
|  | **status** | "REJECTED" (save partial reconfiguration) | O | O | O | O | O |  | O |  |
|  |  | "SUBMITTED" (resubmit after addressing feedback) |  |  |  |  |  |  |  | O |
|  |  | "UNKNOWN_STATUS" (invalid enum) |  |  |  |  |  | O |  |  |
|  | **skillTargets** | [{"skillId":"MS-REST-DESIGN","level":"Intermediate"}] | O | O | O |  | O | O |  | O |
|  |  | [{"skillId":"MS-REST-DESIGN","level":"Foundation"}] (min boundary) |  |  |  | O |  |  |  |  |
|  |  | [{"skillId":"MS-REST-DESIGN","level":"Advanced"}] (max boundary) |  |  |  |  |  |  | O |  |
|  | **levelCompetencies** | {"LEVEL-02": ["COMP-API"]} | O | O |  | O | O | O | O | O |
|  |  | {"LEVEL-01": ["COMP-API"]} |  |  | O |  |  |  |  |  |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse) (reconfigured and persisted) | O |  | O | O |  |  | O | O |
|  |  | Optional.empty() |  | O |  |  |  |  |  |  |
|  |  | None (throws exception) |  |  |  |  | O | O |  |  |
|  | **Exception** | None | O | O | O | O |  |  | O | O |
|  |  | NullPointerException |  |  |  |  | O |  |  |  |
|  |  | IllegalArgumentException |  |  |  |  |  | O |  |  |
|  | **Log message** | None (returns Optional.of(TargetRoleResponse) with status REJECTED) | O |  | O | O |  |  | O |  |
|  |  | None (returns Optional.of(TargetRoleResponse) with status SUBMITTED) |  |  |  |  |  |  |  | O |
|  |  | None (returns Optional.empty() when roleId does not exist) |  | O |  |  |  |  |  |  |
|  |  | id string cannot be null |  |  |  |  | O |  |  |  |
|  |  | No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | N | B | A | A | B | N |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F15 – updateTargetRole — Publish SUBMITTED target role with per-level guard

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F15 (Sheet `TC-WF02-F15`) |
| Function Name | updateTargetRole — Publish SUBMITTED target role with per-level guard |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that publishing a SUBMITTED target role succeeds when every role level has >=1 competency and >=1 micro-skill, throws IncompleteRoleRequirementsException otherwise, and returns Optional.empty() if missing. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 1 | 4 | 0 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role "DEVOPS-ENG" exists in organization "org-1" in SUBMITTED status | O | O | O | O |  |
|  |  | Target role "ROLE-INVALID" does not exist in organization "org-1" |  |  |  |  | O |
|  | **roleId** | Existing SUBMITTED roleId (DEVOPS-ENG) | O | O | O | O |  |
|  |  | Non-existent roleId (ROLE-INVALID) |  |  |  |  | O |
|  | **levelCompetencies** | All levels have >= 1 competency | O |  | O |  | O |
|  |  | Senior level missing competencies |  | O |  | O |  |
|  | **skillTargets** | All levels have >= 1 micro-skill | O | O |  |  | O |
|  |  | Senior level missing micro-skills (or levels = []) |  |  | O | O |  |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse) (status = PUBLISHED) | O |  |  |  |  |
|  |  | None (throws exception) |  | O | O | O |  |
|  |  | Optional.empty() |  |  |  |  | O |
|  | **Exception** | None | O |  |  |  | O |
|  |  | IncompleteRoleRequirementsException |  | O | O | O |  |
|  | **Log message** | None (returns Optional.of(TargetRoleResponse) with status PUBLISHED) | O |  |  |  |  |
|  |  | Every role level must have at least one competency and one micro-skill before publishing (missing competencies/micro-skills for Senior). |  | O | O | O |  |
|  |  | None (returns Optional.empty() when roleId does not exist) |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

#### UT-WF02-F16 – updateTargetRole — Unpublish PUBLISHED target role

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F16 (Sheet `TC-WF02-F16`) |
| Function Name | updateTargetRole — Unpublish PUBLISHED target role |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that unpublishing a PUBLISHED target role accepts UNPUBLISHED and UNPUBLISH alias, preserves existing learner pathways, returns Optional.empty() when missing, and throws NullPointerException on null roleId. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 1 | 2 | 2 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role "DEVOPS-ENG" exists in organization "org-1" in PUBLISHED status with 0 active learners | O |  | O |  |  |
|  |  | Target role "DEVOPS-ENG" exists in organization "org-1" in PUBLISHED status with 3 active learners |  | O |  |  |  |
|  |  | Target role "ROLE-INVALID" does not exist in organization "org-1" |  |  |  |  | O |
|  | **roleId** | "role-pub-1" (existing PUBLISHED role DEVOPS-ENG) | O | O | O |  |  |
|  |  | null |  |  |  | O |  |
|  |  | "ROLE-INVALID" (not in repository) |  |  |  |  | O |
|  | **status** | "UNPUBLISHED" | O | O |  | O | O |
|  |  | "UNPUBLISH" (accepted backend alias -> UNPUBLISHED) |  |  | O |  |  |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse status=UNPUBLISHED) | O | O | O |  |  |
|  |  | None (throws exception) |  |  |  | O |  |
|  |  | Optional.empty() |  |  |  |  | O |
|  | **Exception** | None | O | O | O |  | O |
|  |  | NullPointerException |  |  |  | O |  |
|  | **Log message** | None (status transitions to UNPUBLISHED; existing learner pathways preserved) | O | O | O |  |  |
|  |  | id string cannot be null |  |  |  | O |  |
|  |  | None (returns Optional.empty() when roleId does not exist) |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

#### UT-WF02-F17 – createTargetRole — Create next version draft from released role

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F17 (Sheet `TC-WF02-F17`) |
| Function Name | createTargetRole — Create next version draft from released role |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `TargetRoleResponse createTargetRole(String organizationId, CreateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that creating a next-version DRAFT target role succeeds when no active revision exists, auto-generates code/defaults version when blank/null, and rejects invalid status, active-draft conflicts (409), or duplicate versions. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 2 | 3 | 1 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Predecessor version "1.0" of "DEVOPS-ENG" is PUBLISHED with no active draft | O |  |  | O |  |  |
|  |  | Predecessor version "1.0" of "DEVOPS-ENG" is UNPUBLISHED with no active draft |  | O |  |  |  |  |
|  |  | An active draft or in-flight revision already exists for "DEVOPS-ENG" |  |  |  |  | O |  |
|  |  | Version "1.0" of "DEVOPS-ENG" already exists in organization "org-1" |  |  |  |  |  | O |
|  | **code** | "DEVOPS-ENG" | O | O |  | O | O | O |
|  |  | "" (blank -> auto-generates ROLE-<NAME>-<HEX>) |  |  | O |  |  |  |
|  | **version** | "1.1" (next version) | O | O |  | O | O |  |
|  |  | null (defaults to "1.0") |  |  | O |  |  |  |
|  |  | "1.0" (duplicate version) |  |  |  |  |  | O |
|  | **status** | "DRAFT" / null (defaults to DRAFT) | O | O | O |  | O | O |
|  |  | "UNKNOWN_STATUS" (invalid enum) |  |  |  | O |  |  |
| **Confirm** | **Return** | TargetRoleResponse (persisted DRAFT with target version) | O | O | O |  |  |  |
|  |  | None (throws exception) |  |  |  | O | O | O |
|  | **Exception** | None | O | O | O |  |  |  |
|  |  | IllegalArgumentException |  |  |  | O |  |  |
|  |  | ResponseStatusException (409 CONFLICT) |  |  |  |  | O |  |
|  |  | DuplicateTargetRoleException |  |  |  |  |  | O |
|  | **Log message** | None (returns saved TargetRoleResponse in DRAFT status) | O | O | O |  |  |  |
|  |  | No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS |  |  |  | O |  |  |
|  |  | An active draft or in-flight revision already exists for role 'DEVOPS-ENG'. Only one active revision is allowed at a time. |  |  |  |  | O |  |
|  |  | Target role with code 'DEVOPS-ENG' already exists in organization 'org-1' |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |

#### UT-WF02-F22 – updateTargetRole — Target Role state transition: DRAFT to SENT

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F22 (Sheet `TC-WF02-F22`) |
| Function Name | updateTargetRole — Target Role state transition: DRAFT to SENT |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that a DRAFT target role transitions to SENT when dispatched to an assigned expert (or remains DRAFT when saved), returns Optional.empty() if missing, and rejects null roleId or invalid status. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 1 | 3 | 1 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role "role-draft-1" exists in organization "org-1" in DRAFT status | O | O |  | O |  |
|  |  | Assigned domain expert "expert-1" exists in organization "org-1" | O | O |  | O |  |
|  |  | Target role "ROLE-INVALID" does not exist in organization "org-1" |  |  |  |  | O |
|  | **roleId** | "role-draft-1" | O | O |  | O |  |
|  |  | null |  |  | O |  |  |
|  |  | "ROLE-INVALID" |  |  |  |  | O |
|  | **status** | "SENT" (dispatch DRAFT role to expert) | O |  | O |  | O |
|  |  | "DRAFT" (save without dispatching) |  | O |  |  |  |
|  |  | "UNKNOWN_STATUS" (invalid enum) |  |  |  | O |  |
|  | **assignedExpertId** | "expert-1" | O | O | O | O | O |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse status=SENT) | O |  |  |  |  |
|  |  | Optional.of(TargetRoleResponse status=DRAFT) |  | O |  |  |  |
|  |  | None (throws exception) |  |  | O | O |  |
|  |  | Optional.empty() |  |  |  |  | O |
|  | **Exception** | None | O | O |  |  | O |
|  |  | NullPointerException |  |  | O |  |  |
|  |  | IllegalArgumentException |  |  |  | O |  |
|  | **Log message** | None (status transitions DRAFT -> SENT) | O |  |  |  |  |
|  |  | None (status remains DRAFT) |  | O |  |  |  |
|  |  | id string cannot be null |  |  | O |  |  |
|  |  | No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS |  |  |  | O |  |
|  |  | None (returns Optional.empty() when roleId does not exist) |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

#### UT-WF02-F23 – updateTargetRole — Target Role state transition: STAGED to SENT

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F23 (Sheet `TC-WF02-F23`) |
| Function Name | updateTargetRole — Target Role state transition: STAGED to SENT |
| Class Name | `OrganizationTargetRoleApplicationService` |
| Method Signature | `Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request)` |
| Test Class | `OrganizationTargetRoleApplicationServiceTest` |
| Test Requirement | Verify that a STAGED target role transitions to SENT when dispatched to an assigned expert (or remains STAGED when saved), returns Optional.empty() if missing, and rejects null roleId or invalid status. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 1 | 3 | 1 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role "role-staged-1" exists in organization "org-1" in STAGED status | O | O |  | O |  |
|  |  | Assigned domain expert "expert-1" exists in organization "org-1" | O | O |  | O |  |
|  |  | Target role "ROLE-INVALID" does not exist in organization "org-1" |  |  |  |  | O |
|  | **roleId** | "role-staged-1" | O | O |  | O |  |
|  |  | null |  |  | O |  |  |
|  |  | "ROLE-INVALID" |  |  |  |  | O |
|  | **status** | "SENT" (dispatch STAGED role to expert) | O |  | O |  | O |
|  |  | "STAGED" (save while remaining STAGED) |  | O |  |  |  |
|  |  | "UNKNOWN_STATUS" (invalid enum) |  |  |  | O |  |
|  | **assignedExpertId** | "expert-1" | O | O | O | O | O |
| **Confirm** | **Return** | Optional.of(TargetRoleResponse status=SENT) | O |  |  |  |  |
|  |  | Optional.of(TargetRoleResponse status=STAGED) |  | O |  |  |  |
|  |  | None (throws exception) |  |  | O | O |  |
|  |  | Optional.empty() |  |  |  |  | O |
|  | **Exception** | None | O | O |  |  | O |
|  |  | NullPointerException |  |  | O |  |  |
|  |  | IllegalArgumentException |  |  |  | O |  |
|  | **Log message** | None (status transitions STAGED -> SENT) | O |  |  |  |  |
|  |  | None (status remains STAGED) |  | O |  |  |  |
|  |  | id string cannot be null |  |  | O |  |  |
|  |  | No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS |  |  |  | O |  |
|  |  | None (returns Optional.empty() when roleId does not exist) |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

# Target Role Flow Index & Detailed Test Case Specifications (Report 5)

This document is the authoritative test specification and cross-reference index for all **22 committed automated test cases** (20 feature tests across 4 feature sheets, 1 end-to-end workflow test, and 1 state transition test) tracked in [`Report5_Test Report(1).xlsx`](../../Report5_Test%20Report(1).xlsx) for the Target Role Authoring, Competency Ontology, and Knowledge Graph workflows.

---

## Committed Test Cases Overview (22 Total Automated Test Cases + 1 NFR Benchmark)

| Test type | Count | Automated in CI | Responsible member(s) | Test Spec Reference |
|:---|:---:|:---:|:---|:---|
| *Feature tests (≥ 3 per feature)* | 20 | 20 | Nguyễn Anh Khôi | [`REQ-WF02-report5-flow.spec.ts`](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts) |
| *End-to-end workflow test (≥ 1)* | 1 | 1 | Nguyễn Anh Khôi | [`REQ-WF02-e2e-workflow.spec.ts`](../../frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts) |
| *State transition tests (≥ 1 per transition)* | 1 | 1 | Nguyễn Anh Khôi | [`REQ-WF02-state-transitions.spec.ts`](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts) |
| *Non-Functional Requirement (NFR-P02 Performance)* | 1 (4 queries × 10 runs) | 1 | Nguyễn Anh Khôi | [`GraphQueryPerformanceBenchmarkTest.java`](../../backend/src/test/java/com/adaptlearngraph/repository/GraphQueryPerformanceBenchmarkTest.java) |
| **Total for this workflow** | **23** | **23** | **Nguyễn Anh Khôi** | **All 23 automated and verified** |

---

## 1. Quick Navigation: The 20 Feature Test Cases (Report 5)

| No | Feature / Function Group | Excel Sheet Name | Test Case ID | Test Case Title | Primary Actor & URL Route |
|:--:|:---|:---|:---:|:---|:---|
| **1** | **Competencies Management** | `Competencies management` | `TC-WF02-F01`<br>`TC-WF02-F02`<br>`TC-WF02-F03`<br>`TC-WF02-F04` | • Verify creating a competency successfully with valid required fields<br>• Verify editing a competency successfully with valid required fields<br>• Verify searching competencies by keyword in the Competency page<br>• Verify deleting a competency with deletion integrity rules | Domain Expert<br>`/workspace/{slug}/expert/ontology` |
| **2** | **Micro-Skills Management** | `Micro-skills management` | `TC-WF02-F05`<br>`TC-WF02-F06`<br>`TC-WF02-F07`<br>`TC-WF02-F08` | • Verify creating a micro-skill with parent competency<br>• Verify updating a micro-skill with parent competency<br>• Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles<br>• Verify searching micro-skills by keyword in the Micro-Skill page | Domain Expert<br>`/workspace/{slug}/expert/ontology` |
| **3** | **Skill Prerequisites Management** | `Micro-skills management` | `TC-WF02-F09` | • Verify creating directed skill prerequisite edge with required knowledge levels | Domain Expert<br>`/workspace/{slug}/expert/ontology` |
| **4** | **Role Management (Create & Edit)** | `Target roles management` | `TC-WF02-F10`<br>`TC-WF02-F11` | • Verify L&D Manager creates Role and assigns Domain Expert<br>• Verify L&D Manager edits existing Role with the DRAFT/STAGED status | L&D Manager<br>`/workspace/{slug}/ld-manager/roles` |
| **5** | **Role Configuration & Review Loop** | `Target roles management` | `TC-WF02-F12`<br>`TC-WF02-F13`<br>`TC-WF02-F14` | • Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level<br>• Verify L&D Manager review with revision feedback<br>• Verify Expert reconfigures Role with the REJECTED status | Domain Expert & L&D Manager<br>`/workspace/{slug}/expert/roles`<br>`/workspace/{slug}/ld-manager/roles` |
| **6** | **Role Publication, Unpublish & Versioning** | `Target roles management` | `TC-WF02-F15`<br>`TC-WF02-F16`<br>`TC-WF02-F17` | • Verify L&D Manager publishes approved role<br>• Verify L&D Manager unpublishes approved role<br>• Verify L&D Manager and Domain Expert can create successor/next version draft of PUBLISHED/UNPUBLISHED role | L&D Manager & Domain Expert<br>`/workspace/{slug}/ld-manager/roles`<br>`/workspace/{slug}/expert/roles` |
| **7** | **Interact Knowledge Graph** | `Ontology Graph` | `TC-WF02-F18`<br>`TC-WF02-F19`<br>`TC-WF02-F20` | • Verify viewing graph with existing competencies and micro-skills<br>• Verify linking two micro-skills with directed prerequisite relationship on canvas<br>• Verify linking competency with micro-skill on canvas | Domain Expert<br>`/workspace/{slug}/expert/ontology` |
| **8** | **End-to-End Target Role Lifecycle** | `WF-02` ([`Report5_Test Report(1).xlsx`](../../Report5_Test%20Report(1).xlsx)) | `TC-WF02-F21` (`TC-WF02-E2E01`) | • End-to-End Target Role flow from Create Target Role to Publish Target Role | L&D Manager, Expert, Employee<br>`/ld-manager/roles`, `/expert/roles`, `/employee/target-roles` |
| **9** | **Target Role Lifecycle State Transitions** | `WF-02` ([`Report5_Test Report(1).xlsx`](../../Report5_Test%20Report(1).xlsx)) | `TC-WF02-F22`–`TC-WF02-F30` (`TC-WF02-ST01`) | • `F22`: `DRAFT → DRAFT`<br>• `F23`: `DRAFT → SENT`<br>• `F24`: `STAGED → SENT`<br>• `F25`: `SENT → SUBMITTED`<br>• `F26`: `SUBMITTED → REJECTED`<br>• `F27`: `REJECTED → SUBMITTED`<br>• `F28`: `SUBMITTED → PUBLISHED`<br>• `F29`: `PUBLISHED → UNPUBLISHED`<br>• `F30`: `PUBLISHED/UNPUBLISHED → DRAFT` | L&D Manager, Expert, Employee<br>`/ld-manager/roles`, `/expert/roles`, `/employee/target-roles` |

---

## 2. Test Environment & Actor Personas

Tests execute against the running Docker Compose environment (`compose.dev.yml`) using the seeded workspace `TechNova Cognitive Labs` (workspace slug: `workspace-development`):

| Persona | Sign-in Account | Default Password | Workspace Permissions |
|:---|:---|:---|:---|
| **L&D Manager** | `manager@technova.com` | `Password123!` | Create role drafts, department scoping, review loop, approve/publish/unpublish roles, manage competency ontology. |
| **Domain Expert** | `expert@technova.com` | `Password123!` | Configure assigned roles, map micro-skills & required mastery levels, submit for review, author competencies, interact with Knowledge Graph. |
| **Employee** | `employee@technova.com` | `Password123!` | Browse published target roles matching department, view required skills & progressive levels, select target role for diagnostic learning. |

---

## 3. Detailed Test Case Specifications

`
================================================================================
FEATURE 1: COMPETENCIES MANAGEMENT
Sheet Name: Competencies management
Target Portal: /workspace/{slug}/expert/ontology (Competencies Tab)
================================================================================
`

### TC-WF02-F01: Verify creating a competency successfully with valid required fields
- **Test Case ID:** TC-WF02-F01
- **Feature / Function:** Competencies Management
- **Excel Sheet:** Competencies management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as Expert.
  2. Organization workspace is active.
- **Step-by-Step Procedure:**
  1. Log in as Domain Expert.
  2. Navigate to "Competencies" tab on Ontology page.
  3. Click "Create", enter Code, Name, Description.
  4. Click "Create Competency" submit button.
- **Expected Results:**
  1. Modal closes and success toast "Competency Created" ("Registered {code}...") appears.
  2. The new competency appears in the catalog with code, name, and department/job position.
  3. Edit modal saves updates and displays success toast "Competency Updated".
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (isCompetencyModalOpen, handleSaveCompetency)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F02: Verify editing a competency successfully with valid required fields
- **Test Case ID:** TC-WF02-F02
- **Feature / Function:** Competencies Management
- **Excel Sheet:** Competencies management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Edit Competency modal is open.
  2. At least one competency already exists in database.
- **Step-by-Step Procedure:**
  1. Log in as Domain Expert.
  2. Navigate to "Competencies" tab on Ontology page.
  3. Click "Edit" on existing competency, enter Code, Name, Description.
  4. Click "Save Competency" submit button.
- **Expected Results:**
  1. Modal closes and success toast "Competency Updated" appears.
  2. The newly updated competency appears in the catalog with code, name, and department/job position.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (handleSaveCompetency)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F03: Verify searching competencies by keyword in the Competency page
- **Test Case ID:** TC-WF02-F03
- **Feature / Function:** Competencies Management
- **Excel Sheet:** Competencies management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Multiple competencies exist in the catalog.
- **Step-by-Step Procedure:**
  1. Navigate to Competencies Page.
  2. In the search input, type a keyword in the searchbar.
  3. Inspect filtered results list.
  4. Click on a competency row or "View Details" to open competency overview.
- **Expected Results:**
  1. Table dynamically filters and displays only matching competencies.
  2. Details modal opens displaying full description, department/job position metadata, and "MEMBER MICRO-SKILLS" list.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (compSearchQuery, viewingCompetency)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F04: Verify deleting a competency with deletion integrity rules
- **Test Case ID:** TC-WF02-F04
- **Feature / Function:** Competencies Management
- **Excel Sheet:** Competencies management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as Expert.
  2. Test competencies (isolated and linked) exist.
- **Step-by-Step Procedure:**
  1. Select an unused/isolated competency and click "Delete".
  2. Confirm deletion in prompt -> competency is removed.
  3. Select a competency that has active child micro-skills assigned and attempt to delete.
- **Expected Results:**
  1. Isolated unused competency is deleted cleanly from catalog and Neo4j graph with toast "Competency Deleted" ("Successfully removed {code}").
  2. Competency with active micro-skills will be blocked and show an error toast "Cannot Delete Competency".
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (handleDeleteCompetency) & CompetencyService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

`
================================================================================
FEATURE 2: MICRO-SKILLS & SKILL PREREQUISITES MANAGEMENT
Sheet Name: Micro-skills management
Target Portal: /workspace/{slug}/expert/ontology (Micro-skills & Skill Prerequisites Tabs)
================================================================================
`

### TC-WF02-F05: Verify creating a micro-skill with parent competency
- **Test Case ID:** TC-WF02-F05
- **Feature / Function:** Micro-Skills Management
- **Excel Sheet:** Micro-skills management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as Expert.
  2. At least one Competency exists.
- **Step-by-Step Procedure:**
  1. Log in as Domain Expert and open Micro-skill tab.
  2. Click "+ Create Micro-skill", enter Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.
  3. Click "Create Micro-skill".
- **Expected Results:**
  1. Modal closes and success toast "Micro-skill Created" ("Registered {code}") appears.
  2. The new skill appears with ACTIVE badge under selected competency.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (handleSaveSkill) & MicroSkillService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F06: Verify updating a micro-skill with parent competency
- **Test Case ID:** TC-WF02-F06
- **Feature / Function:** Micro-Skills Management
- **Excel Sheet:** Micro-skills management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Edit Micro-skill modal is open.
  2. A Micro-skill already exists in catalog.
- **Step-by-Step Procedure:**
  1. Log in as Domain Expert and open Micro-skill tab.
  2. Click "Edit" on an existing micro-skill, modify Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.
  3. Click "Save Micro-skill".
- **Expected Results:**
  1. Modal closes and success toast "Micro-skill Updated" ("Saved changes to {code}") appears.
  2. The newly updated skill appears with ACTIVE badge under selected competency.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (handleSaveSkill) & MicroSkillService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F07: Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles
- **Test Case ID:** TC-WF02-F07
- **Feature / Function:** Micro-Skills Management
- **Excel Sheet:** Micro-skills management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. One unassigned skill and one assigned skill exist in organization.
- **Step-by-Step Procedure:**
  1. Identify an unassigned micro-skill and confirm deletion -> deletion succeeds.
  2. Identify a micro-skill actively mapped to a Target Role level and attempt deletion.
- **Expected Results:**
  1. Unassigned skill is deleted from ontology catalog with toast "Micro-skill Deleted" ("Successfully deleted {code}").
  2. In-use skill deletion is blocked with destructive toast "Cannot Delete Micro-skill": "Cannot delete micro-skill {code} because it is currently referenced by {n} active role requirements, prerequisites, or module outcomes."
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (handleDeleteSkill) & MicroSkillService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F08: Verify searching micro-skills by keyword in the Micro-Skill page
- **Test Case ID:** TC-WF02-F08
- **Feature / Function:** Micro-Skills Management
- **Excel Sheet:** Micro-skills management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Multiple micro-skills exist in the catalog.
- **Step-by-Step Procedure:**
  1. Navigate to Micro-Skill Page.
  2. In the search input, type a keyword in searchbar.
  3. Inspect filtered results list.
  4. Click on a micro-skill row or "View Details" to open micro-skill overview.
- **Expected Results:**
  1. Table dynamically filters and displays only matching micro-skills.
  2. Details modal opens displaying full information.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (skillSearchQuery, selectedCompFilter, viewingSkill)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F09: Verify creating directed skill prerequisite edge with required knowledge levels
- **Test Case ID:** TC-WF02-F09
- **Feature / Function:** Skill Prerequisites Management
- **Excel Sheet:** Micro-skills management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Both source and target skills exist and are distinct.
- **Step-by-Step Procedure:**
  1. Navigate to "Prerequisites" tab/section.
  2. Click "+ Add Prerequisite".
  3. Select Dependent/Source Skill and Prerequisite/Target Skill.
  4. Click "Save Prerequisite".
- **Expected Results:**
  1. Modal closes and success toast "Prerequisite Edge Created" appears.
  2. Directed relationship `[:HAS_SKILL_PREREQUISITE]` is stored in Neo4j.
  3. Edge appears in prerequisites list and in interactive knowledge graph.
- **Source / UI Implementation:** CompetencyOntologyPage.tsx (Prerequisites tab) & PrerequisiteService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

`
================================================================================
FEATURE 3: TARGET ROLES MANAGEMENT
Sheet Name: Target roles management
Target Portal: /workspace/{slug}/ld-manager/roles & /workspace/{slug}/expert/roles
================================================================================
`

### TC-WF02-F10: Verify L&D Manager creates Role and assigns Domain Expert
- **Test Case ID:** TC-WF02-F10
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as L&D Manager.
  2. L&D Manager's Job Position, Department, and Expert account exist.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and navigate to Roles.
  2. Click "Create" to open the Role creation modal.
  3. Enter Role Code, Role Title, and define Levels with durations and descriptions.
  4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged).
- **Expected Results:**
  1. Role is created in DRAFT / STAGED with defined level hierarchy.
  2. Dispatched role (SENT) appears in the assigned Expert's queue.
- **Source / UI Implementation:** TargetRolesPage.tsx & OrganizationTargetRoleApplicationService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F11: Verify L&D Manager edits existing Role with the DRAFT/STAGED status
- **Test Case ID:** TC-WF02-F11
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as L&D Manager.
  2. L&D Manager's Job Position, Department, and Expert account exist.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and navigate to Roles.
  2. Click "Edit" to open the Role edit modal.
  3. Modify Role Code, Role Title, and define Levels with durations, descriptions.
  4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged).
- **Expected Results:**
  1. Role is modified and keeps the status DRAFT / STAGED with defined level hierarchy.
  2. Dispatched role (SENT) appears in the assigned Expert's queue.
- **Source / UI Implementation:** TargetRolesPage.tsx & OrganizationTargetRoleApplicationService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F12: Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level
- **Test Case ID:** TC-WF02-F12
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target role is dispatched to the Expert in `SENT` status.
- **Step-by-Step Procedure:**
  1. Log in as assigned Expert and open assigned role in SENT status.
  2. Select a level tab.
  3. Add Competencies and micro-skills.
  4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.
  5. Click "Save Draft" / "Submit To L&D Manager".
- **Expected Results:**
  1. Adding a competency succeeds for the level; micro-skills are mapped to the specific level.
  2. Clicking "Save Draft" persists configuration and shows toast "Draft Saved" ("Draft configuration for {title} (v{version}) saved successfully.").
  3. Clicking "Submit To L&D Manager" persists configuration and shows toast "Configuration Submitted to L&D Manager".
- **Source / UI Implementation:** ExpertAssignedRolesPage.tsx (handleSaveDraft, handleSubmitToManager)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F13: Verify L&D Manager review with revision feedback
- **Test Case ID:** TC-WF02-F13
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target role is submitted by Expert.
- **Step-by-Step Procedure:**
  1. Expert clicks "Submit to L&D Manager" -> role transitions to SUBMITTED.
  2. L&D Manager opens View Details, clicks "Return for Revision", enters feedback, and clicks "Confirm Return".
  3. Role status transitions to REJECTED.
- **Expected Results:**
  1. Expert submission shows toast "Configuration Submitted to L&D Manager".
  2. Returning without valid feedback (2–500 chars) triggers validation error toast.
- **Source / UI Implementation:** TargetRolesPage.tsx (handleConfirmManagerRejection) & TargetRoleService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F14: Verify Expert reconfigures Role with the REJECTED status
- **Test Case ID:** TC-WF02-F14
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Expert is on the Role Configuration screen with a REJECTED role.
- **Step-by-Step Procedure:**
  1. Log in as assigned Expert and open assigned role in REJECTED status with revision reason.
  2. Select a level tab.
  3. Add Competencies and micro-skills based on revision reason.
  4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.
  5. Click "Save Draft" or "Re-submit to L&D Manager".
- **Expected Results:**
  1. Role is modified and keeps the status REJECTED with defined level hierarchy when saved as draft.
  2. Re-submitted role (SUBMITTED) appears in the L&D Manager and Expert queues.
- **Source / UI Implementation:** ExpertAssignedRolesPage.tsx & TargetRoleLifecycleTest.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F15: Verify L&D Manager publishes approved role
- **Test Case ID:** TC-WF02-F15
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Role is fully configured in SUBMITTED status.
- **Step-by-Step Procedure:**
  1. L&D Manager opens View Details on a SUBMITTED role and clicks "Approve & Publish".
  2. Role transitions to PUBLISHED; direct editing is locked (immutable).
- **Expected Results:**
  1. Role publishes with toast "Target Role published" and status badge PUBLISHED (requires every level to have at least one competency and one micro-skill).
  2. Published role cannot be directly edited.
- **Source / UI Implementation:** TargetRolesPage.tsx (handleApproveAndPublishRole) & OrganizationTargetRoleApplicationService.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F16: Verify L&D Manager unpublishes approved role
- **Test Case ID:** TC-WF02-F16
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. A target role is in PUBLISHED status.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and click "Unpublish Target Role" on a published role -> confirm dialog (with active-learner warning if learners are in progress) -> role transitions to UNPUBLISHED.
  2. Log in as Domain Expert and inspect the same role -> see role as "UNPUBLISHED".
- **Expected Results:**
  1. L&D Manager unpublishes the role with toast "Target Role Unpublished" (other learners no longer see it in catalog; active learners keep their existing pathways).
  2. Expert sees the role with the status UNPUBLISHED.
- **Source / UI Implementation:** TargetRolesPage.tsx (handleUnpublishRole) & OrganizationTargetRoleController.java
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F17: Verify L&D Manager and Domain Expert can create predecessor / next version draft of PUBLISHED/UNPUBLISHED role
- **Test Case ID:** TC-WF02-F17
- **Feature / Function:** Role Management
- **Excel Sheet:** Target roles management ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. A target role is in PUBLISHED/UNPUBLISHED status.
- **Step-by-Step Procedure:**
  1. Log in as Domain Expert or L&D Manager.
  2. Click "Create Next Version Draft" on the published/unpublished role row to spawn v1.1.
- **Expected Results:**
  1. Clicking "Create Next Version Draft" creates v1.1 in DRAFT with toast "Successor Draft Created" / "Next Version Draft Created" while previous version keeps its status.
  2. Successor drafts can be created from PUBLISHED/UNPUBLISHED roles for future revisions.
  3. New draft inherits all previous levels, competencies, and skills in DRAFT status.
- **Source / UI Implementation:** TargetRolesPage.tsx & ExpertAssignedRolesPage.tsx (handleCreateSuccessorDraft)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

`
================================================================================
FEATURE 4: ONTOLOGY GRAPH
Sheet Name: Ontology Graph
Target Portal: /workspace/{slug}/expert/ontology (Explore Graph Tab)
================================================================================
`

### TC-WF02-F18: Verify viewing graph with existing competencies and micro-skills
- **Test Case ID:** TC-WF02-F18
- **Feature / Function:** Interact Knowledge Graph
- **Excel Sheet:** Ontology Graph ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target role with linked competencies and skills exists in Neo4j.
- **Step-by-Step Procedure:**
  1. Log in as Expert and open "Explore Graph" tab on Ontology page.
  2. Drag and drop a Target Role node onto the "Interactive Ontology Playground" canvas.
  3. Click "Neighbors" button to expand connected nodes.
  4. Use Zoom In, Zoom Out, and "Fit to Viewport" controls.
- **Expected Results:**
  1. Canvas ("Interactive Ontology Playground") initializes cleanly with action toolbar.
  2. Expanding neighbors shows toast "Neighbors Expanded" (or "All Neighbors Already Visible") and renders Levels, Competencies, and Micro-skills.
  3. Directed edges (`[:REQUIRES_SKILL]`, `[:HAS_LEVEL]`) render with distinctive color-coded markers.
- **Source / UI Implementation:** OntologyGraphPlayground.tsx (vis-network initialization)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F19: Verify linking two micro-skills with directed prerequisite relationship on canvas
- **Test Case ID:** TC-WF02-F19
- **Feature / Function:** Interact Knowledge Graph
- **Excel Sheet:** Ontology Graph ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Two unlinked micro-skills are placed on the canvas.
- **Step-by-Step Procedure:**
  1. Place two unlinked micro-skills on canvas.
  2. Select source skill, click "Connect", and click target skill.
  3. Select relationship type (`HAS_SKILL_PREREQUISITE`) and confirm.
- **Expected Results:**
  1. A directed arrow edge appears between the two nodes with label `HAS_SKILL_PREREQUISITE` and toast "Prerequisite Saved".
  2. Attempting a self-loop shows toast "Self-Loop Disallowed" ("A node cannot form a prerequisite or membership relationship with itself.").
  3. Neo4j graph database is updated immediately with the new directed edge.
- **Source / UI Implementation:** OntologyGraphPlayground.tsx (edge linking `[:HAS_SKILL_PREREQUISITE]`)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

### TC-WF02-F20: Verify linking competency with micro-skill
- **Test Case ID:** TC-WF02-F20
- **Feature / Function:** Interact Knowledge Graph
- **Excel Sheet:** Ontology Graph ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Unlinked competency and micro-skill are placed on the canvas.
- **Step-by-Step Procedure:**
  1. Place unlinked competency and micro-skill on canvas.
  2. Select competency, click "Connect", and click micro-skill.
  3. Select relationship type (`HAS_SKILL`) and confirm.
- **Expected Results:**
  1. A directed arrow edge appears between the two nodes with label `HAS_SKILL` and toast "Relations Saved".
  2. Neo4j graph database is updated immediately with the new directed edge.
- **Source / UI Implementation:** OntologyGraphPlayground.tsx (edge linking Competency -> Micro-skill)
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-report5-flow.spec.ts](../../frontend/system-tests/REQ-WF02-report5-flow.spec.ts)

---

`
================================================================================
FEATURE 5: WF-02 END-TO-END & TARGET ROLE STATE TRANSITIONS
Sheet Name: WF-02 (Report5_Test Report(1).xlsx)
Target Portals: /workspace/{slug}/ld-manager/roles, /workspace/{slug}/expert/roles, /workspace/{slug}/employee/target-roles
================================================================================
`

### TC-WF02-F21: Verify end-to-end Target Role workflow from creation to publication (E2E)
- **Test Case ID:** TC-WF02-F21
- **Test Type:** End-to-End Workflow Test
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Active organization with Department, Job Position, Competencies, and Micro-skills.
  2. Active L&D Manager, Domain Expert, and Employee accounts.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and navigate to Roles (`/workspace/{slug}/ld-manager/roles`).
  2. Click "Create", enter valid Role Code, Role Title (`2–128` chars), Description (`2–128` chars), select Department Job Position, define Levels with durations, assign a Domain Expert, and click "Create & Send to Expert".
  3. Log in as the assigned Domain Expert, open Roles (`/workspace/{slug}/expert/roles`), and open the assigned role in `SENT` status.
  4. For each role level, map at least one Competency and at least one Micro-skill with Required Knowledge Level (`Foundation`, `Intermediate`, or `Advanced`), then click "Submit to L&D Manager".
  5. Log in as L&D Manager, open View Details on the `SUBMITTED` role, verify all levels have competencies and micro-skills, and click "Approve & Publish".
  6. Log in as Employee and open Target Roles catalog to confirm the published role is visible.
- **Expected Results:**
  1. Role is created and dispatched in `SENT` status to the assigned Domain Expert.
  2. Expert saves and submits complete per-level competencies and micro-skills with toast "Configuration Submitted to L&D Manager"; status transitions to `SUBMITTED`.
  3. L&D Manager approves and publishes with toast "Target Role published"; status becomes `PUBLISHED` and direct editing is locked.
  4. Employee sees the `PUBLISHED` role in their catalog.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts](../../frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts)

---

### TC-WF02-F22: Verify Target Role state transition: DRAFT to DRAFT
- **Test Case ID:** TC-WF02-F22
- **Test Type:** Main Entity State Transition Test (`DRAFT -> DRAFT`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. User is authenticated as L&D Manager.
  2. Department Job Position exists.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and open Roles.
  2. Click "Create", enter Role Code, Role Title (`2–128` chars), Description (`2–128` chars), Job Position, and Levels, then save as `DRAFT` (without dispatching to Expert).
  3. Click "Edit" on the `DRAFT` role, update Role Title/Description or Levels, and save as `DRAFT` again.
- **Expected Results:**
  1. Role is saved with status `DRAFT`.
  2. Editing and saving keeps status as `DRAFT` and persists updated fields without sending to Expert or exposing to Employees.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F23: Verify Target Role state transition: DRAFT to SENT
- **Test Case ID:** TC-WF02-F23
- **Test Type:** Main Entity State Transition Test (`DRAFT -> SENT`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. A Target Role exists in `DRAFT` status.
  2. An eligible Domain Expert account exists.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and locate a Target Role in `DRAFT` status.
  2. Click "Edit" (or dispatch action), select an eligible Domain Expert, and click "Send to Expert".
  3. Log in as the assigned Domain Expert and open Roles.
- **Expected Results:**
  1. Role status transitions from `DRAFT` to `SENT`.
  2. Role appears in the assigned Domain Expert's queue ready for competency and micro-skill configuration.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F24: Verify Target Role state transition: STAGED to SENT
- **Test Case ID:** TC-WF02-F24
- **Test Type:** Main Entity State Transition Test (`STAGED -> SENT`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. A Target Role exists in `STAGED` status.
  2. An eligible Domain Expert account exists.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and locate a Target Role in `STAGED` status.
  2. Click "Edit", assign an eligible Domain Expert, and click "Send to Expert".
  3. Log in as the assigned Domain Expert and verify role visibility.
- **Expected Results:**
  1. Role status transitions from `STAGED` to `SENT`.
  2. Assigned Domain Expert sees the role in `SENT` status and can begin configuring role requirements.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F25: Verify Target Role state transition: SENT to SUBMITTED
- **Test Case ID:** TC-WF02-F25
- **Test Type:** Main Entity State Transition Test (`SENT -> SUBMITTED`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is assigned to the Expert in `SENT` status.
  2. Competencies and micro-skills exist in the catalog.
- **Step-by-Step Procedure:**
  1. Log in as assigned Domain Expert and open a Target Role in `SENT` status.
  2. For every role level, map at least one Competency and at least one Micro-skill with Required Knowledge Level (`Foundation`, `Intermediate`, `Advanced`).
  3. Click "Submit to L&D Manager".
- **Expected Results:**
  1. Configuration persists and toast "Configuration Submitted to L&D Manager" appears.
  2. Role status transitions from `SENT` to `SUBMITTED` and appears in L&D Manager's review queue.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F26: Verify Target Role state transition: SUBMITTED to REJECTED
- **Test Case ID:** TC-WF02-F26
- **Test Type:** Main Entity State Transition Test (`SUBMITTED -> REJECTED`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is in `SUBMITTED` status awaiting L&D Manager review.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and open View Details on a Target Role in `SUBMITTED` status.
  2. Click "Return for Revision".
  3. Enter actionable revision feedback (`2–500` chars) and click "Confirm Return".
- **Expected Results:**
  1. Role status transitions from `SUBMITTED` to `REJECTED`.
  2. Revision feedback is stored and displayed as a feedback banner when the assigned Expert opens the role.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F27: Verify Target Role state transition: REJECTED to SUBMITTED
- **Test Case ID:** TC-WF02-F27
- **Test Type:** Main Entity State Transition Test (`REJECTED -> SUBMITTED`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is in `REJECTED` status with revision feedback from L&D Manager.
- **Step-by-Step Procedure:**
  1. Log in as assigned Domain Expert and open the Target Role in `REJECTED` status.
  2. Review the L&D Manager's revision feedback banner.
  3. Update Competencies, Micro-skills, or Required Knowledge Levels as requested.
  4. Click "Re-submit to L&D Manager".
- **Expected Results:**
  1. Updated configuration is saved and toast "Configuration Submitted to L&D Manager" appears.
  2. Role status transitions from `REJECTED` back to `SUBMITTED` for L&D Manager re-review.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F28: Verify Target Role state transition: SUBMITTED to PUBLISHED
- **Test Case ID:** TC-WF02-F28
- **Test Type:** Main Entity State Transition Test (`SUBMITTED -> PUBLISHED`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is in `SUBMITTED` status with at least one competency and one micro-skill per level.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and open View Details on a fully configured Target Role in `SUBMITTED` status.
  2. Verify every role level has at least one Competency and one Micro-skill (learning modules and question bank may still be empty).
  3. Click "Approve & Publish".
- **Expected Results:**
  1. Role status transitions from `SUBMITTED` to `PUBLISHED` with toast "Target Role published".
  2. Direct editing of the published role is locked (immutable) and the role becomes visible in the Employee catalog.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F29: Verify Target Role state transition: PUBLISHED to UNPUBLISHED
- **Test Case ID:** TC-WF02-F29
- **Test Type:** Main Entity State Transition Test (`PUBLISHED -> UNPUBLISHED`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is in `PUBLISHED` status.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager and click "Unpublish Target Role" on a `PUBLISHED` role.
  2. Review the confirmation dialog (including active-learner warning if employees are currently in progress) and click "Unpublish Target Role".
  3. Verify role visibility for new/other Employees vs. active learners.
- **Expected Results:**
  1. Role status transitions from `PUBLISHED` to `UNPUBLISHED` with toast "Target Role Unpublished".
  2. Other/new employees can no longer see the role in their catalog, while active learners already in progress retain access to their existing pathways.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

### TC-WF02-F30: Verify Target Role state transition: PUBLISHED/UNPUBLISHED to DRAFT
- **Test Case ID:** TC-WF02-F30
- **Test Type:** Main Entity State Transition Test (`PUBLISHED / UNPUBLISHED -> DRAFT`)
- **Excel Sheet:** WF-02 ([Report5_Test Report(1).xlsx](../../Report5_Test%20Report(1).xlsx))
- **Pre-conditions:**
  1. Target Role is in `PUBLISHED` or `UNPUBLISHED` status with no active successor draft.
- **Step-by-Step Procedure:**
  1. Log in as L&D Manager or Domain Expert and locate a Target Role in `PUBLISHED` or `UNPUBLISHED` status (e.g. `v1.0`).
  2. Click "Create Next Version Draft".
  3. Inspect the newly spawned successor version (e.g. `v1.1`) and the original version (`v1.0`).
- **Expected Results:**
  1. A new successor version (`v1.1`) is created in `DRAFT` status inheriting all levels, competencies, and micro-skills with toast "Successor Draft Created" / "Next Version Draft Created".
  2. The original `v1.0` role retains its `PUBLISHED`/`UNPUBLISHED` status; attempting to spawn a second concurrent active draft is blocked.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

```
================================================================================
END-TO-END WORKFLOW & STATE TRANSITION SUITE (COMMITTED CAPSTONE TEST CASES)
Based on SWP490_R2_BM04_Review2_Commitment_1(1).docx (Tables 11, 12, 13)
================================================================================
```

### TC-WF02-E2E01: End-to-End Target Role Lifecycle with Neo4j Target Role and Graph Inspection (Capstone Demo Scenario DS-02a)
- **Test Case ID:** `TC-WF02-E2E01`
- **Scenario Reference:** `DS-02a` | Type: `Main` (End-to-End Role Authoring, Assignment, Configuration, Graph Inspection, and Publication Lifecycle)
- **Document Reference:** `SWP490_R2_BM04_Review2_Commitment_1(1).docx` (Table 11: Demo Scenario DS-02a; Table 12: WF-02 Committed Test Cases)
- **Excel Reference:** `Target roles management` ([`Report5_Test Report(1).xlsx`](../../Report5_Test%20Report(1).xlsx))
- **Test Type:** End-to-End Workflow Test (Capstone Evaluation Live Script)
- **Responsible Member / Presenter:** Nguyễn Anh Khôi
- **Primary Actors:** L&D Manager (`manager@technova.com`), Domain Expert (`expert@technova.com`), Employee (`employee@technova.com`)
- **Target Portals:**
  - L&D Manager Target Roles (`/workspace/{slug}/ld-manager/target-roles`)
  - Expert Assigned Target Roles (`/workspace/{slug}/expert/roles`)
  - Expert Ontology & Explore Graph (`/workspace/{slug}/expert/ontology`)
  - Employee Upskilling Catalog (`/workspace/{slug}/employee/target-roles`)

#### BM04 Committed Scenario Specification (Table 11: DS-02a)
> **Scenario ID:** DS-02a  
> **Type:** Main  
> **Preconditions and data:**  
> Existing organization for use.  
> User accounts for L&D Manager, Expert, and Employee are active in the organization workspace. Organization admin imports target roles when onboarding for use.  
> **Main steps:**  
> 1. L&D Manager assigns an eligible Expert, and dispatches.  
> 2. Expert imports competencies, micro-skills and their relationships through import functions.  
> 3. Expert modifies the relationships by reverse prerequisites, delete prerequisites, add prerequisites through explore graph.  
> 4. Expert opens the assigned role, sets competencies and micro-skill with knowledge level across target role levels, and submits to Manager.  
> 5. L&D Manager reviews submitted specifications, approves, and publishes the role.  
> **Expected result:**  
> End-to-end role authoring, assignment, configuration, and publication lifecycle completes successfully. Knowledge Graph dynamically renders updated entities.  
> **Presenter:** Nguyễn Anh Khôi

#### Detailed Step-by-Step Procedure & Test Execution Details
1. **Pre-condition Setup (Onboarding & User Accounts):**
   - Active organization: `TechNova Cognitive Labs` (workspace slug: `workspace-development`).
   - Active user accounts: L&D Manager (`manager@technova.com`), Domain Expert (`expert@technova.com`), Employee (`employee@technova.com`).
   - Organization admin has imported initial target roles (e.g. `Java Backend Developer` / `Application Developer`) during onboarding via Excel workbook (`01_Org_Structure_Brightpath.xlsx`).
2. **Step 1 — L&D Manager assigns an eligible Expert, and dispatches:**
   - Log in as L&D Manager (`manager@technova.com`) and navigate to `/workspace/workspace-development/ld-manager/target-roles`.
   - Locate the target role in `DRAFT` status (or create/dispatch `ROLE-NEO4J-xxxx` aligned with Job Position `15-1252.00 Software Developers` with levels Senior, Middle, Junior, and Fresher).
   - Assign an eligible Domain Expert (`Dr. Sarah Chen` / `expert@technova.com`) and click `Create & Send to Expert` (or dispatch assigned role).
   - Role status initializes in `DRAFT` / `SENT` synchronized across L&D Manager and Expert catalogs.
   - L&D Manager clicks `View Architecture Graph` (Knowledge Graph icon) on the target role row to inspect role root, progressive levels, and baseline nodes on the interactive SVG canvas.
3. **Step 2 — Expert imports competencies, micro-skills and their relationships through import functions:**
   - Log in as Domain Expert (`expert@technova.com`) and open `/workspace/workspace-development/expert/ontology`.
   - On the ontology toolbar, click the unified `Import` button.
   - Upload the Excel workbook containing domain competencies, micro-skills, and their parent groupings.
   - Confirm import: entities and graph relationships persist immediately to PostgreSQL and Neo4j.
4. **Step 3 — Expert modifies the relationships by reverse prerequisites, delete prerequisites, add prerequisites through explore graph:**
   - In Ontology Explorer, switch to the `Explore Graph` tab (`vis-network` interactive canvas).
   - Drag micro-skill and competency nodes onto canvas; click `Neighbors` to expand connected entities.
   - **Add prerequisites:** Use `Connect` tool to establish directed relationship `[:HAS_SKILL_PREREQUISITE]` between source and target micro-skills.
   - **Reverse / Delete prerequisites:** Interactively select prerequisite edges to delete or reverse them.
   - Validate DAG cycle detection blocks circular prerequisite loops (`A -> B -> A`).
   - Test Zoom In, Zoom Out, and Fit to Viewport controls; inspect Node Inspector drawer.
5. **Step 4 — Expert opens the assigned role, sets competencies and micro-skill with knowledge level across target role levels, and submits to Manager:**
   - Navigate to `/workspace/workspace-development/expert/roles` and locate the assigned role in `SENT` status.
   - Click `Configure Micro-skills` (network nodes icon).
   - Across target role levels (Senior - Rank 1, Middle, Junior, Fresher), map member competencies and assign micro-skills with specific Required Knowledge Levels (`Foundation`, `Intermediate`, `Advanced`).
   - Click `Save Draft` (or `Save Configuration`) and click `Submit to L&D Manager`.
   - Role status transitions from `SENT` to `SUBMITTED`.
6. **Step 5 — L&D Manager reviews submitted specifications, approves, and publishes the role:**
   - Log in as L&D Manager (`manager@technova.com`) and navigate to `/workspace/workspace-development/ld-manager/target-roles`.
   - Locate the submitted role in `SUBMITTED` status.
   - Open review modal, inspect all level competencies, micro-skill knowledge levels, and durations.
   - Click `Approve & Publish`.
   - Role status updates to `PUBLISHED` (direct editing is locked/immutable; graph nodes and edges are activated).
   - Log in as Employee (`employee@technova.com`) and navigate to `/workspace/workspace-development/employee/target-roles` to verify the published role is visible in the upskilling catalog while draft roles remain strictly hidden.

- **Expected Results (from DS-02a):**
  - End-to-end role authoring, assignment, configuration, and publication lifecycle completes successfully.
  - Knowledge Graph dynamically renders updated entities.
  - Zero hardcoded hex colors, zero unhandled errors, and clean dialog closures throughout.
- **Automated Test Spec Reference:** [`frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts`](../../frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts)

---

### TC-WF02-ST01: Target Role Lifecycle State Transitions (DRAFT/STAGED → SENT → REJECTED → SUBMITTED → PUBLISHED → UNPUBLISHED / SUCCESSOR DRAFT)
- **Test Case ID:** `TC-WF02-ST01`
- **Scenario Reference:** `DS-02b` (Alternative Revision Loop) & `DS-02c` (Immutability & Referential Integrity)
- **Document Reference:** `SWP490_R2_BM04_Review2_Commitment_1(1).docx` (Table 11: Demo Scenarios DS-02b, DS-02c; Table 12: WF-02 Committed Test Cases; Table 13: Pass Criteria)
- **Excel Reference:** `Target roles management` ([`Report5_Test Report(1).xlsx`](../../Report5_Test%20Report(1).xlsx))
- **Test Type:** State Transition Test (Lifecycle State Machine Integrity & Exception Recovery)
- **Responsible Member:** Nguyễn Anh Khôi
- **Primary Actors:** L&D Manager (`manager@technova.com`), Domain Expert (`expert@technova.com`), Employee (`employee@technova.com`)
- **Pre-conditions (from DS-02b, DS-02c):**
  1. Workspace `TechNova Cognitive Labs` active with seeded departments and job positions.
  2. Role accounts authenticated with strict role-based access control (RBAC).
  3. Pre-existing micro-skills and competencies available for mapping.
- **State Transition Matrix & Exception Scenarios Verified (DRAFT/STAGED → SENT → REJECTED → SUBMITTED → PUBLISHED → UNPUBLISHED / SUCCESSOR DRAFT):**
  1. **Phase 1: DRAFT/STAGED → SENT (Create / Stage Role & Dispatch to Expert)**
     - Initial State: Target role exists in DRAFT / STAGED status (created or imported during onboarding, scoped to department).
     - L&D Manager assigns an eligible Domain Expert (Dr. Sarah Chen / expert@technova.com) and clicks Create & Send to Expert (or Send to Expert).
     - Role transitions to SENT status, synchronized in real time across L&D Manager and Domain Expert queues.
  2. **Phase 2: SENT → REJECTED (DS-02b Step 1: L&D Manager Revision Feedback Loop)**
     - L&D Manager reviews dispatched/sent role specifications, identifies missing competencies or requires threshold adjustments (e.g. Please calibrate intermediate proficiency thresholds and add Advanced level to PyTorch).
     - L&D Manager enters actionable revision feedback comment and clicks Return for Revision.
     - Status updates to REJECTED; direct editing on the L&D Manager table is locked to preserve revision delegation to the assigned Expert.
  3. **Phase 3: REJECTED → SUBMITTED (DS-02b Step 2: Expert Revision & Submission)**
     - Domain Expert logs in and inspects the assigned role in REJECTED status.
     - Amber revision feedback alert banner surfaces L&D Manager's exact comments and guidance.
     - Expert adds missing competencies and adjusts micro-skills with required knowledge levels (Foundation, Intermediate, Advanced).
     - Expert clicks Submit to L&D Manager -> status transitions from REJECTED to SUBMITTED.
  4. **Phase 4: SUBMITTED → PUBLISHED (DS-02b Step 3: Approval & Immutable Graph Publication)**
     - L&D Manager reviews resubmitted specifications, approves, and clicks Approve & Publish.
     - Role transitions to PUBLISHED; status updates across all tables; Neo4j graph nodes and edges ([:REQUIRES_SKILL], [:HAS_LEVEL]) are activated.
     - Direct modification is locked immediately (immutability rule).
  5. **Phase 5: PUBLISHED → UNPUBLISHED / SUCCESSOR DRAFT (DS-02c: Immutability, Successor Draft & Unpublish)**
     - **DS-02c Step 1 (Immutability Lock):** Attempt direct editing of published role -> verify direct modification is locked and disabled.
     - **DS-02c Step 2 (Successor Draft Spawn):** Click Create Successor Draft -> verify successor draft v1.1 is spawned in DRAFT status below the previous published role, inheriting configurations while v1.0 remains active and published.
     - **DS-02c Step 3 (Referential Integrity & Staged Protection):** Attempt deleting a micro-skill actively mapped to the published target role -> deletion is rejected with destructive warning toast (Cannot delete micro-skill: Skill is currently required by active Target Role(s)). Attempt deleting a STAGED target role -> deletion is rejected (Staged target roles cannot be deleted to preserve workforce staffing integrity.).
     - **Unpublish Action:** L&D Manager unpublishes role with confirmation dialog -> role transitions to UNPUBLISHED.
     - **Employee Isolation Assertion:** Employee account verifies role is immediately removed/isolated from active upskilling catalog.
- **Expected Results (from DS-02b, DS-02c & Table 13):**
  - All 7 lifecycle states (`DRAFT`, `STAGED`, `SENT`, `SUBMITTED`, `REJECTED`, `PUBLISHED`, `UNPUBLISHED`) execute flawlessly without data corruption or orphan records.
  - Exception scenario DS-02b (Alternative Revision Loop): 100% passing.
  - Exception scenario DS-02c (Immutability & Referential Integrity): 100% passing.
  - Test pass rate: 22/22 committed cases pass (100%), 0 open defects.
- **Automated Test Spec Reference:** [frontend/system-tests/REQ-WF02-state-transitions.spec.ts](../../frontend/system-tests/REQ-WF02-state-transitions.spec.ts)

---

## 4. Non-Functional Requirement: NFR-P02 (Performance — Graph Queries)

```
================================================================================
NON-FUNCTIONAL REQUIREMENT SPECIFICATION: NFR-P02
Quality Attribute: Performance — Graph Queries
Responsible Member: Nguyễn Anh Khôi
Automated Benchmark Suite: GraphQueryPerformanceBenchmarkTest.java
Target SLA: Every selected query runs within 1.0 s (1000 ms) after warm-up
================================================================================
```

### 4.1 Requirement Specification & Evaluation Criteria
- **Requirement ID:** `NFR-P02`
- **Quality Attribute:** Performance — graph queries
- **Specification:** Execution time of selected Role, Skill, prerequisite and pathway catalog queries. Every selected query run within 1 s after warm-up on the recorded catalog.
- **Benchmark Protocol:**
  - Select 4 representative queries:
    1. **Target Role Query (`Q1`):** Role hierarchical traversal with progressive mastery levels, competencies, and required micro-skills.
    2. **Skill & Taxonomy Query (`Q2`):** Micro-skill and competency taxonomy retrieval with certification prerequisites.
    3. **Prerequisite Query (`Q3`):** Directed skill prerequisite DAG traversal & multi-hop reachability check.
    4. **Pathway Catalog Query (`Q4`):** Adaptive baseline pathway catalog multi-entity expansion (`JobPosition -> TargetRole -> Level -> MicroSkill`).
  - Warm each query (3 warm-up runs discarded) to prime query plan caches and JVM execution paths.
  - Record 10 runs per query with fixed parameters on the recorded catalog snapshot.
  - Measure graph execution time in milliseconds, including result consumption; exclude full HTTP/UI network transport.
  - Retain all timings (Runs 1 to 10, Min, Max, Mean, Median p50, 95th Percentile p95).
  - Assert that all measured executions meet the strict threshold of **≤ 1.0 s (< 1000 ms)**.
- **Responsible Member:** Nguyễn Anh Khôi

### 4.2 Recorded Catalog Snapshot & Benchmark Environment
The benchmark was executed against the live Docker Compose environment (`compose.dev.yml`) with the official seeded organization `TechNova Cognitive Labs` (`e0000000-0000-0000-0000-000000000001`):
- **Graph Database Engine:** Neo4j Community Kernel `5.26.31`
- **Total Graph Nodes:** `1,098` nodes
  - `LearningModule`: 504
  - `Level`: 242
  - `MicroSkill`: 147
  - `Competency`: 108
  - `TargetRole`: 80
  - `JobPosition`: 8
  - `Department`: 7
  - `Certificate`: 2
- **Total Graph Relationships:** `4,486` edges
  - `REQUIRES_SKILL`: 2,185
  - `HAS_SKILL`: 736
  - `HAS_COMPETENCY`: 645
  - `TEACHES`: 504
  - `HAS_LEVEL`: 242
  - `HAS_ROLE`: 82
  - `HAS_SKILL_PREREQUISITE`: 79
  - `HAS_JOB_POSITION`: 11
  - `REQUIRES_CERTIFICATE`: 2
- **Hardware / Host Runtime:** Intel / AMD x86_64, Windows 11 host with Docker Desktop Linux container, Java 21 LTS runtime.

### 4.3 Representative Cypher Queries & Parameters

#### Query 1 (Q1): Target Role Hierarchical Traversal
- **Purpose:** Traverses a Target Role by code, expanding progressive mastery levels (`HAS_LEVEL`), competency groupings (`HAS_COMPETENCY`), and member micro-skill requirements (`REQUIRES_SKILL`, `HAS_SKILL`).
- **Fixed Parameters:** `organizationId = "e0000000-0000-0000-0000-000000000001"`, `code = "APPLICATION_DEVELOPER"`
- **Cypher Statement:**
```cypher
MATCH (r:TargetRole)
WHERE r.organizationId = $organizationId AND (r.code = $code OR r.baseCode = $code)
OPTIONAL MATCH (r)-[:HAS_LEVEL]->(l:Level)
WITH r, l ORDER BY coalesce(l.rank, 999) ASC, l.name ASC
WITH r, [x IN collect(DISTINCT CASE WHEN l IS NOT NULL THEN l.name END) WHERE x IS NOT NULL] AS graphLevels,
     [x IN collect(DISTINCT CASE WHEN l IS NOT NULL THEN { name: l.name, duration: coalesce(l.duration, '') } END) WHERE x IS NOT NULL] AS graphLevelDetails
OPTIONAL MATCH (r)-[:HAS_LEVEL]->(clvl:Level)-[:HAS_COMPETENCY]->(comp:Competency)
WHERE (comp.organizationId IS NULL OR comp.organizationId = r.organizationId) AND coalesce(comp.status, 'ACTIVE') = 'ACTIVE'
WITH r, graphLevels, graphLevelDetails,
     [x IN collect(DISTINCT CASE WHEN comp IS NOT NULL THEN {
         levelName: clvl.name,
         competencyId: comp.id,
         competencyCode: coalesce(comp.code, comp.id)
     } END) WHERE x IS NOT NULL] AS graphCompetencies
OPTIONAL MATCH (r)-[req:REQUIRES_SKILL]->(s:MicroSkill)
WHERE req.status='ACTIVE' AND (s.organizationId IS NULL OR s.organizationId=r.organizationId) AND s.status='ACTIVE'
WITH r, graphLevels, graphLevelDetails, graphCompetencies, [x IN collect(DISTINCT CASE WHEN s IS NOT NULL THEN {
    skillId: s.id,
    skillCode: s.code,
    skillName: s.name,
    level: coalesce(req.level, '')
} END) WHERE x IS NOT NULL] AS directSkills
OPTIONAL MATCH (r)-[:HAS_LEVEL]->(lvl:Level)-[:HAS_COMPETENCY]->(c:Competency)-[:HAS_SKILL]->(cs:MicroSkill)
OPTIONAL MATCH (lvl)-[lreq:REQUIRES_SKILL]->(cs)
WITH r, graphLevels, graphLevelDetails, graphCompetencies, directSkills, [x IN collect(DISTINCT CASE WHEN cs IS NOT NULL THEN {
    skillId: cs.id,
    skillCode: cs.code,
    skillName: cs.name,
    level: coalesce(lreq.level, lvl.name, '')
} END) WHERE x IS NOT NULL] AS levelSkills
WITH r, graphLevels, graphLevelDetails, graphCompetencies, CASE WHEN size(directSkills) > 0 THEN directSkills ELSE levelSkills END AS graphSkills
RETURN r, graphSkills, graphLevels, graphLevelDetails, graphCompetencies
```

#### Query 2 (Q2): Micro-Skill & Competency Taxonomy Search
- **Purpose:** Traverses micro-skills, their parent competencies, status filters, and certification requirements across the organization.
- **Fixed Parameters:** `organizationId = "e0000000-0000-0000-0000-000000000001"`
- **Cypher Statement:**
```cypher
MATCH (c:Competency)-[:HAS_SKILL]->(s:MicroSkill)
WHERE (c.organizationId IS NULL OR c.organizationId = $organizationId)
  AND (s.organizationId IS NULL OR s.organizationId = $organizationId)
  AND coalesce(c.status, 'ACTIVE') = 'ACTIVE'
  AND coalesce(s.status, 'ACTIVE') = 'ACTIVE'
OPTIONAL MATCH (s)-[reqCert:REQUIRES_CERTIFICATE]->(cert:Certificate)
RETURN s.id AS skillId, s.code AS skillCode, s.name AS skillName,
       c.id AS competencyId, c.name AS competencyName,
       collect(DISTINCT cert.name) AS certificates
ORDER BY s.code ASC
```

#### Query 3 (Q3): Directed Skill Prerequisite DAG Traversal
- **Purpose:** Traverses all active directed prerequisite relationships (`[:HAS_SKILL_PREREQUISITE]`), maps source and target skills, dependent and prerequisite knowledge levels, and evaluates transitive multi-hop prerequisite paths up to depth 5.
- **Fixed Parameters:** `organizationId = "e0000000-0000-0000-0000-000000000001"`
- **Cypher Statement:**
```cypher
MATCH (source:MicroSkill)-[rel:HAS_SKILL_PREREQUISITE]->(target:MicroSkill)
WHERE (source.organizationId IS NULL OR source.organizationId = $organizationId)
  AND (target.organizationId IS NULL OR target.organizationId = $organizationId)
  AND coalesce(rel.status, 'ACTIVE') = 'ACTIVE'
OPTIONAL MATCH path = (source)-[:HAS_SKILL_PREREQUISITE*1..5]->(ancestor:MicroSkill)
RETURN source.code AS sourceCode, source.name AS sourceName,
       target.code AS targetCode, target.name AS targetName,
       rel.dependentKnowledgeLevel AS dependentLevel,
       rel.prerequisiteKnowledgeLevel AS prerequisiteLevel,
       length(path) AS depth
ORDER BY source.code ASC, target.code ASC
```

#### Query 4 (Q4): Adaptive Baseline Pathway Catalog Snapshot
- **Purpose:** Full multi-entity traversal across `JobPosition` -> `TargetRole` -> `Level` -> `MicroSkill` used by `Neo4jAdaptiveBaselineCatalogAdapter` to construct an employee's adaptive baseline learning pathway.
- **Fixed Parameters:** `organization = "e0000000-0000-0000-0000-000000000001"`, `jobPosition = "OCC-15-1252.00"`
- **Cypher Statement:**
```cypher
MATCH (jobPosition:JobPosition {id:$jobPosition}) WHERE jobPosition.status='ACTIVE'
  AND (jobPosition.organizationId IS NULL OR jobPosition.organizationId=$organization)
OPTIONAL MATCH (jobPosition)-[membership:HAS_ROLE]->(role:TargetRole)
WHERE membership.status='ACTIVE' AND role.status IN ['ACTIVE','PUBLISHED']
  AND (role.organizationId IS NULL OR role.organizationId=$organization)
  AND (membership.organizationId IS NULL OR membership.organizationId=$organization)
OPTIONAL MATCH (owner:JobPosition)-[ownership:HAS_ROLE]->(role)
WHERE owner.status='ACTIVE' AND ownership.status='ACTIVE'
WITH jobPosition,membership,role,collect(DISTINCT owner.id) AS owners
OPTIONAL MATCH (role)-[roleLevel:HAS_LEVEL]->(level:Level)-[requirement:REQUIRES_SKILL]->(skill:MicroSkill)
WHERE roleLevel.status='ACTIVE' AND level.status='ACTIVE' AND requirement.status='ACTIVE' AND skill.status='ACTIVE'
  AND (roleLevel.organizationId IS NULL OR roleLevel.organizationId=$organization)
  AND (level.organizationId IS NULL OR level.organizationId=$organization)
  AND (requirement.organizationId IS NULL OR requirement.organizationId=$organization)
  AND (skill.organizationId IS NULL OR skill.organizationId=$organization)
RETURN elementId(jobPosition) AS jobPositionNode,elementId(role) AS roleNode,elementId(level) AS levelNode,elementId(skill) AS skillNode,
       properties(jobPosition) AS jobPosition,properties(membership) AS membership,properties(role) AS role,
       owners,properties(roleLevel) AS roleLevel,properties(level) AS level,
       properties(requirement) AS requirement,properties(skill) AS skill
```

### 4.4 Measured Benchmark Results (10 Runs per Query)

#### Summary Metrics Table
| Query ID | Representative Query Description | Consumed Records | Min (ms) | Max (ms) | Mean (ms) | Median (p50) | P95 (ms) | Target SLA | Test Result |
|:---:|:---|---:|---:|---:|---:|---:|---:|:---:|:---:|
| **Q1** | **Target Role Hierarchical Traversal** | 1 | 20.26 ms | 87.81 ms | 29.78 ms | 23.15 ms | 87.81 ms | ≤ 1,000 ms | **PASSED** |
| **Q2** | **Micro-Skill & Competency Taxonomy Search** | 330 | 25.58 ms | 64.76 ms | 33.26 ms | 28.83 ms | 64.76 ms | ≤ 1,000 ms | **PASSED** |
| **Q3** | **Directed Skill Prerequisite DAG Traversal** | 540 | 19.44 ms | 37.30 ms | 26.88 ms | 26.45 ms | 37.30 ms | ≤ 1,000 ms | **PASSED** |
| **Q4** | **Adaptive Baseline Pathway Catalog Snapshot** | 398 | 34.10 ms | 66.49 ms | 48.80 ms | 45.35 ms | 66.49 ms | ≤ 1,000 ms | **PASSED** |

#### Detailed 10-Run Timing Matrix (Retained All Timings)
| Run # | Q1: Role Query (ms) | Q2: Skill Query (ms) | Q3: Prerequisite Query (ms) | Q4: Pathway Query (ms) |
|:---:|:---:|:---:|:---:|:---:|
| **Run 1** | 27.07 ms | 37.39 ms | 28.63 ms | 62.98 ms |
| **Run 2** | 22.86 ms | 28.30 ms | 24.89 ms | 58.71 ms |
| **Run 3** | 24.98 ms | 34.02 ms | 28.64 ms | 51.67 ms |
| **Run 4** | 26.11 ms | 26.52 ms | 27.55 ms | 45.97 ms |
| **Run 5** | 22.58 ms | 26.64 ms | 24.69 ms | 44.72 ms |
| **Run 6** | 23.43 ms | 25.58 ms | 19.44 ms | 42.24 ms |
| **Run 7** | 21.98 ms | 29.35 ms | 25.72 ms | 41.92 ms |
| **Run 8** | 87.81 ms | 64.76 ms | 37.30 ms | 66.49 ms |
| **Run 9** | 20.26 ms | 31.82 ms | 27.18 ms | 39.22 ms |
| **Run 10** | 20.69 ms | 28.26 ms | 24.77 ms | 34.10 ms |
| **Mean** | **29.78 ms** | **33.26 ms** | **26.88 ms** | **48.80 ms** |
| **p50 (Median)** | **23.15 ms** | **28.83 ms** | **26.45 ms** | **45.35 ms** |
| **p95** | **87.81 ms** | **64.76 ms** | **37.30 ms** | **66.49 ms** |

### 4.5 Formal Test Case Specification: TC-NFR-P02

### TC-NFR-P02: Benchmark Execution Time of Selected Role, Skill, Prerequisite, and Pathway Catalog Queries (SLA ≤ 1.0 s)
- **Test Case ID:** `TC-NFR-P02`
- **Quality Attribute / Requirement:** NFR-P02 (Performance — Graph queries)
- **Test Type:** Non-Functional Automated Performance Benchmark Test
- **Responsible Member:** Nguyễn Anh Khôi
- **Excel Reference:** `Report 5 / Quality Attributes / NFR-P02`
- **Target Component:** Neo4j Graph Database Kernel (`5.26.31`) & Graph Repositories
- **Pre-conditions:**
  1. Docker Compose test environment (`compose.dev.yml`) is running with container `adapt-learn-graph-dev-neo4j-1`.
  2. The recorded catalog is pre-seeded with at least 1,000 nodes and 4,000 relationships for workspace `TechNova Cognitive Labs` (`e0000000-0000-0000-0000-000000000001`).
  3. Fixed query parameters configured for Target Role, Micro-Skill, Prerequisite DAG, and Adaptive Baseline Pathway.
- **Test Data & Query Parameters:**
  - Catalog Snapshot: 1,098 nodes, 4,486 relationships.
  - Q1 (Target Role): `organizationId = "e0000000-0000-0000-0000-000000000001"`, `code = "APPLICATION_DEVELOPER"`
  - Q2 (Skill Taxonomy): `organizationId = "e0000000-0000-0000-0000-000000000001"`
  - Q3 (Prerequisite DAG): `organizationId = "e0000000-0000-0000-0000-000000000001"`
  - Q4 (Pathway Catalog): `organization = "e0000000-0000-0000-0000-000000000001"`, `jobPosition = "OCC-15-1252.00"`
- **Step-by-Step Procedure:**
  1. Establish active Bolt driver connection to `bolt://127.0.0.1:7687` using credentials `neo4j` / `local-only-neo4j`.
  2. Inspect and verify database metadata, version (`5.26.31`), total node counts (1,098), and relationship counts (4,486).
  3. **Warm-up Phase:** Execute each of the 4 representative queries 3 times without recording timings to ensure Cypher query plans are compiled, cached in memory, and the JVM JIT compiler optimizes execution hot paths.
  4. **Measurement Phase — Q1 (Target Role Hierarchical Traversal):**
     - Record timestamp with nanosecond resolution (`System.nanoTime()`).
     - Execute Cypher query and iterate/consume the entire returned record set.
     - Record elapsed time in milliseconds ($t = \Delta \text{ns} / 10^6$).
     - Repeat for exactly 10 sequential iterations.
  5. **Measurement Phase — Q2 (Micro-Skill & Competency Taxonomy Search):**
     - Repeat timed execution and full result consumption for 10 iterations.
  6. **Measurement Phase — Q3 (Directed Skill Prerequisite DAG Traversal):**
     - Repeat timed execution and full result consumption for 10 iterations.
  7. **Measurement Phase — Q4 (Adaptive Baseline Pathway Catalog Snapshot):**
     - Repeat timed execution and full result consumption for 10 iterations.
  8. **Statistical Analysis & Verification:**
     - Compute Min, Max, Mean (Average), Median (p50), and 95th Percentile (p95) for each query.
     - Assert that every measured duration $t_i \le 1,000\text{ ms}$ (1.0 s).
- **Expected Results:**
  - All 4 queries return valid, complete record sets corresponding to the active catalog schema.
  - 100% of measured query runs (40 out of 40 runs) complete execution and result consumption within 1.0 s (1,000 ms).
  - No query timeouts, connection drops, or Cypher syntax/runtime exceptions occur.
- **Actual Measured Results:**
  - **Q1 (Role):** Min = 20.26 ms, Max = 87.81 ms, Mean = 29.78 ms, Median = 23.15 ms, p95 = 87.81 ms $\rightarrow$ **PASSED** (87.81 ms << 1,000 ms)
  - **Q2 (Skill):** Min = 25.58 ms, Max = 64.76 ms, Mean = 33.26 ms, Median = 28.83 ms, p95 = 64.76 ms $\rightarrow$ **PASSED** (64.76 ms << 1,000 ms)
  - **Q3 (Prerequisite):** Min = 19.44 ms, Max = 37.30 ms, Mean = 26.88 ms, Median = 26.45 ms, p95 = 37.30 ms $\rightarrow$ **PASSED** (37.30 ms << 1,000 ms)
  - **Q4 (Pathway):** Min = 34.10 ms, Max = 66.49 ms, Mean = 48.80 ms, Median = 45.35 ms, p95 = 66.49 ms $\rightarrow$ **PASSED** (66.49 ms << 1,000 ms)
  - Steady-state warm executions: 11.95 ms – 54.60 ms.
- **Status:** **PASSED (100% SLA Compliance)**
- **Automated Benchmark Spec:** [`backend/src/test/java/com/adaptlearngraph/repository/GraphQueryPerformanceBenchmarkTest.java`](../../backend/src/test/java/com/adaptlearngraph/repository/GraphQueryPerformanceBenchmarkTest.java)

---

### 4.6 Evaluation Analysis & Conclusion
- **SLA Compliance:** Every individual query run across all 40 measured runs completed and was fully consumed in **≤ 87.81 ms**, well under **9%** of the 1,000 ms SLA upper boundary.
- **Latency Distribution:** Average query latency spans between **26.88 ms** and **48.80 ms**, proving lightning-fast response times on multi-hop graph traversals across more than 1,000 nodes and 4,400 relationships.
- **Verification Outcome:** **PASSED (100% compliance with NFR-P02)**.
- **Automated Benchmark Spec:** [`backend/src/test/java/com/adaptlearngraph/repository/GraphQueryPerformanceBenchmarkTest.java`](../../backend/src/test/java/com/adaptlearngraph/repository/GraphQueryPerformanceBenchmarkTest.java)

---

## 5. How to Execute Tests

### Run Playwright System Tests (Report 5 Automated Test Suites)
The automated test suites covering all 22 committed test cases are located in `frontend/system-tests/`:

```bash
# 1. Run the Complete 20 Feature Test Cases (10 core functions)
npx --prefix frontend playwright test REQ-WF02-report5-flow.spec.ts --config=frontend/playwright.system.config.ts

# 2. Run the End-to-End Workflow Test (Capstone Live Demo Script: Neo4j Target Role)
npx --prefix frontend playwright test REQ-WF02-e2e-workflow.spec.ts --config=frontend/playwright.system.config.ts

# 3. Run the Target Role Lifecycle State Transitions Test
npx --prefix frontend playwright test REQ-WF02-state-transitions.spec.ts --config=frontend/playwright.system.config.ts

# 4. Run All 22 Committed Test Cases Together
npx --prefix frontend playwright test REQ-WF02-report5-flow.spec.ts REQ-WF02-e2e-workflow.spec.ts REQ-WF02-state-transitions.spec.ts --config=frontend/playwright.system.config.ts
```

### Additional Granular System Tests
```bash
# Run Target Roles & Ontology Graph Playwright spec
npx --prefix frontend playwright test REQ-018-target-role-authoring-and-graph.spec.ts --config=frontend/playwright.system.config.ts

# Run Scoping & Unpublish RBAC test
npx --prefix frontend playwright test REQ-user-roles-unpublish-levels.spec.ts --config=frontend/playwright.system.config.ts
```

### Run Non-Functional Performance Benchmark (NFR-P02 Graph Queries)
```bash
# Execute Graph Query Performance Benchmark against live Neo4j catalog
java -cp "backend/target/classes;backend/target/test-classes;backend/target/deps/*" com.adaptlearngraph.repository.GraphQueryPerformanceBenchmarkTest
```

### Run Backend Unit & Integration Tests
```bash
# Run Target Role Lifecycle Domain Test
.\backend\mvnw.cmd test -Dtest=TargetRoleLifecycleTest

# Run Neo4j Integration Test
.\backend\mvnw.cmd test -Dtest=TargetRoleAndMicroSkillNeo4jIntegrationTest
```


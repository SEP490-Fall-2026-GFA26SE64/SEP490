# Interactive Ontology Graph – Test Cases

| Item | Value |
| --- | --- |
| Feature | Interactive Ontology Graph |
| Test requirement | Verify that Domain Experts can load target role ontology graphs, create direct/level-aware prerequisite edges, and link/unlink competency micro-skills within their assigned scope. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF02-F18` – `TC-WF02-F20` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF02-F18` – `UT-WF02-F20` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F18 | Verify viewing graph with existing competencies and micro-skills. | 1. Log in as Expert and open "Explore Graph" tab on Ontology page.<br>2. Drag and drop a Target Role node onto the "Interactive Ontology Playground" canvas.<br>3. Click "Neighbors" button to expand connected nodes.<br>4. Use Zoom In, Zoom Out, and "Fit to Viewport" controls. | 1. Canvas ("Interactive Ontology Playground") initializes cleanly with action toolbar.<br>2. Expanding neighbors shows toast "Neighbors Expanded" (or "All Neighbors Already Visible") and renders Levels, Competencies, and Micro-skills.<br>3. Directed edges ([:REQUIRES_SKILL], [:HAS_LEVEL]) render with distinctive color-coded markers. | 1. Target role with linked competencies and skills exists in Neo4j. |
| TC-WF02-F19 | Verify linking two micro-skills with directed prerequisite relationship on canvas | 1. Place two unlinked micro-skills on canvas.<br>2. Select source skill, click "Connect", and click target skill.<br>3. Select relationship type (HAS_SKILL_PREREQUISITE) and confirm. | 1. A directed arrow edge appears between the two nodes with label HAS_SKILL_PREREQUISITE and toast "Prerequisite Saved".<br>2. Attempting a self-loop shows toast "Self-Loop Disallowed" ("A node cannot form a prerequisite or membership relationship with itself.").<br>3. Neo4j graph database is updated immediately with the new directed edge. | 1. Two unlinked micro-skills are placed on the canvas. |
| TC-WF02-F20 | Verify linking competency with micro-skill | 1. Place two unlinked micro-skills on canvas.<br>2. Select competency, click "Connect", and click micro-skill.<br>3. Select relationship type (HAS_SKILL) and confirm. | 1. A directed arrow edge appears between the two nodes with label HAS_SKILL and toast "Relations Saved".<br>2. Neo4j graph database is updated immediately with the new directed edge. | 1. Unlinked competency and micro-skill are placed on the canvas. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF02-F18 – Verify viewing graph with existing competencies and micro-skills. | `UT-WF02-F18` |
| TC-WF02-F19 – Verify linking two micro-skills with directed prerequisite relationship on canvas | `UT-WF02-F19` |
| TC-WF02-F20 – Verify linking competency with micro-skill | `UT-WF02-F20` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF02-F18](#ut-wf02-f18-gettargetrolegraph-load-target-role-ontology-graph-by-tenant-and-roleid) | getTargetRoleGraph — Load target role ontology graph by tenant and roleId | Verify that loading a target role graph returns Optional.of(TargetRoleGraph) with skills and prerequisites, returns Optional.empty() when missing or cross-tenant, and throws NullPointerException on null organizationId or roleId. | 1. Target roles exist in organization "org-1" with full graph, 0 prerequisites, or 0 skills.<br>2. Cross-tenant or non-existent roleId is absent from the requested organization. | `PrerequisiteService` | `getTargetRoleGraph()` | 7 | 1 | 4 | 2 |
| [UT-WF02-F19](#ut-wf02-f19-createprerequisite-link-two-micro-skills-in-explore-graph-direct-prerequisite) | createPrerequisite — Link two micro-skills in Explore Graph (direct prerequisite) | Verify that linking two micro-skills in the Explore Graph creates a direct [:HAS_SKILL_PREREQUISITE] edge without knowledge levels, and rejects cycles, self-loops, missing/unowned skills, and duplicate edges. | 1. Owned active approved micro-skills "ms-a", "ms-b", and "ms-c" exist in organization "org-1".<br>2. Reverse path or duplicate edge exists in the Explore Graph for cycle/duplicate test cases. | `PrerequisiteService` | `createPrerequisite()` | 6 | 2 | 4 | 0 |
| [UT-WF02-F20](#ut-wf02-f20-updatecompetency-linkunlink-competency-and-micro-skill-in-explore-graph) | updateCompetency — Link/unlink competency and micro-skill in Explore Graph | Verify that linking or unlinking micro-skills on a competency in the Explore Graph updates [:HAS_SKILL] relationships and rejects edits outside the expert's assigned department or job position. | 1. Competency exists in organization "org-1" assigned to department "dept-eng" and job position "JP-BE".<br>2. Micro-skills "ms-1" and "ms-2" exist in organization "org-1" for Explore Graph linking. | `CompetencyService` | `updateCompetency()` | 5 | 2 | 2 | 1 |
| **Total** | | | | | | **18** | 5 | 10 | 3 |

### 2.3 Unit Test Specifications

#### UT-WF02-F18 – getTargetRoleGraph — Load target role ontology graph by tenant and roleId

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F18 (Sheet `TC-WF02-F18`) |
| Function Name | getTargetRoleGraph — Load target role ontology graph by tenant and roleId |
| Class Name | `PrerequisiteService` |
| Method Signature | `Optional<TargetRoleGraph> getTargetRoleGraph(String organizationId, TargetRoleId roleId)` |
| Test Class | `PrerequisiteServiceTest` |
| Test Requirement | Verify that loading a target role graph returns Optional.of(TargetRoleGraph) with skills and prerequisites, returns Optional.empty() when missing or cross-tenant, and throws NullPointerException on null organizationId or roleId. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 60 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 1 | 4 | 2 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Target role "role-pub-1" exists in organization "org-1" with required skills and prerequisites | O |  |  |  |  |  |  |
|  |  | Target role "role-no-prereq" exists in organization "org-1" with required skills and 0 prerequisites |  | O |  |  |  |  |  |
|  |  | Target role "role-empty" exists in organization "org-1" with 0 required skills |  |  | O |  |  |  |  |
|  |  | Requested target role does not exist in the specified organization |  |  |  | O | O |  |  |
|  | **organizationId** | "org-1" | O | O | O | O |  |  | O |
|  |  | "org-other" (different tenant) |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  | O |  |
|  | **roleId** | "role-pub-1" | O |  |  |  | O | O |  |
|  |  | "role-no-prereq" |  | O |  |  |  |  |  |
|  |  | "role-empty" |  |  | O |  |  |  |  |
|  |  | "role-nonexistent" |  |  |  | O |  |  |  |
|  |  | null |  |  |  |  |  |  | O |
| **Confirm** | **Return** | Optional.of(TargetRoleGraph) | O | O | O |  |  |  |  |
|  |  | Optional.empty() |  |  |  | O | O |  |  |
|  |  | None (throws exception) |  |  |  |  |  | O | O |
|  | **Exception** | None | O | O | O | O | O |  |  |
|  |  | NullPointerException |  |  |  |  |  | O | O |
|  | **Log message** | None (returns TargetRoleGraph with requiredSkills and prerequisites) | O |  |  |  |  |  |  |
|  |  | None (returns TargetRoleGraph with empty prerequisites or empty skills) |  | O | O |  |  |  |  |
|  |  | None (returns Optional.empty()) |  |  |  | O | O |  |  |
|  |  | organizationId cannot be null |  |  |  |  |  | O |  |
|  |  | roleId cannot be null |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | A | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

#### UT-WF02-F19 – createPrerequisite — Link two micro-skills in Explore Graph (direct prerequisite)

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F19 (Sheet `TC-WF02-F19`) |
| Function Name | createPrerequisite — Link two micro-skills in Explore Graph (direct prerequisite) |
| Class Name | `PrerequisiteService` |
| Method Signature | `PrerequisiteEdge createPrerequisite(CreatePrerequisiteCommand command)` |
| Test Class | `PrerequisiteServiceTest` |
| Test Requirement | Verify that linking two micro-skills in the Explore Graph creates a direct [:HAS_SKILL_PREREQUISITE] edge without knowledge levels, and rejects cycles, self-loops, missing/unowned skills, and duplicate edges. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 55 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 2 | 4 | 0 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Owned active approved micro-skills "ms-a", "ms-b", and "ms-c" exist in organization "org-1" with an acyclic graph | O | O |  | O |  |  |
|  |  | Reverse prerequisite path "ms-b" -> "ms-a" already exists in organization "org-1" |  |  | O |  |  |  |
|  |  | Direct prerequisite edge "ms-a" -> "ms-b" already exists in organization "org-1" |  |  |  |  |  | O |
|  |  | Blank micro-skill identifier does not match any owned active approved skill |  |  |  |  | O |  |
|  | **sourceSkillId** | "ms-a" | O |  | O | O |  | O |
|  |  | "ms-b" |  | O |  |  |  |  |
|  |  | "" (blank) |  |  |  |  | O |  |
|  | **targetSkillId** | "ms-b" | O |  | O |  | O | O |
|  |  | "ms-c" |  | O |  |  |  |  |
|  |  | "ms-a" (same as source -> self-loop) |  |  |  | O |  |  |
| **Confirm** | **Return** | PrerequisiteEdge (persisted direct [:HAS_SKILL_PREREQUISITE] edge) | O | O |  |  |  |  |
|  |  | None (throws exception) |  |  | O | O | O | O |
|  | **Exception** | None | O | O |  |  |  |  |
|  |  | PrerequisiteCycleException |  |  | O |  |  |  |
|  |  | IllegalArgumentException |  |  |  | O | O | O |
|  | **Log message** | None (returns saved direct PrerequisiteEdge ms-a -> ms-b) | O |  |  |  |  |  |
|  |  | None (returns saved chained PrerequisiteEdge ms-b -> ms-c) |  | O |  |  |  |  |
|  |  | This prerequisite creates a cycle |  |  | O |  |  |  |
|  |  | Self-referencing prerequisite is not allowed: a micro-skill cannot be a prerequisite of itself. |  |  |  | O |  |  |
|  |  | Select an owned active approved skill |  |  |  |  | O |  |
|  |  | Duplicate prerequisite relationship |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |

#### UT-WF02-F20 – updateCompetency — Link/unlink competency and micro-skill in Explore Graph

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F20 (Sheet `TC-WF02-F20`) |
| Function Name | updateCompetency — Link/unlink competency and micro-skill in Explore Graph |
| Class Name | `CompetencyService` |
| Method Signature | `CompetencyRecord updateCompetency(String organizationId, String id, String code, String name, String description, List<String> skillIds, String departmentId, String departmentName, String jobPositionCode, String jobPositionTitle)` |
| Test Class | `CompetencyServiceTest` |
| Test Requirement | Verify that linking or unlinking micro-skills on a competency in the Explore Graph updates [:HAS_SKILL] relationships and rejects edits outside the expert's assigned department or job position. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 2 | 2 | 1 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Competency exists in organization "org-1" assigned to department "dept-eng" and job position "JP-BE" | O | O | O | O | O |
|  |  | Micro-skills "ms-1" and "ms-2" exist in organization "org-1" for Explore Graph linking | O | O |  | O | O |
|  |  | Competency currently has linked micro-skills ready to be unlinked in Explore Graph |  |  | O |  |  |
|  | **skillIds** | ["ms-1"] (link single micro-skill via HAS_SKILL) | O |  |  | O | O |
|  |  | ["ms-1", "ms-2"] (link multiple micro-skills via HAS_SKILL) |  | O |  |  |  |
|  |  | [] (unlink all micro-skills) |  |  | O |  |  |
|  | **departmentId** | "dept-eng" (matches competency department) | O | O | O |  | O |
|  |  | "dept-other" (different department) |  |  |  | O |  |
|  | **jobPositionCode** | "JP-BE" (matches competency job position) | O | O | O | O |  |
|  |  | "JP-OTHER" (different job position) |  |  |  |  | O |
| **Confirm** | **Return** | CompetencyRecord (persisted with updated [:HAS_SKILL] edges) | O | O | O |  |  |
|  |  | None (throws exception) |  |  |  | O | O |
|  | **Exception** | None | O | O | O |  |  |
|  |  | IllegalArgumentException |  |  |  | O | O |
|  | **Log message** | None (returns CompetencyRecord with linked micro-skill ms-1) | O |  |  |  |  |
|  |  | None (returns CompetencyRecord with linked micro-skills ms-1, ms-2) |  | O |  |  |  |
|  |  | None (returns CompetencyRecord with empty memberSkills) |  |  | O |  |  |
|  |  | Domain experts can only edit competencies assigned to their own department. |  |  |  | O |  |
|  |  | Domain experts can only edit competencies assigned to their own job position. |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |

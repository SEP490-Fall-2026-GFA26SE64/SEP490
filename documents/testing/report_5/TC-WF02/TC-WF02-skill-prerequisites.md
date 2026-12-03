# Skill Prerequisites Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Skill Prerequisites Management |
| Test requirement | Verify that Domain Experts can create directed micro-skill prerequisite edges with cycle, self-loop, duplicate, and ownership validation. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF02-F09` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF02-F09` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F09 | Verify creating directed skill prerequisite edge with required knowledge levels | 1. Navigate to "Prerequisites" tab/section.<br>2. Click "+ Add Prerequisite".<br>3. Select Dependent/Source Skill and Prerequisite/Target Skill.<br>4. Click "Save Prerequisite". | 1. Modal closes and success toast "Prerequisite Edge Created" appears.<br>2. Directed relationship [:HAS_SKILL_PREREQUISITE] is stored in Neo4j.<br>3. Edge appears in prerequisites list and in interactive knowledge graph. | 1. Both source and target skills exist and are distinct. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF02-F09 – Verify creating directed skill prerequisite edge with required knowledge levels | `UT-WF02-F09` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF02-F09](#ut-wf02-f09-createprerequisite-create-directed-skill-prerequisite-edge) | createPrerequisite — Create directed skill prerequisite edge | Verify that creating a directed prerequisite edge persists valid edges and rejects cycles (PrerequisiteCycleException), self-loops, duplicates, and missing/unowned skills (IllegalArgumentException). | 1. Owned active approved micro-skills "MS-DOCKER" and "MS-SPRING-WEB" exist in organization "org-1".<br>2. Existing edge/path is configured for cycle and duplicate test cases. | `PrerequisiteService` | `createPrerequisite()` | 8 | 2 | 6 | 0 |
| **Total** | | | | | | **8** | 2 | 6 | 0 |

### 2.3 Unit Test Specifications

#### UT-WF02-F09 – createPrerequisite — Create directed skill prerequisite edge

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F09 (Sheet `TC-WF02-F09`) |
| Function Name | createPrerequisite — Create directed skill prerequisite edge |
| Class Name | `PrerequisiteService` |
| Method Signature | `PrerequisiteEdge createPrerequisite(CreatePrerequisiteCommand command)` |
| Test Class | `PrerequisiteServiceTest` |
| Test Requirement | Verify that creating a directed prerequisite edge persists valid edges and rejects cycles (PrerequisiteCycleException), self-loops, duplicates, and missing/unowned skills (IllegalArgumentException). |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 2 | 6 | 0 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Owned active approved micro-skills "MS-DOCKER" and "MS-SPRING-WEB" exist in organization "org-1" | O | O | O | O |  |  | O | O |
|  |  | Directed prerequisite edge "MS-DOCKER" -> "MS-SPRING-WEB" already exists in organization "org-1" |  | O |  |  |  |  | O |  |
|  |  | Blank micro-skill identifier does not match any owned active approved skill |  |  |  |  | O | O |  |  |
|  | **Source Skill** | MS-DOCKER | O |  | O |  |  | O | O |  |
|  |  | MS-SPRING-WEB |  | O |  | O |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |
|  | **Target Skill** | MS-SPRING-WEB | O |  |  | O | O |  | O |  |
|  |  | MS-DOCKER |  | O | O |  |  |  |  | O |
|  |  | "" |  |  |  |  |  | O |  |  |
|  | **Edge Relationship** | [:HAS_SKILL_PREREQUISITE] (New) | O |  | O | O | O | O |  | O |
|  |  | [:HAS_SKILL_PREREQUISITE] (Duplicate / Cycle) |  | O |  |  |  |  | O |  |
| **Confirm** | **Return** | PrerequisiteEdge (persisted [:HAS_SKILL_PREREQUISITE] edge) | O |  |  |  |  |  |  | O |
|  |  | None (throws exception) |  | O | O | O | O | O | O |  |
|  | **Exception** | None | O |  |  |  |  |  |  | O |
|  |  | PrerequisiteCycleException |  | O |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O | O | O | O | O |  |
|  | **Log message** | None (returns saved PrerequisiteEdge) | O |  |  |  |  |  |  | O |
|  |  | This prerequisite creates a cycle |  | O |  |  |  |  |  |  |
|  |  | Duplicate prerequisite relationship |  |  |  |  |  |  | O |  |
|  |  | Self-referencing prerequisite is not allowed: a micro-skill cannot be a prerequisite of itself. |  |  | O | O |  |  |  |  |
|  |  | Select an owned active approved skill |  |  |  |  | O | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A | A | A | N |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |

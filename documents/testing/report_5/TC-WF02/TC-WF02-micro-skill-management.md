# Micro-Skill Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Micro-Skill Management |
| Test requirement | Verify that Domain Experts can create, update, search/filter, and delete micro-skills with active-reference protection. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF02-F05` – `TC-WF02-F08` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF02-F05` – `UT-WF02-F08` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F05 | Verify creating a micro-skill with parent competency | 1. Log in as Domain Expert and open Micro-skill tab.<br>2. Click "+ Create Micro-skill", enter Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.<br>3. Click "Create Micro-skill". | 1. Modal closes and success toast "Micro-skill Created" ("Registered {code}") appears.<br>2. The new skill appears with ACTIVE badge under selected competency. | 1. User is authenticated as Expert.<br>2. At least one Competency exists. |
| TC-WF02-F06 | Verify updating a micro-skill with parent competency | 1. Log in as Domain Expert and open Micro-skill tab.<br>2. Click "Edit" on existing a micro-skill, modify Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.<br>3. Click "Save Micro-skill". | 1. Modal closes and success toast "Micro-skill Updated" ("Saved changes to {code}") appears.<br>2. The newly updated skill appears with ACTIVE badge under selected competency. | 1. Edit Micro-skill modal is open.<br>2. A Micro-skill is already exists in catalog. |
| TC-WF02-F07 | Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles | 1. Identify an unassigned micro-skill and confirm deletion -> deletion succeeds.<br>2. Identify a micro-skill actively mapped to a Target Role level and attempt deletion. | 1. Unassigned skill is deleted from ontology catalog with toast "Micro-skill Deleted" ("Successfully deleted {code}").<br>2. In-use skill deletion is blocked with destructive toast "Cannot Delete Micro-skill": "Cannot delete micro-skill {code} because it is currently referenced by {n} active role requirements, prerequisites, or module outcomes." | 1. One unassigned skill and one assigned skill exist in organization. |
| TC-WF02-F08 | Verify searching micro-skills by keyword in the Micro-Skill page. | 1. Navigate to Micro-Skill Page.<br>2. In the search input, type a keyword in searchbar.<br>3. Inspect filtered results list.<br>4. Click on a competency row or "View Details" to open micro-skill overview. | 1. Table dynamically filters and displays only matching micro-skills.<br>2. Details modal opens displaying full information. | 1. Multiple micro-skills exist in the catalog. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF02-F05 – Verify creating a micro-skill with parent competency | `UT-WF02-F05` |
| TC-WF02-F06 – Verify updating a micro-skill with parent competency | `UT-WF02-F06` |
| TC-WF02-F07 – Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles | `UT-WF02-F07` |
| TC-WF02-F08 – Verify searching micro-skills by keyword in the Micro-Skill page. | `UT-WF02-F08` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF02-F05](#ut-wf02-f05-createmicroskill-create-micro-skill-with-validation-and-skill-provision) | createMicroSkill — Create micro-skill with validation and skill provision | Verify that creating a micro-skill validates non-blank code, name/description length (2-128 chars), and optional scope/provision, and rejects duplicate codes. | 1. Organization "org-1" exists in the knowledge graph catalog.<br>2. Micro-skill code "MS-KAFKA" is either available or already registered (duplicate case). | `MicroSkillService` | `createMicroSkill()` | 9 | 1 | 4 | 4 |
| [UT-WF02-F06](#ut-wf02-f06-updatemicroskill-update-existing-micro-skill-and-provision-settings) | updateMicroSkill — Update existing micro-skill and provision settings | Verify that updating an existing micro-skill validates code pattern, name/description length, optimistic version, and provision settings, and rejects duplicate codes. | 1. Micro-skill "ms-1" exists in organization "org-1".<br>2. Target code is available or used by another micro-skill (duplicate case). | `MicroSkillService` | `updateMicroSkill()` | 9 | 1 | 4 | 4 |
| [UT-WF02-F07](#ut-wf02-f07-deletemicroskill-delete-micro-skill-with-active-reference-guard) | deleteMicroSkill — Delete micro-skill with active-reference guard | Verify that deleting an unreferenced micro-skill succeeds, missing skill throws NoSuchElementException, referenced skill throws MicroSkillInUseException, and null organizationId throws NullPointerException. | 1. Unreferenced and referenced micro-skills exist in organization "org-1".<br>2. Non-existent micro-skill id is absent from the repository. | `MicroSkillService` | `deleteMicroSkill()` | 6 | 1 | 5 | 0 |
| [UT-WF02-F08](#ut-wf02-f08-searchmicroskills-search-and-filter-micro-skills-by-query-and-status) | searchMicroSkills — Search and filter micro-skills by query and status | Verify that searching micro-skills filters by organizationId, query keyword, and SkillStatus, returning matching records, an empty list on no match, or NullPointerException when organizationId is null. | 1. Organization "org-1" has ACTIVE and RETIRED micro-skills in the catalog.<br>2. Micro-skill "MS-KAFKA" is ACTIVE in organization "org-1". | `MicroSkillService` | `searchMicroSkills()` | 7 | 2 | 4 | 1 |
| **Total** | | | | | | **31** | 5 | 17 | 9 |

### 2.3 Unit Test Specifications

#### UT-WF02-F05 – createMicroSkill — Create micro-skill with validation and skill provision

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F05 (Sheet `TC-WF02-F05`) |
| Function Name | createMicroSkill — Create micro-skill with validation and skill provision |
| Class Name | `MicroSkillService` |
| Method Signature | `MicroSkill createMicroSkill(CreateMicroSkillCommand command)` |
| Test Class | `MicroSkillServiceTest` |
| Test Requirement | Verify that creating a micro-skill validates non-blank code, name/description length (2-128 chars), and optional scope/provision, and rejects duplicate codes. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 90 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 1 | 4 | 4 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Organization "org-1" exists; micro-skill code "MS-KAFKA" is not yet registered | O |  | O | O | O | O | O | O | O |
|  |  | Micro-skill code "MS-KAFKA" already exists in organization "org-1" |  | O |  |  |  |  |  |  |  |
|  |  | Knowledge graph catalog is available | O | O | O | O | O | O | O | O | O |
|  | **Code** | MS-KAFKA | O |  |  | O | O | O | O | O | O |
|  |  | MS-KAFKA (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "" |  |  | O |  |  |  |  |  |  |
|  | **Name** | Apache Kafka Producers & Consumers | O | O | O |  |  |  | O | O | O |
|  |  | Py (Boundary min 2 chars) |  |  |  | O |  |  |  |  |  |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  |  | Enterprise Python systems programming and asynchronous architecture framework design and implementation for distributed systems. (128 chars) |  |  |  |  |  | O |  |  |  |
|  | **Description** | Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka. | O | O | O | O | O | O |  |  | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Structured logging, Micrometer metrics, health checks, and distributed tracing with OpenTelemetry across modern backend systems. (Boundary max 128 char) |  |  |  |  |  |  |  | O |  |
|  | **provision** | SkillProvision (MODULE_ONLY / CERTIFICATE_ONLY levels) | O | O | O | O | O | O | O | O |  |
|  |  | SkillProvision.empty() (default) |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | MicroSkill (persisted with ACTIVE status and generated UUID) | O |  |  | O |  | O |  | O | O |
|  |  | None (throws exception) |  | O | O |  | O |  | O |  |  |
|  | **Exception** | None | O |  |  | O |  | O |  | O | O |
|  |  | DuplicateMicroSkillException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |
|  | **Log message** | None (no error logged; returns saved MicroSkill) | O |  |  | O |  | O |  | O | O |
|  |  | Micro-skill with code 'MS-KAFKA' already exists in organization 'org-1' |  | O |  |  |  |  |  |  |  |
|  |  | code cannot be blank |  |  | O |  |  |  |  |  |  |
|  |  | Micro-skill name must be between 2 and 128 characters. |  |  |  |  | O |  |  |  |  |
|  |  | Micro-skill description must be between 2 and 128 characters. |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | B | A | B | A | B | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F06 – updateMicroSkill — Update existing micro-skill and provision settings

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F06 (Sheet `TC-WF02-F06`) |
| Function Name | updateMicroSkill — Update existing micro-skill and provision settings |
| Class Name | `MicroSkillService` |
| Method Signature | `MicroSkill updateMicroSkill(UpdateMicroSkillCommand command)` |
| Test Class | `MicroSkillServiceTest` |
| Test Requirement | Verify that updating an existing micro-skill validates code pattern, name/description length, optimistic version, and provision settings, and rejects duplicate codes. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 90 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 1 | 4 | 4 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Micro-skill "ms-1" exists in organization "org-1" and target code is available | O |  | O | O | O | O | O | O | O |
|  |  | Another micro-skill in organization "org-1" already uses code "MS-KAFKA" |  | O |  |  |  |  |  |  |  |
|  |  | Knowledge graph catalog is available | O | O | O | O | O | O | O | O | O |
|  | **Code** | MS-KAFKA | O |  |  | O | O | O | O | O | O |
|  |  | MS-KAFKA (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "!" (invalid code: <2 chars or disallowed characters) |  |  | O |  |  |  |  |  |  |
|  | **Name** | Apache Kafka Producers & Consumers | O | O | O |  |  |  | O | O | O |
|  |  | Py (Boundary min 2 chars) |  |  |  | O |  |  |  |  |  |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  |  | Enterprise Python systems programming and asynchronous architecture framework design and implementation for distributed systems. (128 chars) |  |  |  |  |  | O |  |  |  |
|  | **Description** | Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka. | O | O | O | O | O | O |  |  | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Structured logging, Micrometer metrics, health checks, and distributed tracing with OpenTelemetry across modern backend systems. (Boundary max 128 char) |  |  |  |  |  |  |  | O |  |
|  | **provision** | SkillProvision (updated passing mode per level) | O | O | O | O | O | O | O | O |  |
|  |  | null (keep existing provision) |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | MicroSkill (updated and persisted) | O |  |  | O |  | O |  | O | O |
|  |  | None (throws exception) |  | O | O |  | O |  | O |  |  |
|  | **Exception** | None | O |  |  | O |  | O |  | O | O |
|  |  | DuplicateMicroSkillException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |
|  | **Log message** | None (no error logged; returns updated MicroSkill) | O |  |  | O |  | O |  | O | O |
|  |  | Micro-skill with code 'MS-KAFKA' already exists in organization 'org-1' |  | O |  |  |  |  |  |  |  |
|  |  | Micro-skill code must be 2-64 characters and only contain letters, numbers, hyphens, and underscores. |  |  | O |  |  |  |  |  |  |
|  |  | Micro-skill name must be between 2 and 128 characters. |  |  |  |  | O |  |  |  |  |
|  |  | Micro-skill description must be between 2 and 128 characters. |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | B | A | B | A | B | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F07 – deleteMicroSkill — Delete micro-skill with active-reference guard

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F07 (Sheet `TC-WF02-F07`) |
| Function Name | deleteMicroSkill — Delete micro-skill with active-reference guard |
| Class Name | `MicroSkillService` |
| Method Signature | `void deleteMicroSkill(String organizationId, MicroSkillId skillId)` |
| Test Class | `MicroSkillServiceTest` |
| Test Requirement | Verify that deleting an unreferenced micro-skill succeeds, missing skill throws NoSuchElementException, referenced skill throws MicroSkillInUseException, and null organizationId throws NullPointerException. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 55 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 1 | 5 | 0 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Micro-skill "MS-KAFKA" exists in organization "org-1" with no active references | O |  |  |  |  |  |
|  |  | Micro-skill "MS-KAFKA" exists in organization "org-1" and is referenced by active TargetRoles or Prerequisites |  |  | O | O | O |  |
|  |  | Micro-skill "99999999-9999-9999-9999-999999999999" does not exist in organization "org-1" |  | O |  |  |  |  |
|  | **skillId** | "11111111-1111-1111-1111-111111111111" (existing MS-KAFKA) | O |  | O | O | O | O |
|  |  | "99999999-9999-9999-9999-999999999999" (not in repository) |  | O |  |  |  |  |
|  | **organizationId** | "org-1" | O | O | O | O | O |  |
|  |  | null |  |  |  |  |  | O |
|  | **dependencies** | [] (no active references) | O | O |  |  |  | O |
|  |  | ["TargetRole: DEVOPS-ENG", "Prerequisite: MS-DOCKER"] (referenced) |  |  | O | O | O |  |
| **Confirm** | **Return** | void (microSkillRepository.delete invoked) | O |  |  |  |  |  |
|  |  | None (throws exception) |  | O | O | O | O | O |
|  | **Exception** | None | O |  |  |  |  |  |
|  |  | NoSuchElementException |  | O |  |  |  |  |
|  |  | MicroSkillInUseException |  |  | O | O | O |  |
|  |  | NullPointerException |  |  |  |  |  | O |
|  | **Log message** | None (micro-skill deleted) | O |  |  |  |  |  |
|  |  | MicroSkill not found with id: 99999999-9999-9999-9999-999999999999 |  | O |  |  |  |  |
|  |  | Cannot delete micro-skill MS-KAFKA because it is still referenced by: TargetRole: DEVOPS-ENG; Prerequisite: MS-DOCKER. Remove these references first. |  |  | O | O | O |  |
|  |  | organizationId cannot be null |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |

#### UT-WF02-F08 – searchMicroSkills — Search and filter micro-skills by query and status

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F08 (Sheet `TC-WF02-F08`) |
| Function Name | searchMicroSkills — Search and filter micro-skills by query and status |
| Class Name | `MicroSkillService` |
| Method Signature | `List<MicroSkill> searchMicroSkills(String organizationId, String query, SkillStatus status)` |
| Test Class | `MicroSkillServiceTest` |
| Test Requirement | Verify that searching micro-skills filters by organizationId, query keyword, and SkillStatus, returning matching records, an empty list on no match, or NullPointerException when organizationId is null. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 65 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 2 | 4 | 1 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Organization "org-1" has ACTIVE and RETIRED micro-skills in the knowledge graph catalog | O | O | O | O | O | O |  |
|  |  | Micro-skill "MS-KAFKA" ("Apache Kafka Producers & Consumers") is ACTIVE in organization "org-1" | O | O | O | O | O | O |  |
|  |  | Knowledge graph catalog is available | O | O | O | O | O | O | O |
|  | **query** | "MS-KAFKA" | O |  |  |  | O |  | O |
|  |  | "MS-INVALID99" |  | O |  |  |  |  |  |
|  |  | "Invalid name" |  |  | O |  |  |  |  |
|  |  | "Invalid description" |  |  |  | O |  |  |  |
|  |  | null (return all in status) |  |  |  |  |  | O |  |
|  | **status** | null (all statuses) | O | O | O | O |  |  | O |
|  |  | SkillStatus.ACTIVE |  |  |  |  | O |  |  |
|  |  | SkillStatus.RETIRED |  |  |  |  |  | O |  |
|  | **organizationId** | "org-1" | O | O | O | O | O | O |  |
|  |  | null |  |  |  |  |  |  | O |
| **Confirm** | **Return** | List<MicroSkill> (non-empty matching list) | O |  |  |  | O |  |  |
|  |  | List<MicroSkill> (empty list []) |  | O | O | O |  | O |  |
|  |  | None (throws exception) |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O | O | O | O |  |
|  |  | NullPointerException |  |  |  |  |  |  | O |
|  | **Log message** | None (returns matching List<MicroSkill>) | O | O | O | O | O | O |  |
|  |  | organizationId cannot be null |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | N | B | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

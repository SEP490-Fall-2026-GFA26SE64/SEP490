# Competency Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Competency Management |
| Test requirement | Verify that Domain Experts can create, edit, search/filter, and delete competencies with link integrity enforcement. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF02-F01` – `TC-WF02-F04` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF02-F01` – `UT-WF02-F04` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F01 | Verify creating a competency successfully with valid required fields | 1. Log in as Domain Expert.<br>2. Navigate to "Competencies" tab on Ontology page.<br>3. Click "Create", enter Code, Name, Description.<br>4. Click "Create Competency" submit button. | 1. Modal closes and success toast "Competency Created" ("Registered {code}...") appears.<br>2. The new competency appears in the catalog with code, name, and department/job position.<br>3. Edit modal saves updates and displays success toast "Competency Updated". | 1. User is authenticated as Expert.<br>2. Organization workspace is active. |
| TC-WF02-F02 | Verify editing a competency successfully with valid required fields | 1. Log in as Domain Expert.<br>2. Navigate to "Competencies" tab on Ontology page.<br>3. Click "Edit" on existing competency, enter Code, Name, Description.<br>4. Click "Save Competency" submit button. | 1. Modal closes and success toast "Competency Updated" appears.<br>2. The newly updated competency appears in the catalog with code, name, and department/job position. | 1. Edit Competency modal is open.<br>2. At least one competency already exists in database. |
| TC-WF02-F03 | Verify searching competencies by keyword in the Competency page. | 1. Navigate to Competencies Page.<br>2. In the search input, type a keyword in the searchbar.<br>3. Inspect filtered results list.<br>4. Click on a competency row or "View Details" to open competency overview. | 1. Table dynamically filters and displays only matching competencies.<br>2. Details modal opens displaying full description, department/job position metadata, and "MEMBER MICRO-SKILLS" list. | 1. Multiple competencies exist in the catalog. |
| TC-WF02-F04 | Verify deleting a competency with deletion integrity rules. | 1. Select an unused/isolated competency and click "Delete".<br>2. Confirm deletion in prompt -> competency is removed.<br>3. Select a competency that has active child micro-skills assigned and attempt to delete. | 1. Isolated unused competency is deleted cleanly from catalog and Neo4j graph with toast "Competency Deleted" ("Successfully removed {code}").<br>2. Competency with active micro-skills will be blocked and show a error toast "Cannot Delete Competency". | 1. User is authenticated as Expert.<br>2. Test competencies (isolated and linked) exist. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF02-F01 – Verify creating a competency successfully with valid required fields | `UT-WF02-F01` |
| TC-WF02-F02 – Verify editing a competency successfully with valid required fields | `UT-WF02-F02` |
| TC-WF02-F03 – Verify searching competencies by keyword in the Competency page. | `UT-WF02-F03` |
| TC-WF02-F04 – Verify deleting a competency with deletion integrity rules. | `UT-WF02-F04` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF02-F01](#ut-wf02-f01-createcompetency-create-competency-and-link-micro-skills) | createCompetency — Create competency and link micro-skills | Verify that creating a competency validates code, name, and description rules, auto-generates a code when blank, links micro-skills, and rejects duplicate codes or invalid lengths. | 1. Organization "org-1" exists in catalog.<br>2. Target competency code is either available or already registered (duplicate case).<br>3. Referenced micro-skill exists when linking. | `CompetencyService` | `createCompetency()` | 9 | 2 | 3 | 4 |
| [UT-WF02-F02](#ut-wf02-f02-updatecompetency-update-existing-competency-fields-and-skill-links) | updateCompetency — Update existing competency fields and skill links | Verify that updating an existing competency validates name/description length, preserves existing code when blank, updates micro-skill links, and rejects duplicate codes. | 1. Competency "comp-1" exists in organization "org-1".<br>2. Target code is available or used by another competency (duplicate case).<br>3. Referenced micro-skill exists when linking. | `CompetencyService` | `updateCompetency()` | 9 | 2 | 3 | 4 |
| [UT-WF02-F03](#ut-wf02-f03-listcompetencies-search-and-filter-competencies-by-keyword-and-scope) | listCompetencies — Search and filter competencies by keyword and scope | Verify that listing competencies filters by organizationId, search keyword, departmentId, and jobPositionCode, returning matching records or an empty list when no match exists. | 1. Organization "org-1" has active competencies across departments and job positions.<br>2. Competency "COMP-API" exists in Software Engineering / Backend Engineer. | `CompetencyService` | `listCompetencies()` | 9 | 3 | 5 | 1 |
| [UT-WF02-F04](#ut-wf02-f04-deletecompetency-delete-competency-with-link-integrity-guard) | deleteCompetency — Delete competency with link integrity guard | Verify that deleting an unlinked competency succeeds, deleting a non-existent id is a no-op, and deleting a competency still linked to micro-skills or target roles throws IllegalStateException. | 1. Unlinked and linked competencies exist in organization "org-1".<br>2. Non-existent competency id is absent from the repository. | `CompetencyService` | `deleteCompetency()` | 6 | 1 | 3 | 2 |
| **Total** | | | | | | **33** | 8 | 14 | 11 |

### 2.3 Unit Test Specifications

#### UT-WF02-F01 – createCompetency — Create competency and link micro-skills

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F01 (Sheet `TC-WF02-F01`) |
| Function Name | createCompetency — Create competency and link micro-skills |
| Class Name | `CompetencyService` |
| Method Signature | `CompetencyRecord createCompetency(String organizationId, String code, String name, String description, List<String> skillIds, String levelId)` |
| Test Class | `CompetencyServiceTest` |
| Test Requirement | Verify that creating a competency validates code, name, and description rules, auto-generates a code when blank, links micro-skills, and rejects duplicate codes or invalid lengths. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 2 | 3 | 4 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Organization "org-1" exists; competency code "COMP-MSG" is not yet registered | O |  | O | O | O | O | O | O | O |
|  |  | Competency code "COMP-MSG" already exists in organization "org-1" |  | O |  |  |  |  |  |  |  |
|  |  | Micro-skill "MS-REST-DESIGN" exists in organization "org-1" |  |  |  |  |  |  | O | O | O |
|  | **Code** | COMP-MSG | O |  |  | O | O | O | O | O | O |
|  |  | COMP-MSG (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "" (blank -> auto-generates COMP-GEN-xxxx) |  |  | O |  |  |  |  |  |  |
|  | **Name** | Deep Learning | O | O | O |  |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  | O |  |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  | **Description** | Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers. | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience. (Boundary max 128 char) |  |  |  |  |  | O |  |  |  |
|  | **Micro-skills** | "" | O | O | O | O | O | O |  |  |  |
|  |  | MS-REST-DESIGN |  |  |  |  |  |  | O | O | O |
| **Confirm** | **Return** | CompetencyRecord (persisted with ACTIVE status) | O |  | O | O |  | O |  | O | O |
|  |  | None (throws exception) |  | O |  |  | O |  | O |  |  |
|  | **Exception** | DuplicateCompetencyException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  |  |  | O |  | O |  |  |
|  |  | None | O |  | O | O |  | O |  | O | O |
|  | **Log message** | None (no error logged; returns saved CompetencyRecord) | O |  | O | O |  | O |  | O | O |
|  |  | Competency with code 'COMP-MSG' already exists in organization 'org-1' |  | O |  |  |  |  |  |  |  |
|  |  | Competency name must be between 2 and 128 characters. |  |  |  |  | O |  |  |  |  |
|  |  | Competency description must be between 2 and 128 characters. |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | B | B | A | B | A | N | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F02 – updateCompetency — Update existing competency fields and skill links

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F02 (Sheet `TC-WF02-F02`) |
| Function Name | updateCompetency — Update existing competency fields and skill links |
| Class Name | `CompetencyService` |
| Method Signature | `CompetencyRecord updateCompetency(String organizationId, String id, String code, String name, String description, List<String> skillIds)` |
| Test Class | `CompetencyServiceTest` |
| Test Requirement | Verify that updating an existing competency validates name/description length, preserves existing code when blank, updates micro-skill links, and rejects duplicate codes. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 2 | 3 | 4 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Competency "comp-1" exists in organization "org-1" and target code is available | O |  | O | O | O | O | O | O | O |
|  |  | Another competency in organization "org-1" already uses code "COMP-MSG" |  | O |  |  |  |  |  |  |  |
|  |  | Micro-skill "MS-REST-DESIGN" exists in organization "org-1" |  |  |  |  |  |  | O | O | O |
|  | **Code** | COMP-MSG | O |  |  | O | O | O | O | O | O |
|  |  | COMP-MSG (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "" (blank -> preserves existing competency code) |  |  | O |  |  |  |  |  |  |
|  | **Name** | Messaging & Event-Driven Integration | O | O | O |  |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  | O |  |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  | **Description** | Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers. | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience. (Boundary max 128 char) |  |  |  |  |  | O |  |  |  |
|  | **Micro-skills** | "" | O | O | O | O | O | O |  |  |  |
|  |  | MS-REST-DESIGN |  |  |  |  |  |  | O | O | O |
| **Confirm** | **Return** | CompetencyRecord (updated and persisted) | O |  | O | O |  | O |  | O | O |
|  |  | None (throws exception) |  | O |  |  | O |  | O |  |  |
|  | **Exception** | DuplicateCompetencyException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  |  |  | O |  | O |  |  |
|  |  | None | O |  | O | O |  | O |  | O | O |
|  | **Log message** | None (no error logged; returns updated CompetencyRecord) | O |  | O | O |  | O |  | O | O |
|  |  | Competency with code 'COMP-MSG' already exists in organization 'org-1' |  | O |  |  |  |  |  |  |  |
|  |  | Competency name must be between 2 and 128 characters. |  |  |  |  | O |  |  |  |  |
|  |  | Competency description must be between 2 and 128 characters. |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | B | B | A | B | A | N | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F03 – listCompetencies — Search and filter competencies by keyword and scope

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F03 (Sheet `TC-WF02-F03`) |
| Function Name | listCompetencies — Search and filter competencies by keyword and scope |
| Class Name | `CompetencyService` |
| Method Signature | `List<CompetencyRecord> listCompetencies(String organizationId, String search, String departmentId, String jobPositionCode)` |
| Test Class | `CompetencyServiceTest` |
| Test Requirement | Verify that listing competencies filters by organizationId, search keyword, departmentId, and jobPositionCode, returning matching records or an empty list when no match exists. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 75 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 3 | 5 | 1 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Organization "org-1" has active competencies across Software Engineering and People & Learning departments | O | O | O | O | O | O | O | O | O |
|  |  | Competency "COMP-API" ("REST API Design & Security") belongs to Software Engineering / Backend Engineer | O | O | O | O | O | O | O | O | O |
|  | **search** | COMP-API | O |  | O | O | O | O | O | O | O |
|  |  | COMP-INVALID-99 |  | O |  |  |  |  |  |  |  |
|  |  | REST API Design & Security | O | O |  | O | O | O | O | O | O |
|  |  | Invalid name |  |  | O |  |  |  |  |  |  |
|  |  | Designs consistent, versioned REST APIs and secures them with Spring Security, OAuth2 and JWT. | O | O | O |  | O | O | O | O | O |
|  |  | Invalid description |  |  |  | O |  |  |  |  |  |
|  | **Scope Filters** | Software Engineering | O | O | O | O |  | O | O | O | O |
|  |  | People & Learning |  |  |  |  | O |  |  |  |  |
|  |  | Backend Engineer | O | O | O | O | O |  | O | O | O |
|  |  | Human Resources Specialist |  |  |  |  |  | O |  |  |  |
|  | **organizationId** | "org-1" (valid tenant with competencies) | O | O | O | O | O | O | O |  |  |
|  |  | "org-1" with search = null, departmentId = null (all competencies) |  |  |  |  |  |  |  | O |  |
|  |  | "org-empty" (organization with no competencies) |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | List<CompetencyRecord> (non-empty matching list) | O |  |  |  |  |  | O | O |  |
|  |  | List<CompetencyRecord> (empty list []) |  | O | O | O | O | O |  |  | O |
|  | **Log message** | None (returns matching CompetencyRecord list; no exception) | O |  |  |  |  |  | O | O |  |
|  |  | None (returns empty list []; no exception) |  | O | O | O | O | O |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A | A | N | N | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |  |  |

#### UT-WF02-F04 – deleteCompetency — Delete competency with link integrity guard

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF02-F04 (Sheet `TC-WF02-F04`) |
| Function Name | deleteCompetency — Delete competency with link integrity guard |
| Class Name | `CompetencyService` |
| Method Signature | `void deleteCompetency(String organizationId, String id)` |
| Test Class | `CompetencyServiceTest` |
| Test Requirement | Verify that deleting an unlinked competency succeeds, deleting a non-existent id is a no-op, and deleting a competency still linked to micro-skills or target roles throws IllegalStateException. |
| Created By | Nguyễn Anh Khôi |
| Executed By | Nguyễn Anh Khôi |
| Lines of Code | 55 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 1 | 3 | 2 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Competency "comp-api-1" exists in organization "org-1" with no linked micro-skills or target role bindings | O |  |  |  |  |  |
|  |  | Competency "comp-nonexistent" does not exist in organization "org-1" |  | O |  |  |  |  |
|  |  | Competency "comp-api-1" exists in organization "org-1" and is still linked to micro-skills and/or target role bindings |  |  | O | O | O | O |
|  | **competencyId** | "comp-api-1" (existing competency) | O |  | O | O | O | O |
|  |  | "comp-nonexistent" (not in repository) |  | O |  |  |  |  |
|  | **roleBindings** | 0 (no target role bindings) | O | O | O |  |  | O |
|  |  | 1 (referenced by 1 target role binding) |  |  |  | O | O |  |
|  | **linkedSkills** | 0 (no linked micro-skills) | O | O |  | O |  |  |
|  |  | 1 (linked to 1 micro-skill) |  |  | O |  | O | O |
| **Confirm** | **Return** | void (repository.deleteById invoked) | O | O |  |  |  |  |
|  |  | None (throws IllegalStateException) |  |  | O | O | O | O |
|  | **Exception** | IllegalStateException |  |  | O | O | O | O |
|  |  | None | O | O |  |  |  |  |
|  | **Log message** | Cannot delete competency because it is still linked to: 1 micro-skill(s). Unlink them first. |  |  | O |  |  | O |
|  |  | Cannot delete competency because it is still linked to: 1 target role binding(s). Unlink them first. |  |  |  | O |  |  |
|  |  | Cannot delete competency because it is still linked to: 1 micro-skill(s) and 1 target role binding(s). Unlink them first. |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | A | A | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 | 03/12/2026 |
|  | **Defect ID** |  |  |  |  |  |  |  |

# Target Role & Competency Ontology (WF-02) – Test Cases

| Item | Value |
| --- | --- |
| Feature | Target Role Authoring, Competency Ontology & Knowledge Graph (WF-02) |
| Test requirement | Verify all 20 WF-02 unit test cases across Competencies Management, Micro-Skills & Prerequisites, Target Roles Lifecycle, and Interactive Knowledge Graph. |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF02-F01 | Verify creating a competency successfully with valid required fields | 1. Log in as Domain Expert.<br>2. Navigate to "Competencies" tab on Ontology page.<br>3. Click "Create", enter Code, Name, Description.<br>4. Click "Create Competency" submit button. | 1. Modal closes and success toast "Competency Created" ("Registered {code}...") appears.<br>2. The new competency appears in the catalog with code, name, and department/job position.<br>3. Edit modal saves updates and displays success toast "Competency Updated". | 1. User is authenticated as Expert.<br>2. Organization workspace is active. |
| TC-WF02-F02 | Verify editting a competency successfully with valid required fields | 1. Log in as Domain Expert.<br>2. Navigate to "Competencies" tab on Ontology page.<br>3. Click "Edit" on existing competency, enter Code, Name, Description.<br>4. Click "Save Competency" submit button. | 1. Modal closes and success toast "Competency Updated" appears.<br>2. The newly updated competency appears in the catalog with code, name, and department/job position. | 1. Edit Competency modal is open.<br>2. At least one competency already exists in database. |
| TC-WF02-F03 | Verify searching competencies by keyword in the Competency page. | 1. Navigate to Competencies Page.<br>2. In the search input, type a keyword in the searchbar.<br>3. Inspect filtered results list.<br>4. Click on a competency row or "View Details" to open competency overview. | 1. Table dynamically filters and displays only matching competencies.<br>2. Details modal opens displaying full description, department/job position metadata, and "MEMBER MICRO-SKILLS" list. | 1. Multiple competencies exist in the catalog. |
| TC-WF02-F04 | Verify deleting a competency with deletion integrity rules. | 1. Select an unused/isolated competency and click "Delete".<br>2. Confirm deletion in prompt -> competency is removed.<br>3. Select a competency that has active child micro-skills assigned and attempt to delete. | 1. Isolated unused competency is deleted cleanly from catalog and Neo4j graph with toast "Competency Deleted" ("Successfully removed {code}").<br>2. Competency with active micro-skills will be blocked and show a error toast "Cannot Delete Competency". | 1. User is authenticated as Expert.<br>2. Test competencies (isolated and linked) exist. |
| TC-WF02-F05 | Verify creating a micro-skill with parent competency | 1. Log in as Domain Expert and open Micro-skill tab.<br>2. Click "+ Create Micro-skill", enter Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.<br>3. Click "Create Micro-skill". | 1. Modal closes and success toast "Micro-skill Created" ("Registered {code}") appears.<br>2. The new skill appears with ACTIVE badge under selected competency. | 1. User is authenticated as Expert.<br>2. At least one Competency exists. |
| TC-WF02-F06 | Verify updating a micro-skill with parent competency | 1. Log in as Domain Expert and open Micro-skill tab.<br>2. Click "Edit" on existing a micro-skill, modify Code, Name, Description, and select Parent Competency and select ways to verify passing condition for each knowledge level.<br>3. Click "Save Micro-skill". | 1. Modal closes and success toast "Micro-skill Updated" ("Saved changes to {code}") appears.<br>2. The newly updated skill appears with ACTIVE badge under selected competency. | 1. Edit Micro-skill modal is open.<br>2. A Micro-skill is already exists in catalog. |
| TC-WF02-F07 | Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles | 1. Identify an unassigned micro-skill and confirm deletion -> deletion succeeds.<br>2. Identify a micro-skill actively mapped to a Target Role level and attempt deletion. | 1. Unassigned skill is deleted from ontology catalog with toast "Micro-skill Deleted" ("Successfully deleted {code}").<br>2. In-use skill deletion is blocked with destructive toast "Cannot Delete Micro-skill": "Cannot delete micro-skill {code} because it is currently referenced by {n} active role requirements, prerequisites, or module outcomes." | 1. One unassigned skill and one assigned skill exist in organization. |
| TC-WF02-F08 | Verify searching micro-skills by keyword in the Micro-Skill page. | 1. Navigate to Micro-Skill Page.<br>2. In the search input, type a keyword in searchbar.<br>3. Inspect filtered results list.<br>4. Click on a competency row or "View Details" to open micro-skill overview. | 1. Table dynamically filters and displays only matching micro-skills.<br>2. Details modal opens displaying full information. | 1. Multiple mciro-skills exist in the catalog. |
| TC-WF02-F09 | Verify creating directed skill prerequisite edge with required knowledge levels | 1. Navigate to "Prerequisites" tab/section.<br>2. Click "+ Add Prerequisite".<br>3. Select Dependent/Source Skill and Prerequisite/Target Skill.<br>4. Click "Save Prerequisite". | 1. Modal closes and success toast "Prerequisite Edge Created" appears.<br>2. Directed relationship [:HAS_SKILL_PREREQUISITE] is stored in Neo4j.<br>3. Edge appears in prerequisites list and in interactive knowledge graph. | 1. Both source and target skills exist and are distinct. |
| TC-WF02-F10 | Verify L&D Manager creates Role and assigns Domain Expert | 1. Log in as L&D Manager and navigate to Roles.<br>2. Click "Create" to open the Role creation modal.<br>3. Enter Role Code, Role Title,and define Levels with durations and descriptions.<br>4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged). | 1. Role is created in DRAFT / STAGED with defined level hierarchy.<br>2. Dispatched role (SENT) appears in the assigned Expert's queue. | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. |
| TC-WF02-F11 | Verify L&D Manager edit existing Role with the DRAFT/STAGED status | 1. Log in as L&D Manager and navigate to Roles.<br>2. Click "Edit" to open the Role edit modal.<br>3. Modify Role Code, Role Title,and define Levels with durations, descriptions.<br>4. Assign an eligible Domain Expert and click "Create & Send to Expert" (or save as Draft/Staged). | 1. Role is modified and still keep the status DRAFT / STAGED with defined level hierarchy.<br>2. Dispatched role (SENT) appears in the assigned Expert's queue. | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. |
| TC-WF02-F12 | Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level | 1. Log in as assigned Expert and open assigned role in SENT status.<br>2. Select a level tab.<br>3. Add Competencies and micro-skills.<br>4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.<br>5. Click "Save Draft" / "Submitted To L&D Manager". | 1. Adding a competency successfully to the level; micro-skills are mapped to the specific level.<br>2. Clicking "Save Draft" persists configuration and shows toast "Draft Saved" ("Draft configuration for {title} (v{version}) saved successfully.").<br>3. Clicking "Submit To L&D Manager" persists configuration and shows toast "Role Submit To L&D Manager". | 1. Target role is dispatched to the Expert in SENT status. |
| TC-WF02-F13 | Verify L&D Manager review with revision feedback | 1. Expert clicks "Submit to L&D Manager" -> role transitions to SUBMITTED.<br>2. L&D Manager opens View Details, clicks "Return for Revision", enters feedback, and clicks "Confirm Return".<br>3. Role status transitions to REJECTED. | 1. Expert submission shows toast "Configuration Submitted to L&D Manager".<br>2. Returning without feedback triggers toast "Revision Feedback Required". | 1. Target role is submitted by Expert. |
| TC-WF02-F14 | Verify Exert Reconfigure Role with the REJECTED status | 1. Log in as assigned Expert and open assigned role in REJECTED status with revision reason.<br>2. Select a level tab.<br>3. Add Competencies and micro-skills base on revision reason.<br>4. Select Required Knowledge Levels (Foundation, Intermediate, Advanced) for each micro-skill.<br>5. Click "Save Draft" or "Re-submit to L&D Manager". | 1. Role is modified and still keep the status REJECTED with defined level hierarchy.<br>2. Dispatched role (Submitted) appears in the assigned Expert's queue. | 1. Expert is on the Role Configuration screen. |
| TC-WF02-F15 | Verify L&D Manager publishes approved role | 1. L&D Manager opens View Details on a SUBMITTED role and clicks "Approve & Publish".<br>2. Role transitions to PUBLISHED; direct editing is locked (immutable). | 1. Role publishes with toast "Target Role published" and status badge PUBLISHED.<br>2. Published role cannot be directly edited. | 1. Role is fully configured in SUBMITTED status. |
| TC-WF02-F16 | Verify L&D Manager unpublishes approved role | 1. Log in as L&D Manager and click "Unpublish Target Role" on a published role -> confirm dialog -> role transitions to UNPUBLISHED.<br>2. Log in as Domain Expert and inspect the same role -> see role as "UNPUBLISHED". | 1. L&D Manager unpublishes the role with toast "Target Role Unpublished".<br>2. Expert see the role with the status UNPUBLISHED. | 1. A target role is in PUBLISHED status. |
| TC-WF02-F17 | Verify L&D Manager and Domain Expert can create predecessor of PUBLISHED/UNPUBLISHED role | 1. Log in as Domain Expert or L&D Manager <br>2. Click "Create Next Version Draft" on the published/unpublished role row to spawn v1.1. | 1. Clicking "Create Next Version Draft" creates v1.1 in DRAFT with toast "Next Version Draft Created" while previous version still keep their status.<br>2. Successor drafts can still created from PUBLISHED/UNPUBLISHED roles for future revisions.<br>3. Verify predecessor role inherits all previous levels, competencies, and skills in DRAFT status. | 1. A target role is in PUBLISHED/UNPUBLISHED status. |
| TC-WF02-F18 | Verify viewing graph with existing competencies and micro-skills. | 1. Log in as Expert and open "Explore Graph" tab on Ontology page.<br>2. Drag and drop a Target Role node onto the "Interactive Ontology Playground" canvas.<br>3. Click "Neighbors" button to expand connected nodes.<br>4. Use Zoom In, Zoom Out, and "Fit to Viewport" controls. | 1. Canvas ("Interactive Ontology Playground") initializes cleanly with action toolbar.<br>2. Expanding neighbors shows toast "Neighbors Expanded" (or "All Neighbors Already Visible") and renders Levels, Competencies, and Micro-skills.<br>3. Directed edges ([:REQUIRES_SKILL], [:HAS_LEVEL]) render with distinctive color-coded markers. | 1. Target role with linked competencies and skills exists in Neo4j. |
| TC-WF02-F19 | Verify linking two micro-skills with directed prerequisite relationship on canvas | 1. Place two unlinked micro-skills on canvas.<br>2. Select source skill, click "Connect", and click target skill.<br>3. Select relationship type (HAS_SKILL_PREREQUISITE) and confirm. | 1. A directed arrow edge appears between the two nodes with label HAS_SKILL_PREREQUISITE and toast "Prerequisite Saved".<br>2. Attempting a self-loop shows toast "Self-Loop Disallowed" ("A node cannot form a prerequisite or membership relationship with itself.").<br>3. Neo4j graph database is updated immediately with the new directed edge. | 1. Two unlinked micro-skills are placed on the canvas. |
| TC-WF02-F20 | Verify linking competency with micro-skill | 1. Place two unlinked micro-skills on canvas.<br>2. Select competency, click "Connect", and click micro-skill.<br>3. Select relationship type (HAS_SKILL) and confirm. | 1. A directed arrow edge appears between the two nodes with label HAS_SKILL and toast "Relations Saved".<br>2. Neo4j graph database is updated immediately with the new directed edge. | 1. Unlinked competency and micro-skill are placed on the canvas. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID. All 20 decision tables strictly match [`Report5_TC-WF02_Unit Test.xlsx`](../excel/Report5_TC-WF02_Unit%20Test.xlsx).

### TC-WF02-F01 – Verify creating a competency successfully with valid required fields

| Function Code | TC-WF02-F01 | Function Name | Verify creating a competency successfully with valid required fields |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can create a competency and its relationship with micro-skills | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 2 / 4 / 3 | 9 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. User is authenticated as Expert.<br>2. Organization workspace is active. | O | O | O | O | O | O | O | O | O |
|  | Code | COMP-MSG | O |  |  | O | O | O | O | O | O |
|  |  | COMP-MSG (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "" |  |  | O |  |  |  |  |  |  |
|  | Name | Deep Learning | O | O | O |  |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  | O |  |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  | Description | Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers. | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience. (Boundary max 128 char) |  |  |  |  |  | O |  |  |  |
|  | Micro-skills | "" | O | O | O | O | O | O |  |  |  |
|  |  | MS-REST-DESIGN |  |  |  |  |  |  | O | O | O |
| **Confirm** | Return | T | O |  |  | O |  | O |  | O | O |
|  |  | F |  | O | O |  | O |  | O |  |  |
|  | Exception | DuplicateCompetencyException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |
|  |  | IllegalStateException |  |  |  |  |  |  |  |  |  |
|  | Log message | Competency Created: Registered COMP-MSG successfully. | O |  |  | O |  | O |  | O | O |
|  |  | Duplicate Competency Code: A competency with code "COMP-MSG" already exists in this organization. |  | O |  |  |  |  |  |  |  |
|  |  | Validation Error: Competency code is strictly required. |  |  | O |  |  |  |  |  |  |
|  |  | Validation Error: Competency name and description must be between 2 and 128 characters. |  |  |  |  | O |  | O |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | B | A | N | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |  |

### TC-WF02-F02 – Verify editting a competency successfully with valid required fields

| Function Code | TC-WF02-F02 | Function Name | Verify editting a competency successfully with valid required fields |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can edit a existing competency and its relationship with micro-skills | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 2 / 4 / 3 | 9 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Edit Competency modal is open.<br>2. At least one competency already exists in database. | O | O | O | O | O | O | O | O | O |
|  | Code | COMP-MSG | O |  |  | O | O | O | O | O | O |
|  |  | COMP-MSG (Duplicate) |  | O |  |  |  |  |  |  |  |
|  |  | "" |  |  | O |  |  |  |  |  |  |
|  | Name | Messaging & Event-Driven Integration | O | O | O |  |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  | O |  |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |  |
|  | Description | Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers. | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |
|  |  | Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience. (Boundary max 128 char) |  |  |  |  |  | O |  |  |  |
|  | Micro-skills | "" | O | O | O | O | O | O |  |  |  |
|  |  | MS-REST-DESIGN |  |  |  |  |  |  | O | O | O |
| **Confirm** | Return | T | O |  |  | O |  | O |  | O | O |
|  |  | F |  | O | O |  | O |  | O |  |  |
|  | Exception | DuplicateCompetencyException |  | O |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |
|  |  | IllegalStateException |  |  |  |  |  |  |  |  |  |
|  | Log message | Competency Updated: Saved changes to COMP-MSG. | O |  |  | O |  | O |  | O | O |
|  |  | Duplicate Competency Code: A competency with code "COMP-MSG" already exists in this organization. |  | O |  |  |  |  |  |  |  |
|  |  | Validation Error: Competency code is strictly required. |  |  | O |  |  |  |  |  |  |
|  |  | Validation Error: Competency name and description must be between 2 and 128 characters. |  |  |  |  | O |  | O |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | B | A | N | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |  |

### TC-WF02-F03 – Verify searching competencies by keyword in the Competency page.

| Function Code | TC-WF02-F03 | Function Name | Verify searching competencies by keyword in the Competency page. |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can view competencies and its relationship with micro-skills in competency table | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 9 | 0 | 0 | 4 / 5 / 0 | 9 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Multiple competencies exist in the catalog. | O | O | O | O | O | O | O | O | O |
|  | Searchbar |  |  |  |  |  |  |  |  |  |  |
|  | Code | COMP-API | O |  | O | O | O | O | O | O | O |
|  |  | COMP-INVALID-99 |  | O |  |  |  |  |  |  |  |
|  | Name | REST API Design & Security | O | O |  | O | O | O | O | O | O |
|  |  | Invalid name |  |  | O |  |  |  |  |  |  |
|  | Description | Designs consistent, versioned REST APIs and secures them with Spring Security, OAuth2 and JWT. | O | O | O |  | O | O | O | O | O |
|  |  | Invalid description |  |  |  | O |  |  |  |  |  |
|  | Filter |  |  |  |  |  |  |  |  |  |  |
|  | Department | Software Engineering | O | O | O | O |  | O | O | O | O |
|  |  | People & Learning |  |  |  |  | O |  |  |  |  |
|  | Job Position | Backend Engineer | O | O | O | O | O |  | O | O | O |
|  |  | Human Resources Specialist |  |  |  |  |  | O |  |  |  |
|  | Sort | Latest | O | O | O | O | O | O | O |  |  |
|  |  | Name (A-Z) |  |  |  |  |  |  |  | O |  |
|  |  | Code (A-Z) |  |  |  |  |  |  |  |  | O |
| **Confirm** | Return | T | O |  |  |  |  |  | O | O | O |
|  |  | F |  | O | O | O | O | O |  |  |  |
|  | Log message | Found list of competencies | O |  |  |  |  |  | O | O | O |
|  |  | No competencies match your search. |  | O | O | O | O | O |  |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | A | A | A | N | N | N |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |  |

### TC-WF02-F04 – Verify deleting a competency with deletion integrity rules.

| Function Code | TC-WF02-F04 | Function Name | Verify deleting a competency with deletion integrity rules. |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can delete a competency with deletion integrity rules | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 3 / 3 / 0 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. User is authenticated as Expert.<br>2. Test competencies (isolated and linked) exist. | O | O | O | O | O | O |
|  | Code | COMP-API | O |  | O | O |  | O |
|  |  | COMP-INVALID-99 |  | O |  |  | O |  |
|  | Delete Confirmation | Cancel |  |  |  | O | O | O |
|  |  | Delete Competency | O | O | O |  |  |  |
|  | Mapped Micro-skills | None | O | O |  | O | O |  |
|  |  | MS-REST-DESIGN |  |  | O |  |  | O |
| **Confirm** | Return | T | O |  |  |  |  |  |
|  |  | F |  | O | O | O | O | O |
|  | Exception | IllegalStateException |  |  | O |  |  |  |
|  |  | NoSuchElementException |  | O |  |  |  |  |
|  | Log message | Cannot Delete Competency |  | O | O |  |  |  |
|  |  | Competency Deleted | O |  |  |  |  |  |
|  |  | Action Cancelled |  |  |  | O | O | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | N | A | N |
|  | Passed/Failed |  | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |

### TC-WF02-F05 – Verify creating a micro-skill with parent competency

| Function Code | TC-WF02-F05 | Function Name | Verify creating a micro-skill with parent competency |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can create a micro-skill with its relationship with competencies and define a way to validate knowledge level | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 10 | 0 | 0 | 2 / 4 / 4 | 10 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. User is authenticated as Expert.<br>2. At least one Competency exists. | O | O | O | O | O | O | O | O | O | O |
|  | Code | MS-KAFKA | O |  |  | O | O | O | O | O | O | O |
|  |  | MS-KAFKA (Duplicate) |  | O |  |  |  |  |  |  |  |  |
|  |  | "" |  |  | O |  |  |  |  |  |  |  |
|  | Name | Apache Kafka Producers & Consumers | O | O | O |  |  |  | O | O | O | O |
|  |  | Py (Boundary min 2 chars) |  |  |  | O |  |  |  |  |  |  |
|  |  | "" |  |  |  |  | O |  |  |  |  |  |
|  |  | Enterprise Python systems programming and asynchronous architecture framework design and implementation for distributed systems. (128 chars) |  |  |  |  |  | O |  |  |  |  |
|  | Description | Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka. | O | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |  |
|  |  | Structured logging, Micrometer metrics, health checks, and distributed tracing with OpenTelemetry across modern backend systems. (Boundary max 128 char) |  |  |  |  |  |  |  | O |  |  |
|  | Competency Relation | COMP-API | O | O | O | O | O | O | O | O |  | O |
|  |  | "" |  |  |  |  |  |  |  |  | O |  |
|  | Knowledge Level | Foundation / Intermediate / Advanced (Configured passing condition) | O | O | O | O | O | O | O | O | O |  |
|  |  | "" |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | Return | T | O |  |  | O |  | O |  | O | O | O |
|  |  | F |  | O | O |  | O |  | O |  |  |  |
|  | Exception | DuplicateMicroSkillException |  | O |  |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |  |
|  | Log message | Micro-skill Created: Registered MS-KAFKA successfully. | O |  |  | O |  | O |  | O | O | O |
|  |  | Duplicate Code: Skill code must be globally unique. |  | O |  |  |  |  |  |  |  |  |
|  |  | Validation Error: Skill code is strictly required. |  |  | O |  |  |  |  |  |  |  |
|  |  | Validation Error: Micro-skill name and description must be between 2 and 128 characters. |  |  |  |  | O |  | O |  |  |  |
|  |  | Parent competency relation and valid knowledge level (Foundation, Intermediate, Advanced) are required. |  |  |  |  |  |  |  |  |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | B | A | B | N | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |  |  |

### TC-WF02-F06 – Verify updating a micro-skill with parent competency

| Function Code | TC-WF02-F06 | Function Name | Verify updating a micro-skill with parent competency |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can edit a existing micro-skill and its relationship with competencies. Define a way to validate knowledge level | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 10 | 0 | 0 | 2 / 4 / 4 | 10 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Edit Micro-skill modal is open.<br>2. A Micro-skill is already exists in catalog. | O | O | O | O | O | O | O | O | O | O |
|  | Code | MS-KAFKA | O |  |  | O | O | O | O | O | O | O |
|  |  | MS-KAFKA (Duplicate) |  | O |  |  |  |  |  |  |  |  |
|  |  | "" |  |  | O |  |  |  |  |  |  |  |
|  | Name | Apache Kafka Producers & Consumers | O | O | O |  |  |  | O | O | O | O |
|  |  | Py (Boundary min 2 chars) |  |  |  | O |  |  |  |  |  |  |
|  |  | "" |  |  |  |  | O |  |  |  |  |  |
|  |  | Enterprise Python systems programming and asynchronous architecture framework design and implementation for distributed systems. (128 chars) |  |  |  |  |  | O |  |  |  |  |
|  | Description | Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka. | O | O | O | O | O | O |  |  | O | O |
|  |  | "" |  |  |  |  |  |  | O |  |  |  |
|  |  | Structured logging, Micrometer metrics, health checks, and distributed tracing with OpenTelemetry across modern backend systems. (Boundary max 128 char) |  |  |  |  |  |  |  | O |  |  |
|  | Competency Relation | COMP-API | O | O | O | O | O | O | O | O |  | O |
|  |  | "" |  |  |  |  |  |  |  |  | O |  |
|  | Knowledge Level | Foundation / Intermediate / Advanced (Configured passing condition) | O | O | O | O | O | O | O | O | O |  |
|  |  | "" |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | Return | T | O |  |  | O |  | O |  | O | O | O |
|  |  | F |  | O | O |  | O |  | O |  |  |  |
|  | Exception | DuplicateMicroSkillException |  | O |  |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O |  | O |  |  |  |
|  | Log message | Micro-skill Updated: Saved changes to MS-KAFKA. | O |  |  | O |  | O |  | O | O | O |
|  |  | Duplicate Code: Skill code must be globally unique. |  | O |  |  |  |  |  |  |  |  |
|  |  | Validation Error: Skill code is strictly required. |  |  | O |  |  |  |  |  |  |  |
|  |  | Validation Error: Micro-skill name and description must be between 2 and 128 characters. |  |  |  |  | O |  | O |  |  |  |
|  |  | Parent competency relation and valid knowledge level (Foundation, Intermediate, Advanced) are required. |  |  |  |  |  |  |  |  |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | B | A | B | N | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |  |  |

### TC-WF02-F07 – Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles

| Function Code | TC-WF02-F07 | Function Name | Verify deleting a micro-skill with parent competency with deletion protection when skill is referenced by Target Roles |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can view micro-skills and its relationship with cmpetencies in micro-skills table. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 3 / 3 / 0 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. One unassigned skill and one assigned skill exist in organization. | O | O | O | O | O | O |
|  | Code | MS-KAFKA | O |  | O | O |  | O |
|  |  | MS-INVALID99 |  | O |  |  | O |  |
|  | Delete Confirmation | Cancel |  |  |  | O | O | O |
|  |  | Delete Micro-skill | O | O | O |  |  |  |
|  | Mapped Relations | None | O | O |  | O | O |  |
|  |  | MS-DOCKER/COMP-API |  |  | O |  |  | O |
| **Confirm** | Return | T | O |  |  |  |  |  |
|  |  | F |  | O | O | O | O | O |
|  | Exception | NoSuchElementException / IllegalStateException |  | O | O |  |  |  |
|  | Log message | Cannot Delete Micro-skill |  | O | O |  |  |  |
|  |  | Micro-skill Deleted | O |  |  |  |  |  |
|  |  | Action Cancelled |  |  |  | O | O | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | N | A | N |
|  | Passed/Failed |  | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |

### TC-WF02-F08 – Verify searching micro-skills by keyword in the Micro-Skill page.

| Function Code | TC-WF02-F08 | Function Name | Verify searching micro-skills by keyword in the Micro-Skill page. |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can search and view micro-skills and their relationship with competencies | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 4 / 3 / 0 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Multiple mciro-skills exist in the catalog. | O | O | O | O | O | O | O |
|  | Searchbar |  |  |  |  |  |  |  |  |
|  | Code | MS-KAFKA | O |  | O | O | O | O | O |
|  |  | MS-INVALID99 |  | O |  |  |  |  |  |
|  | Name | Apache Kafka Producers & Consumers | O | O |  | O | O | O | O |
|  |  | Invalid name |  |  | O |  |  |  |  |
|  | Description | Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka. | O | O | O |  | O | O | O |
|  |  | Invalid description |  |  |  | O |  |  |  |
|  | Filter |  |  |  |  |  |  |  |  |
|  | Competency | All | O | O | O | O |  | O | O |
|  |  | COMP-API |  |  |  |  | O |  |  |
|  | Sort | Latest | O | O | O | O | O |  |  |
|  |  | Name (A-Z) |  |  |  |  |  | O |  |
|  |  | Code (A-Z) |  |  |  |  |  |  | O |
| **Confirm** | Return | T | O |  |  |  | O | O | O |
|  |  | F |  | O | O | O |  |  |  |
|  | Log message | Found list of micro-skills | O |  |  |  | O | O | O |
|  |  | No micro-skills match your search or filter. |  | O | O | O |  |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | A | N | N | N |
|  | Passed/Failed |  | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |

### TC-WF02-F09 – Verify creating directed skill prerequisite edge with required knowledge levels

| Function Code | TC-WF02-F09 | Function Name | Verify creating directed skill prerequisite edge with required knowledge levels |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can create a prerequisite relationship between 2 micro-skills | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 2 / 6 / 0 | 8 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Both source and target skills exist and are distinct. | O | O | O | O | O | O | O | O |
|  | Source Skill | MS-DOCKER | O |  | O |  |  | O | O |  |
|  |  | MS-SPRING-WEB |  | O |  | O |  |  |  | O |
|  |  | "" |  |  |  |  | O |  |  |  |
|  | Target Skill | MS-SPRING-WEB | O |  |  | O | O |  | O |  |
|  |  | MS-DOCKER |  | O | O |  |  |  |  | O |
|  |  | "" |  |  |  |  |  | O |  |  |
|  | Edge Relationship | [:HAS_SKILL_PREREQUISITE] (New) | O |  | O | O | O | O |  | O |
|  |  | [:HAS_SKILL_PREREQUISITE] (Duplicate / Cycle) |  | O |  |  |  |  | O |  |
| **Confirm** | Return | T | O |  |  |  |  |  |  | O |
|  |  | F |  | O | O | O | O | O | O |  |
|  | Exception | PrerequisiteCycleException |  | O |  |  |  |  | O |  |
|  |  | IllegalArgumentException |  |  | O | O |  |  |  |  |
|  |  | NoSuchElementException |  |  |  |  | O | O |  |  |
|  | Log message | Prerequisite Edge Created: Directed prerequisite edge [:HAS_SKILL_PREREQUISITE] stored in Neo4j. | O |  |  |  |  |  |  | O |
|  |  | Prerequisite Rejected: Circular dependency detected: Prerequisite loop is not permitted. |  | O |  |  |  |  | O |  |
|  |  | Self-Edge Rejected: A micro-skill cannot be a prerequisite of itself. |  |  | O | O |  |  |  |  |
|  |  | Specified source or target micro-skill does not exist. |  |  |  |  | O | O |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | A | A | A | A | N |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |

### TC-WF02-F10 – Verify L&D Manager creates Role and assigns Domain Expert

| Function Code | TC-WF02-F10 | Function Name | Verify L&D Manager creates Role and assigns Domain Expert |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager can create a role with defined level and duration.<br>Verify that the L&D Manager can assigns expert to the role and sent to expert. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 1 / 4 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. | O | O | O | O | O | O | O |
|  | Role Title | Application Security Specialist | O | O |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  |  |  |  | O |
|  |  | "" |  |  | O |  |  |  |  |
|  | Role Code | SEC-APP | O |  | O | O | O |  | O |
|  |  | SEC-APP (duplicate) |  | O |  |  |  |  |  |
|  |  | "" |  |  |  |  |  | O |  |
|  | Career Levels Hierarchy | 3 Levels: Junior (Rank 3), Mid (Rank 2), Senior (Rank 1) | O | O | O |  | O | O | O |
|  |  | 1 Level: Solo Lead (Min boundary) |  |  |  | O |  |  |  |
|  | Assigned Expert | David Thompson | O | O | O | O |  | O | O |
|  |  | "" |  |  |  |  | O |  |  |
| **Confirm** | Return | T | O |  |  | O |  |  | O |
|  |  | F |  | O | O |  | O | O |  |
|  | Exception | ResponseStatusException |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O | O |  |
|  |  | DuplicateTargetRoleException / ResponseStatusException |  | O |  |  |  |  |  |
|  | Log message | Target Role created in DRAFT / STAGED (or dispatched as SENT) with assigned expert. | O |  |  | O |  |  | O |
|  |  | Duplicate role code |  | O |  |  |  |  |  |
|  |  | Validation Error: Role title (2–128 chars) and role code are strictly required. |  |  | O |  |  | O |  |
|  |  | Expert Required: Please select an assigned domain expert to dispatch this role for authoring. |  |  |  |  | O |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | A | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |

### TC-WF02-F11 – Verify L&D Manager edit existing Role with the DRAFT/STAGED status

| Function Code | TC-WF02-F11 | Function Name | Verify L&D Manager edit existing Role with the DRAFT/STAGED status |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager can edit a existing role with defined level and duration.<br>Verify that the L&D Manager can assigns expert to the role and sent to expert. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 1 / 4 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. User is authenticated as L&D Manager.<br>2. L&D Manager's Job Position, Department exist and Expert account exist. | O | O | O | O | O | O | O |
|  | Role Title | Application Security Specialist | O | O |  | O | O | O |  |
|  |  | AI (Boundary min 2 chars) |  |  |  |  |  |  | O |
|  |  | "" |  |  | O |  |  |  |  |
|  | Role Code | SEC-APP | O |  | O | O | O |  | O |
|  |  | SEC-APP (duplicate) |  | O |  |  |  |  |  |
|  |  | "" |  |  |  |  |  | O |  |
|  | Career Levels Hierarchy | 3 Levels: Junior (Rank 3), Middle (Rank 2), Senior (Rank 1) | O | O | O |  | O | O | O |
|  |  | 1 Level: Solo Lead (Min boundary) |  |  |  | O |  |  |  |
|  | Assigned Expert | David Thompson | O | O | O | O |  | O | O |
|  |  | "" |  |  |  |  | O |  |  |
| **Confirm** | Return | T | O |  |  | O |  |  | O |
|  |  | F |  | O | O |  | O | O |  |
|  | Exception | ResponseStatusException |  |  |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  | O | O |  |
|  |  | DuplicateTargetRoleException / ResponseStatusException |  | O |  |  |  |  |  |
|  | Log message | Target Role saved in DRAFT / STAGED (or dispatched as SENT) with assigned expert. | O |  |  | O |  |  | O |
|  |  | Duplicate role code |  | O |  |  |  |  |  |
|  |  | Validation Error: Role title (2–128 chars) and role code are strictly required. |  |  | O |  |  | O |  |
|  |  | Expert Required: Please select an assigned domain expert to dispatch this role for authoring. |  |  |  |  | O |  |  |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | A | B | A | A | B |
|  | Passed/Failed |  | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |

### TC-WF02-F12 – Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level

| Function Code | TC-WF02-F12 | Function Name | Verify Expert configures role with competencies and micro-skills and required knowledge levels per role level |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can configure each role level with competencies and micro-skills with their knowledge level.<br>Verify that the expert can submit back to the L&D Manager | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 3 / 3 / 2 | 8 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Target role is dispatched to the Expert in SENT status. | O | O | O | O | O | O | O | O |
|  | Target Role Level | LEVEL-02 (Middle) | O | O |  | O | O | O | O | O |
|  |  | LEVEL-01 (Senior Level) |  |  | O |  |  |  |  |  |
|  | Micro-skill Requirement | MS-REST-DESIGN | O | O | O | O | O |  | O | O |
|  |  | "" |  |  |  |  |  | O |  |  |
|  | Knowledge Level | Intermediate | O | O | O |  |  | O |  | O |
|  |  | Foundation (Min boundary) |  |  |  | O |  |  |  |  |
|  |  | Advanced (Max boundary) |  |  |  |  |  |  | O |  |
|  |  | "" |  |  |  |  | O |  |  |  |
|  | Competency Mapping | COMP-API | O |  | O | O | O | O | O | O |
|  |  | "" |  | O |  |  |  |  |  |  |
| **Confirm** | Return | T | O |  | O | O |  |  | O | O |
|  |  | F |  | O |  |  | O | O |  |  |
|  | Exception | IllegalArgumentException |  | O |  |  | O | O |  |  |
|  | Log message | Draft Saved: Draft configuration saved successfully with required knowledge levels (Foundation, Intermediate, Advanced). | O |  | O | O |  |  | O |  |
|  |  | Competency selection is required. |  | O |  |  |  |  |  |  |
|  |  | Micro-skill selection and valid knowledge level (Foundation, Intermediate, Advanced) are required. |  |  |  |  | O | O |  |  |
|  |  | Configuration Submitted to L&D Manager: Complete configuration saved with required knowledge levels (Foundation, Intermediate, Advanced). |  |  |  |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | N | B | A | A | B | N |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |

### TC-WF02-F13 – Verify L&D Manager review with revision feedback

| Function Code | TC-WF02-F13 | Function Name | Verify L&D Manager review with revision feedback |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager can review a submitted role with complete configuration.<br>Verify that the L&D Manager can reject the configuration and sent back to the expert with reason. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 2 / 1 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Target role is submitted by Expert. | O | O | O | O | O |
|  | Feedback Comment | Please add Docker containerization skill to Level 2 requirements. | O |  |  |  | O |
|  |  | "" |  | O |  |  |  |
|  |  | No (Boundary Min 2 char) |  |  | O |  |  |
|  |  | Added Docker containerization to the Level 2 requirements. Containerizing services at this tier standardizes local setup, isolates dependencies, and aligns development environments with staging and production workflows. Let us make sure the requirement clearly covers building images, managing volumes and networks, and running multi-container setups cleanly via Docker Compose so engineers have practical, verifiable skills without adding unnecessary complexity before Level 3. (Boundary Max 500 char) |  |  |  | O |  |
|  | FeedBack Confirmation | Cancel |  |  |  |  | O |
|  |  | Confirm Return | O | O | O | O |  |
| **Confirm** | Return | T | O |  | O | O |  |
|  |  | F |  | O |  |  | O |
|  | Exception | IllegalArgumentException |  | O |  |  |  |
|  | Log message | Target Role Returned for Revision: Role status transitions to REJECTED and feedback banner displays to Expert. | O |  | O | O |  |
|  |  | Invalid Revision Feedback: Revision feedback must be between 2 and 500 characters. |  | O |  |  |  |
|  |  | Action Cancelled |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | B | B | N |
|  | Passed/Failed |  | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |

### TC-WF02-F14 – Verify Expert Reconfigure Role with the REJECTED status

| Function Code | TC-WF02-F14 | Function Name | Verify Expert Reconfigure Role with the REJECTED status |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can reconfigure each role level with competencies and micro-skills with their knowledge level base no the reason.<br>Verify that the expert can resubmit back to the L&D Manager | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 8 | 0 | 0 | 3 / 3 / 2 | 8 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Expert is on the Role Configuration screen. | O | O | O | O | O | O | O | O |
|  | Target Role Level | LEVEL-02 (Middle) | O | O |  | O | O | O | O | O |
|  |  | LEVEL-01 (Senior Level) |  |  | O |  |  |  |  |  |
|  | Micro-skill Requirement | MS-REST-DESIGN | O | O | O | O | O |  | O | O |
|  |  | "" |  |  |  |  |  | O |  |  |
|  | Knowledge Level | Intermediate | O | O | O |  |  | O |  | O |
|  |  | Foundation (Min boundary) |  |  |  | O |  |  |  |  |
|  |  | Advanced (Max boundary) |  |  |  |  |  |  | O |  |
|  |  | "" |  |  |  |  | O |  |  |  |
|  | Competency Mapping | COMP-API | O |  | O | O | O | O | O | O |
|  |  | "" |  | O |  |  |  |  |  |  |
| **Confirm** | Return | T | O |  | O | O |  |  | O | O |
|  |  | F |  | O |  |  | O | O |  |  |
|  | Exception | IllegalArgumentException |  | O |  |  | O | O |  |  |
|  | Log message | Draft Saved: Draft configuration saved successfully with required knowledge levels (Foundation, Intermediate, Advanced). | O |  | O | O |  |  | O |  |
|  |  | Competency selection is required. |  | O |  |  |  |  |  |  |
|  |  | Micro-skill selection and valid knowledge level (Foundation, Intermediate, Advanced) are required. |  |  |  |  | O | O |  |  |
|  |  | Configuration Submitted to L&D Manager: Complete configuration saved with required knowledge levels (Foundation, Intermediate, Advanced). |  |  |  |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | N | B | A | A | B | N |
|  | Passed/Failed |  | P | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |  |

### TC-WF02-F15 – Verify L&D Manager publishes approved role

| Function Code | TC-WF02-F15 | Function Name | Verify L&D Manager publishes approved role |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager can review a submitted role with complete configuration.<br>Verify that the L&D Manager can publish role for employee to see. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 3 / 1 / 1 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Role is fully configured in SUBMITTED status. | O | O | O | O | O |
|  | Role | DEVOPS-ENG | O | O | O | O |  |
|  |  | ROLE-INVALID |  |  |  |  | O |
|  | Active Learners Enrolled | No Learners | O |  | O |  | O |
|  |  | Active Learners |  | O |  | O |  |
|  | Confirmation Prompt | Unpublished Target Role | O | O |  |  | O |
|  |  | Keep Published |  |  | O | O |  |
| **Confirm** | Return | T | O |  |  |  |  |
|  |  | F |  | O | O | O | O |
|  | Exception | NoSuchElementException |  |  |  |  | O |
|  | Log message | Target Role Unpublished: Role transitions to UNPUBLISHED; Expert sees UNPUBLISHED. | O |  |  |  |  |
|  |  | Role unpublished with warning: existing learner pathways preserved. |  | O |  |  |  |
|  |  | Unpublish action was cancelled or role not found. |  |  | O | O | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | B | N | N | A |
|  | Passed/Failed |  | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |

### TC-WF02-F16 – Verify L&D Manager unpublishes approved role

| Function Code | TC-WF02-F16 | Function Name | Verify L&D Manager unpublishes approved role |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager can unpublish role for employee not to see. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 3 / 2 / 0 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. A target role is in PUBLISHED status. | O | O | O | O | O |
|  | Role | DEVOPS-ENG | O | O | O | O |  |
|  |  | ROLE-INVALID |  |  |  |  | O |
|  | Complete Configuration | True | O |  | O |  | O |
|  |  | False |  | O |  | O |  |
|  | Role Details | Approve & Publish | O | O |  |  | O |
|  |  | Close |  |  | O | O |  |
| **Confirm** | Return | T | O |  |  |  |  |
|  |  | F |  | O | O | O | O |
|  | Exception | NoSuchElementException / IncompleteRoleRequirementsException |  | O |  |  | O |
|  | Log message | Target Role published: Role has been approved and published. | O |  |  |  |  |
|  |  | Publication blocked: Every role level must have at least one competency and one micro-skill before publishing. |  | O |  |  |  |
|  |  | Publish action was cancelled or role not found. |  |  | O | O | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | A | N | N | A |
|  | Passed/Failed |  | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |

### TC-WF02-F17 – Verify L&D Manager and Domain Expert can create predecessor of PUBLISHED/UNPUBLISHED role

| Function Code | TC-WF02-F17 | Function Name | Verify L&D Manager and Domain Expert can create predecessor of PUBLISHED/UNPUBLISHED role |
| --- | --- | --- | --- |
| Test requirement | Verify that the L&D Manager or Expert can create predecessor version of published/unpublished role for modification. | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 4 / 1 / 1 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. A target role is in PUBLISHED/UNPUBLISHED status. | O | O | O | O | O | O |
|  | Actor | L&D Manager | O |  | O | O | O | O |
|  |  | Expert |  | O |  |  | O |  |
|  | Status | Published | O | O |  |  | O | O |
|  |  | Unpublished |  |  | O | O |  |  |
|  | Role | DEVOPS-ENG | O | O | O | O | O |  |
|  |  | ROLE-INVALID |  |  |  |  |  | O |
| **Confirm** | Return | T | O | O | O | O |  |  |
|  |  | F |  |  |  |  | O | O |
|  | Exception | NoSuchElementException |  |  |  |  |  | O |
|  | Log message | Successor Draft Created | O | O | O | O |  |  |
|  |  | Active Draft Exists: Only 1 active successor draft is allowed at a time. |  |  |  |  | O |  |
|  |  | Role not found. |  |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | N | N | N | B | A |
|  | Passed/Failed |  | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |

### TC-WF02-F18 – Verify viewing graph with existing competencies and micro-skills.

| Function Code | TC-WF02-F18 | Function Name | Verify viewing graph with existing competencies and micro-skills. |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can view ontology graph with roles, role levels, competencies and micro-skills that exist in organization catalog | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 4 / 1 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Target role with linked competencies and skills exists in Neo4j. | O | O | O | O | O | O | O |
|  | Canvas Action | INITIALIZE_GRAPH (Load nodes and relationships) | O |  |  | O | O | O | O |
|  |  | TOGGLE_FILTER / NEIGHBOR_EXPAND / RESET_VIEW |  | O |  |  |  |  |  |
|  |  | ZOOM_GESTURE (Pinch/Scroll) |  |  | O |  |  |  |  |
|  | Graph Scale | 1.0x (Default viewport) | O | O | O |  |  | O | O |
|  |  | 2.5x (Max zoom in boundary) |  |  |  | O |  |  |  |
|  |  | 0.2x (Min zoom out boundary) |  |  |  |  | O |  |  |
|  | Entity | All Entities (Roles, Competencies, Skills) | O | O | O | O | O |  |  |
|  |  | Skills Only |  |  |  |  |  | O |  |
|  |  | None |  |  |  |  |  |  | O |
| **Confirm** | Return | T | O | O | O | O | O | O |  |
|  |  | F |  |  |  |  |  |  | O |
|  | Exception | NoSuchElementException |  |  |  |  |  |  | O |
|  | Log message | Interactive Ontology Playground initialized cleanly with action toolbar (Zoom, Pan, Fit to Viewport, Clear Canvas). | O |  |  |  |  |  |  |
|  |  | Neighbors Expanded: Connected Levels, Competencies, and Micro-skills rendered on canvas. | O | O | O | O | O | O |  |
|  |  | Viewport scale clamped to supported boundaries (0.2x - 2.5x). |  |  | O | O | O |  |  |
|  |  | Database contains zero ontology nodes to display. |  |  |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | N | N | B | B | N | A |
|  | Passed/Failed |  | P | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |  |

### TC-WF02-F19 – Verify linking two micro-skills with directed prerequisite relationship on canvas

| Function Code | TC-WF02-F19 | Function Name | Verify linking two micro-skills with directed prerequisite relationship on canvas |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can link 2 micro-skills that exist in organization catalog | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 4 / 2 / 0 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Two unlinked micro-skills are placed on the canvas. | O | O | O | O | O | O |
|  | User Canvas Action | DRAG_EDGE (Skill A -> Skill B) | O |  | O | O | O |  |
|  |  | KEYWORD_SEARCH |  | O |  |  |  |  |
|  |  | RESET_LAYOUT |  |  |  |  |  | O |
|  | Drag Gesture | Completed on valid target node | O | O | O |  |  | O |
|  |  | Self-link gesture on same node |  |  |  | O |  |  |
|  |  | Mouse release on empty canvas (Cancelled) |  |  |  |  | O |  |
|  | Graph Topology State | DAG Valid (Acyclic directed graph) | O | O |  | O | O | O |
|  |  | Circular Loop Created (A -> B -> A) |  |  | O |  |  |  |
| **Confirm** | Return | T | O | O |  |  |  | O |
|  |  | F |  |  | O | O | O |  |
|  | Exception | PrerequisiteCycleException |  |  | O |  |  |  |
|  |  | IllegalArgumentException |  |  |  | O |  |  |
|  | Log message | Prerequisite Saved: [:HAS_SKILL_PREREQUISITE] created on canvas and synced to Neo4j. | O |  |  |  |  |  |
|  |  | Matching node highlighted and focused in canvas viewport. |  | O |  |  |  |  |
|  |  | Prerequisite Rejected: Circular dependency detected; edge rejected to preserve DAG structure. |  |  | O |  |  |  |
|  |  | Self-Loop Disallowed: A node cannot form a prerequisite or membership relationship with itself. |  |  |  | O |  |  |
|  |  | Action Cancelled |  |  |  |  | O |  |
|  |  | Canvas Cleared: Removed all nodes from playground canvas without deleting database entities. |  |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | N | A | A | N | N |
|  | Passed/Failed |  | P | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |  |

### TC-WF02-F20 – Verify linking competency with micro-skill with directed relationship on canvas

| Function Code | TC-WF02-F20 | Function Name | Verify linking competency with micro-skill with directed relationship on canvas |
| --- | --- | --- | --- |
| Test requirement | Verify that the expert can link a competency and micro-skill that exist in organization catalog | Executed By | Nguyễn Anh Khôi |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 4 / 1 / 0 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID04 | UTCID05 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | 1. Unlinked competency and micro-skill are placed on the canvas. | O | O | O | O | O |
|  | User Canvas Action | DRAG_EDGE (Competency -> Skill) | O |  | O | O |  |
|  |  | KEYWORD_SEARCH |  | O |  |  |  |
|  |  | RESET_LAYOUT |  |  |  |  | O |
|  | Drag Gesture | Completed on valid target node | O | O |  |  | O |
|  |  | Self-link gesture on same node |  |  | O |  |  |
|  |  | Mouse release on empty canvas (Cancelled) |  |  |  | O |  |
|  | Graph Topology State | DAG Valid (Acyclic directed graph) | O | O | O | O | O |
| **Confirm** | Return | T | O | O |  |  | O |
|  |  | F |  |  | O | O |  |
|  | Exception | PrerequisiteCycleException |  |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |  |  |
|  | Log message | Competency Mapping Saved: [:INCLUDES_SKILL] relationship created on canvas and synced to Neo4j. | O |  |  |  |  |
|  |  | Matching node highlighted and focused in canvas viewport. |  | O |  |  |  |
|  |  | Self-Loop Disallowed: A node cannot form a prerequisite or membership relationship with itself. |  |  | O |  |  |
|  |  | Action Cancelled |  |  |  | O |  |
|  |  | Canvas Cleared: Removed all nodes from playground canvas without deleting database entities. |  |  |  |  | O |
| **Result** | Type(N : Normal, A : Abnormal, B : Boundary) |  | N | N | A | N | N |
|  | Passed/Failed |  | P | P | P | P | P |
|  | Executed Date |  | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 | 01/12/2026 |
|  | Defect ID |  |  |  |  |  |  |

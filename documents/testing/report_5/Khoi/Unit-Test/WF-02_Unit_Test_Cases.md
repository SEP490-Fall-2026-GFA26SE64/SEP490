# WF-02 — Unit Test Cases (12)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Nguồn dữ liệu:** [SEP490_Report5_Unit_Test_WF02_Khoi.xlsx](../SEP490_Report5_Unit_Test_WF02_Khoi.xlsx)

**Tổng:** 12 TC — ✅ Passed 12 · ❌ Failed 0 · ⏳ Pending 0

## Danh sách test case

| TC ID | Mô tả | Covers | Round 1 |
| :--- | :--- | :--- | :---: |
| `TC-WF02-UT01` | Normal: createCompetency creates and persists CompetencyRecord with unique code and linked skills | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-UT02` | Boundary: createCompetency and updateCompetency accept min/max lengths (2 and 128 chars) and blank code auto-generation | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-UT03` | Abnormal: duplicate competency code throws DuplicateCompetencyException; deleting linked competency throws IllegalStateException | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-UT04` | Normal: createMicroSkill creates and persists MicroSkill under organization | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-UT05` | Boundary: searchMicroSkills queries without status constraint and validates 2-128 char bounds | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-UT06` | Abnormal: duplicate MicroSkill throws DuplicateMicroSkillException; in-use delete throws MicroSkillInUseException; cycle rejected | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-UT07` | Normal: createTargetRole creates DRAFT role and OrganizationTargetRoleApplicationService manages lifecycle | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-UT08` | Boundary: rejectionReason accepts 2 and 500 chars and rejects 1 or 501 chars | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-UT09` | Abnormal: publishing SUBMITTED role missing per-level competency/skill throws IncompleteRoleRequirementsException | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-UT10` | Normal: getTargetRoleGraph returns role, required skills, and prerequisite edges | `FR-WF02-04` | ✅ Passed |
| `TC-WF02-UT11` | Boundary: getTargetRoleGraph returns graph with empty prerequisites/skills or empty Optional when missing | `FR-WF02-04` | ✅ Passed |
| `TC-WF02-UT12` | Abnormal: cross-organization query returns empty; null organizationId or roleId throws NullPointerException | `FR-WF02-04` | ✅ Passed |

## Chi tiết

### TC-WF02-UT01 — Normal: createCompetency creates and persists CompetencyRecord with unique code and linked skills

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/CompetencyServiceTest.java` |

**Pre-conditions:** Organization org-1 exists; code COMP-AI-01 is unused

**Procedure:** CompetencyServiceTest.createsCompetencySuccessfully

**Test data:** orgId='org-1', code='COMP-AI-01', name='Machine Learning', description='ML fundamentals'

**Expected result:** Returns saved CompetencyRecord with code COMP-AI-01 and persisted id

---

### TC-WF02-UT02 — Boundary: createCompetency and updateCompetency accept min/max lengths (2 and 128 chars) and blank code auto-generation

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Boundary value analysis |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/CompetencyServiceTest.java` |

**Pre-conditions:** Organization org-1 exists; repository stubbed

**Procedure:** CompetencyServiceTest (UT-WF02-F01/F02 boundary methods)

**Test data:** name lengths 2 and 128; blank code ''

**Expected result:** Valid boundary lengths succeed; blank code auto-generates unique identifier

---

### TC-WF02-UT03 — Abnormal: duplicate competency code throws DuplicateCompetencyException; deleting linked competency throws IllegalStateException

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/CompetencyServiceTest.java` |

**Pre-conditions:** Existing competency COMP-AI-01 and linked competency exist

**Procedure:** CompetencyServiceTest (duplicate & linked deletion tests)

**Test data:** Duplicate code 'COMP-AI-01'; delete linked competency id

**Expected result:** Throws DuplicateCompetencyException / IllegalStateException; repository unchanged

---

### TC-WF02-UT04 — Normal: createMicroSkill creates and persists MicroSkill under organization

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/MicroSkillServiceTest.java` |

**Pre-conditions:** Organization org-1 exists; code CYPHER_QUERY is unused

**Procedure:** MicroSkillServiceTest.createsMicroSkillSuccessfully

**Test data:** CreateMicroSkillCommand(org-1, CYPHER_QUERY, Cypher Query Language)

**Expected result:** Returns saved MicroSkill with normalized code CYPHER_QUERY

---

### TC-WF02-UT05 — Boundary: searchMicroSkills queries without status constraint and validates 2-128 char bounds

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Boundary value analysis |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/MicroSkillServiceTest.java` |

**Pre-conditions:** Micro-skills with ACTIVE and INACTIVE statuses exist

**Procedure:** MicroSkillServiceTest (search & boundary validation tests)

**Test data:** query='CYPHER', status=null; title lengths 2 and 128

**Expected result:** Returns matching skills regardless of status; accepts 2 and 128 char bounds

---

### TC-WF02-UT06 — Abnormal: duplicate MicroSkill throws DuplicateMicroSkillException; in-use delete throws MicroSkillInUseException; cycle rejected

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/MicroSkillServiceTest.java` |

**Pre-conditions:** Existing skill and active TargetRole reference exist

**Procedure:** MicroSkillServiceTest & PrerequisiteServiceTest.preventsCyclicDependencies

**Test data:** Duplicate code; in-use skillId; cyclic edge A->B->A

**Expected result:** Throws DuplicateMicroSkillException / MicroSkillInUseException / IllegalArgumentException

---

### TC-WF02-UT07 — Normal: createTargetRole creates DRAFT role and OrganizationTargetRoleApplicationService manages lifecycle

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/TargetRoleServiceTest.java` |

**Pre-conditions:** Organization org-1 exists; code ROLE_AI_ENGINEER is unused

**Procedure:** TargetRoleServiceTest.createsTargetRoleSuccessfully

**Test data:** CreateTargetRoleCommand(org-1, ROLE_AI_ENGINEER, AI Engineer, Builds generative AI systems)

**Expected result:** Returns TargetRole in DRAFT status with persisted id

---

### TC-WF02-UT08 — Boundary: rejectionReason accepts 2 and 500 chars and rejects 1 or 501 chars

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Boundary value analysis |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/TargetRoleServiceTest.java` |

**Pre-conditions:** TargetRole in SUBMITTED status exists

**Procedure:** TargetRoleServiceTest & TargetRoleLifecycleTest (rejectionReason length bounds)

**Test data:** rejectionReason length = 1, 2, 500, 501

**Expected result:** Lengths 2 and 500 accepted; lengths 1 and 501 throw IllegalArgumentException

---

### TC-WF02-UT09 — Abnormal: publishing SUBMITTED role missing per-level competency/skill throws IncompleteRoleRequirementsException

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/OrganizationTargetRoleApplicationServiceTest.java` |

**Pre-conditions:** TargetRole in SUBMITTED status missing per-level skillTargets

**Procedure:** OrganizationTargetRoleApplicationServiceTest (per-level publish guard)

**Test data:** UpdateTargetRoleCommand status=ACTIVE with empty level skillTargets

**Expected result:** Throws IncompleteRoleRequirementsException; role remains un-published

---

### TC-WF02-UT10 — Normal: getTargetRoleGraph returns role, required skills, and prerequisite edges

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/PrerequisiteServiceTest.java` |

**Pre-conditions:** TargetRole role-pub-1 exists in org-1 with skills and prerequisites

**Procedure:** PrerequisiteServiceTest.UtWf02F18GetTargetRoleGraph.utcid01_returnsGraphWithSkillsAndPrerequisites

**Test data:** orgId='org-1', roleId='role-pub-1'

**Expected result:** Returns Optional.of(TargetRoleGraph) containing all required skills and prerequisite edges

---

### TC-WF02-UT11 — Boundary: getTargetRoleGraph returns graph with empty prerequisites/skills or empty Optional when missing

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Boundary value analysis |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/PrerequisiteServiceTest.java` |

**Pre-conditions:** Roles with empty prerequisites/skills and unknown roleId

**Procedure:** PrerequisiteServiceTest.UtWf02F18GetTargetRoleGraph.utcid02_and_utcid03_returnsGraphWithEmptyPrereqsOrEmptySkills

**Test data:** roleId='role-no-prereq', 'role-empty', 'role-nonexistent'

**Expected result:** Returns empty prerequisite/skill lists or Optional.empty() without throwing

---

### TC-WF02-UT12 — Abnormal: cross-organization query returns empty; null organizationId or roleId throws NullPointerException

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: data or rule |
| Level | Component |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/services/PrerequisiteServiceTest.java` |

**Pre-conditions:** role-pub-1 belongs to org-1

**Procedure:** PrerequisiteServiceTest.UtWf02F18GetTargetRoleGraph.utcid04_and_utcid05_returnsEmptyWhenMissingOrCrossTenant

**Test data:** orgId='org-other'; orgId=null; roleId=null

**Expected result:** Cross-tenant returns Optional.empty(); null arguments throw NullPointerException

---

# WF-02 — API Integration Test Cases (8)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF02_Khoi.xlsx](../SEP490_Report5_Test_Cases_WF02_Khoi.xlsx)

**Tổng:** 8 TC — ✅ Passed 8 · ❌ Failed 0 · ⏳ Pending 0

## Danh sách test case

| TC ID | Mô tả | Covers | Round 1 |
| :--- | :--- | :--- | :---: |
| `TC-WF02-IT01` | Rejected input: duplicate competency code returns 409 Conflict and Neo4j count is unchanged | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-IT02` | Rejected input: blank competency name returns 400 Bad Request and Neo4j count is unchanged | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-IT03` | Rejected input: duplicate Micro-skill code returns 409 Conflict and Neo4j count is unchanged | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-IT04` | Missing permission: EMPLOYEE calling POST /micro-skills returns 403 Forbidden and Neo4j is unchanged | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-IT05` | Rejected input: duplicate Target Role code returns 409 Conflict and Neo4j count is unchanged | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-IT06` | Missing permission: EMPLOYEE creating Target Role returns 403 Forbidden and Neo4j is unchanged | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-IT07` | Rejected input: GET target role graph for non-existent roleId returns 404 Not Found | `FR-WF02-04` | ✅ Passed |
| `TC-WF02-IT08` | Missing permission: cross-organization graph query returns 404 without leaking nodes | `FR-WF02-04` | ✅ Passed |

## Chi tiết

### TC-WF02-IT01 — Rejected input: duplicate competency code returns 409 Conflict and Neo4j count is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running; COMP-IT01 already persisted

**Procedure:** Wf02ApiIntegrationTest.tcWf02It01_competencyRejectedInputDoesNotMutateDb: POST /api/v1/organizations/{orgId}/competencies

**Test data:** Duplicate JSON {"code":"COMP-IT01","name":"Cloud Architecture",...}

**Expected result:** HTTP 409 Conflict; Neo4j competency count remains unchanged

---

### TC-WF02-IT02 — Rejected input: blank competency name returns 400 Bad Request and Neo4j count is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running

**Procedure:** Wf02ApiIntegrationTest.tcWf02It02_competencyMissingPermissionOrInvalidTarget: POST /api/v1/organizations/{orgId}/competencies

**Test data:** Blank name {"code":"COMP-BAD","name":"",...}

**Expected result:** HTTP 400 Bad Request; Neo4j competency count remains unchanged

---

### TC-WF02-IT03 — Rejected input: duplicate Micro-skill code returns 409 Conflict and Neo4j count is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running; MS-IT03 already persisted

**Procedure:** Wf02ApiIntegrationTest.tcWf02It03_microSkillRejectedInputDoesNotMutateDb: POST /api/v1/organizations/{orgId}/micro-skills

**Test data:** Duplicate JSON {"code":"MS-IT03",...} with X-User-Role: DOMAIN_EXPERT

**Expected result:** HTTP 409 Conflict; Neo4j micro-skill count remains unchanged

---

### TC-WF02-IT04 — Missing permission: EMPLOYEE calling POST /micro-skills returns 403 Forbidden and Neo4j is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running

**Procedure:** Wf02ApiIntegrationTest.tcWf02It04_microSkillMissingPermissionReturns403: POST /api/v1/organizations/{orgId}/micro-skills

**Test data:** Header X-User-Role: EMPLOYEE; payload {"code":"MS-FORBID",...}

**Expected result:** HTTP 403 Forbidden; MS-FORBID is not persisted in Neo4j

---

### TC-WF02-IT05 — Rejected input: duplicate Target Role code returns 409 Conflict and Neo4j count is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running; ROLE-IT05 already persisted

**Procedure:** Wf02ApiIntegrationTest.tcWf02It05_targetRoleRejectedInputDoesNotMutateDb: POST /api/v1/organizations/{orgId}/target-roles

**Test data:** Duplicate JSON {"code":"ROLE-IT05",...} with X-User-Role: LD_MANAGER

**Expected result:** HTTP 409 Conflict; Neo4j role count remains unchanged

---

### TC-WF02-IT06 — Missing permission: EMPLOYEE creating Target Role returns 403 Forbidden and Neo4j is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running

**Procedure:** Wf02ApiIntegrationTest.tcWf02It06_targetRoleMissingPermissionReturns403: POST /api/v1/organizations/{orgId}/target-roles

**Test data:** Header X-User-Role: EMPLOYEE; payload {"code":"ROLE-EMP-FORBID",...}

**Expected result:** HTTP 403 Forbidden; ROLE-EMP-FORBID is not persisted in Neo4j

---

### TC-WF02-IT07 — Rejected input: GET target role graph for non-existent roleId returns 404 Not Found

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running

**Procedure:** Wf02ApiIntegrationTest.tcWf02It07_targetRoleGraphNotFoundReturns404: GET /api/v1/organizations/{orgId}/target-roles/non-existent-role/graph

**Test data:** roleId='non-existent-role'

**Expected result:** HTTP 404 Not Found

---

### TC-WF02-IT08 — Missing permission: cross-organization graph query returns 404 without leaking nodes

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Error guessing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** TargetRole ROLE-IT08 exists in org-wf02-it

**Procedure:** Wf02ApiIntegrationTest.tcWf02It08_targetRoleGraphCrossTenantReturns404: GET /api/v1/organizations/org-other-tenant/target-roles/{id}/graph

**Test data:** organizationId='org-other-tenant'

**Expected result:** HTTP 404 Not Found; no graph nodes leaked across organizations

---

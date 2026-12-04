# WF-02 — System Test Cases (8)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF02_Khoi.xlsx](../SEP490_Report5_Test_Cases_WF02_Khoi.xlsx)

**Tổng:** 8 TC — ✅ Passed 8 · ❌ Failed 0 · ⏳ Pending 0

## Danh sách test case

| TC ID | Mô tả | Covers | Round 1 |
| :--- | :--- | :--- | :---: |
| `TC-WF02-ST01` | Main path: Expert creates and edits a Competency in Ontology | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-ST02` | Exception flow: Expert deletes an isolated Competency and linked Competency deletion is guarded | `FR-WF02-01` | ✅ Passed |
| `TC-WF02-ST03` | Main path: Expert creates Micro-skill with parent competency and knowledge requirements, and searches catalog | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-ST04` | Exception flow: Expert deletes unused Micro-skill cleanly and verifies deletion protection | `FR-WF02-02` | ✅ Passed |
| `TC-WF02-ST05` | Main path: L&D Manager creates Target Role, assigns Domain Expert, and dispatches to Expert | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-ST06` | Alternative flow: L&D Manager inspects Target Role details and lifecycle status | `FR-WF02-03` | ✅ Passed |
| `TC-WF02-ST07` | Main path: Expert opens Ontology Knowledge Graph Playground and views graph | `FR-WF02-04` | ✅ Passed |
| `TC-WF02-ST08` | Alternative flow: Expert opens Skill Prerequisites tab and triggers prerequisite creation dialog | `FR-WF02-04` | ✅ Passed |

## Chi tiết

### TC-WF02-ST01 — Main path: Expert creates and edits a Competency in Ontology

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** User is signed in as Domain Expert on Ontology page

**Procedure:** 1. Open Competencies tab. 2. Click Create, enter unique code, name, description, and submit. 3. Click Edit on created row, update title, and save.

**Test data:** Code: COMP-ST-xxxxx; Title: Cloud Systems -> Cloud Systems Updated

**Expected result:** Modal closes and updated Competency appears in catalog table

---

### TC-WF02-ST02 — Exception flow: Expert deletes an isolated Competency and linked Competency deletion is guarded

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-01` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** Both an isolated Competency and a linked Competency exist

**Procedure:** 1. Create temporary isolated Competency. 2. Click Delete and confirm Delete Competency. 3. Verify isolated Competency is removed and linked rows remain.

**Test data:** Isolated Code: COMP-ISO-xxxxx

**Expected result:** Isolated Competency is removed from catalog; linked rows remain protected

---

### TC-WF02-ST03 — Main path: Expert creates Micro-skill with parent competency and knowledge requirements, and searches catalog

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** Parent Competency exists on Ontology page

**Procedure:** 1. Open Micro-skills tab. 2. Click Create, enter code and title, select parent Competency, configure Foundation/Intermediate/Advanced, enter description, submit. 3. Search by skill code.

**Test data:** Skill Code: MS-ST-xxxxx; Knowledge: Module and assessment

**Expected result:** Micro-skill is created and appears in search results

---

### TC-WF02-ST04 — Exception flow: Expert deletes unused Micro-skill cleanly and verifies deletion protection

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-02` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** Unused Micro-skill MS-ST2-xxxxx exists in catalog

**Procedure:** 1. Click Delete on unused Micro-skill row. 2. Confirm Delete Micro-skill in modal.

**Test data:** Unused Skill Code: MS-ST2-xxxxx

**Expected result:** Unused Micro-skill is removed cleanly from the catalog table

---

### TC-WF02-ST05 — Main path: L&D Manager creates Target Role, assigns Domain Expert, and dispatches to Expert

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** User is signed in as L&D Manager on /ld-manager/roles

**Procedure:** 1. Click Create. 2. Enter Role Title, select Assigned Subject Matter Expert, enter Role Scope & Summary. 3. Click Create & Send to Expert.

**Test data:** Role Title: WF02 System Role xxxxx; Assigned Expert selected

**Expected result:** Modal closes and dispatched Target Role row is visible in catalog

---

### TC-WF02-ST06 — Alternative flow: L&D Manager inspects Target Role details and lifecycle status

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-03` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** Target Role WF02 System Role xxxxx exists in catalog

**Procedure:** 1. Click View Details / Edit on Target Role row. 2. Inspect role details modal and close.

**Test data:** Role row: WF02 System Role xxxxx

**Expected result:** Role details dialog displays levels, assigned expert, and lifecycle status

---

### TC-WF02-ST07 — Main path: Expert opens Ontology Knowledge Graph Playground and views graph

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** User is signed in as Domain Expert on Ontology page

**Procedure:** 1. Click Explore Graph tab. 2. Verify Interactive Ontology Playground canvas loads.

**Test data:** Tab: Explore Graph

**Expected result:** Knowledge Graph Playground heading and graph view render cleanly

---

### TC-WF02-ST08 — Alternative flow: Expert opens Skill Prerequisites tab and triggers prerequisite creation dialog

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF02-04` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-system-tests.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-system-tests.webm` |

**Pre-conditions:** Micro-skills exist in organization

**Procedure:** 1. Click Skill Prerequisites tab. 2. Click Add Prerequisite / Create and verify modal opens.

**Test data:** Tab: Skill Prerequisites

**Expected result:** Skill Prerequisite creation modal opens and closes cleanly

---

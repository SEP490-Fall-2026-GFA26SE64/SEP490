# WF-02 — State Transition Test Case (1)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF02_Khoi.xlsx](../SEP490_Report5_Test_Cases_WF02_Khoi.xlsx)

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## Chi tiết

### TC-WF02-STT01 — TargetRole lifecycle: DRAFT -> SENT -> SUBMITTED -> REJECTED -> SUBMITTED -> ACTIVE -> UNPUBLISHED; invalid skip rejected

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `TR-WF02-01` |
| Loại | State transition |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `backend/src/test/java/com/adaptlearngraph/apis/Wf02ApiIntegrationTest.java` |

**Pre-conditions:** Testcontainers Neo4j running with Competency COMP-STT01 and MicroSkill MS-STT01

**Procedure:** Wf02ApiIntegrationTest.tcWf02Stt01_targetRoleStateTransitionsEndToEnd: POST/PUT /api/v1/organizations/{orgId}/target-roles

**Test data:** TargetRole ROLE-STT01 transitioning through all lifecycle states; invalid direct DRAFT->ACTIVE attempted first

**Expected result:** Direct DRAFT->ACTIVE returns 4xx; valid sequence transitions cleanly through every state

---

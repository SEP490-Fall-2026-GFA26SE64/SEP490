# Khoi — API-Integration (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role & Competency Ontology (`FR-WF02-01`..`FR-WF02-04`)
- **BM04 Minimum Target:** `8` feature API tests (`4 features × 2`: rejected input & missing permission)
- **Current Count:**
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`Integration` / `Feature: exception or permission`):** **`8`** (`TC-04`, `TC-07`, `TC-15`, `TC-16`, `TC-20`, `TC-32`, `TC-34`, `TC-39`)
  - **Automated `@WebMvcTest` + `MockMvc` Tests in Repo:** **`44`** tests across `6` WF-02 controllers

---

## 1. How Each API Integration Test Works & Traceability

All controller tests boot the Spring MVC slice (`@WebMvcTest` + `MockMvc` + Spring Security CSRF/mock users) and verify HTTP status codes, JSON error payloads, validation annotations, and role/ownership headers (`X-User-Role`, `X-User-Id`).

| TC ID | Feature | Controller & Test Class | How It Works (HTTP Request, Rejection / Permission Rule & Expected Response) |
| :--- | :--- | :--- | :--- |
| `TC-04` | `FR-WF02-01` | `CompetencyControllerTest` | `DELETE /api/v1/organizations/org-1/competencies/comp-1` when linked to an active Target Role → expects **`409 Conflict`** (`error: "Conflict"`). |
| `TC-32` | `FR-WF02-01` | `CompetencyControllerTest` | `POST /api/v1/organizations/org-1/competencies` with blank fields → **`400 Bad Request`**; with Domain Expert targeting another department → **`403 Forbidden`**. |
| `TC-07` | `FR-WF02-02` | `MicroSkillControllerTest` | `DELETE /api/v1/organizations/org-1/micro-skills/{id}` when referenced by a Competency or Target Role → expects **`409 Conflict`** (`MicroSkillInUseException`); valid unreferenced delete → **`204 No Content`**. |
| `TC-34` | `FR-WF02-02` | `PrerequisiteControllerTest` | `POST /api/v1/organizations/org-1/prerequisites` creating a cycle (`B -> A` when `A -> B` exists) → **`409 Conflict`**; with `X-User-Role: EMPLOYEE` → **`403 Forbidden`**. |
| `TC-15` | `FR-WF02-03` | `OrganizationTargetRoleControllerTest` | `PUT /api/v1/organizations/org-1/target-roles/{roleId}` with `status: "PUBLISHED"` while a level lacks competencies/skills → **`422 Unprocessable Entity`** (`INCOMPLETE_LEVEL_REQUIREMENTS`); complete role → **`200 OK`**. |
| `TC-16` | `FR-WF02-03` | `OrganizationTargetRoleControllerTest` | `PUT` with `status: "UNPUBLISHED"` as `DOMAIN_EXPERT` → **`403 Forbidden`**; as `LD_MANAGER` → **`200 OK`** (`UNPUBLISHED`). |
| `TC-20` | `FR-WF02-04` | `TargetRoleControllerTest` & `CompetencyControllerTest` | Verifies competency-to-skill and role-to-competency association endpoints enforce role authorization and reject duplicate/invalid bindings. |
| `TC-39` | `FR-WF02-04` | `TargetRoleGraphControllerTest` | `GET /api/v1/organizations/org-1/target-roles/{roleId}/graph` for missing/cross-tenant role or unauthorized actor → **`404 Not Found`** / **`403 Forbidden`** without leaking graph nodes. |

---

## 2. Source Files & Evidence

- `backend/src/test/java/com/adaptlearngraph/apis/CompetencyControllerTest.java` (`6` tests)
- `backend/src/test/java/com/adaptlearngraph/apis/MicroSkillControllerTest.java` (`8` tests)
- `backend/src/test/java/com/adaptlearngraph/apis/PrerequisiteControllerTest.java` (`5` tests)
- `backend/src/test/java/com/adaptlearngraph/apis/OrganizationTargetRoleControllerTest.java` (`18` tests)
- `backend/src/test/java/com/adaptlearngraph/apis/TargetRoleControllerTest.java` (`5` tests)
- `backend/src/test/java/com/adaptlearngraph/apis/TargetRoleGraphControllerTest.java` (`2` tests)
- Workbook log: `SEP490_Report5_Test_Cases_v2.xlsx` (`Test Runs` → `RUN-05`: `44/44` controller tests passed)

## 3. How to Reproduce
```powershell
cd backend; .\mvnw.cmd test "-Dtest=CompetencyControllerTest,MicroSkillControllerTest,OrganizationTargetRoleControllerTest,PrerequisiteControllerTest,TargetRoleControllerTest,TargetRoleGraphControllerTest"
```

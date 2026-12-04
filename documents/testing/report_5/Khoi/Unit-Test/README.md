# Khoi — Unit-Test (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role & Competency Ontology (`FR-WF02-01`..`FR-WF02-04`)
- **BM04 Minimum Target:** `12` (`4 features × 3`)
- **Current Count:**
  - **`SEP490_Report5_Unit_Test_v2.xlsx`:** **`18` function tabs** (`9` Backend + `9` Frontend)
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`Level = Component`):** **`22`** (`18` mapped 1-to-1 to the 18 tabs + `4` legacy `Component` rows)
  - **Automated Code Tests:** **`139`** (`123` JUnit 5 + Mockito backend service tests + `16` Vitest frontend unit tests)

---

## 1. How Each Unit Test Works & Traceability

### A. Backend Service Unit Tests (`UT-WF02-BE-01`..`BE-09` — JUnit 5 + Mockito)
Repositories are mocked with Mockito so every business rule runs deterministically in isolation without database I/O.

| Tab ID | Test Cases Sheet ID | Feature | Class & Method | How It Works (Inputs, Rules & Assertions) |
| :--- | :--- | :--- | :--- | :--- |
| `UT-WF02-BE-01` | `TC-42` | `FR-WF02-01` | `CompetencyService.createCompetency` | Tests valid creation (`ACTIVE` status), duplicate code rejection (`DuplicateCompetencyException`), blank code auto-generation (`COMP-GEN-*`), and `2–128` char name/description bounds (`IllegalArgumentException`). |
| `UT-WF02-BE-02` | `TC-41` | `FR-WF02-01` | `CompetencyService.updateCompetency` | Verifies Domain Expert department & job-position scope guard and Neo4j `[:HAS_SKILL]` edge linking/unlinking. |
| `UT-WF02-BE-03` | `TC-43` | `FR-WF02-01` | `CompetencyService.deleteCompetency` | Checks `countLinkedSkills` and `countRoleBindings`; deletes unlinked competencies, throws `IllegalStateException` when linked, and `NoSuchElementException` when missing. |
| `UT-WF02-BE-04` | `TC-44` | `FR-WF02-02` | `MicroSkillService.createMicroSkill` | Validates unique micro-skill code (`DuplicateMicroSkillException`), non-blank code, `2–128` char bounds, and `SkillProvision` persistence. |
| `UT-WF02-BE-05` | `TC-45` | `FR-WF02-02` | `MicroSkillService.deleteMicroSkill` | Enforces active reference protection (`MicroSkillInUseException`), missing skill (`NoSuchElementException`), and null organization guard (`NullPointerException`). |
| `UT-WF02-BE-06` | `TC-38` | `FR-WF02-02` / `04` | `PrerequisiteService.createPrerequisite` | Runs DAG cycle detection (`PrerequisiteCycleException`) on direct/transitive cycles, blocks self-loops (`A -> A`) and duplicate edges, and verifies active owned skills. |
| `UT-WF02-BE-07` | `TC-13` | `FR-WF02-03` | `OrganizationTargetRoleApplicationService.updateTargetRole` | Tests Domain Expert configuration of `SENT` roles (`skillTargets`, `levelCompetencies`, `SENT -> SUBMITTED`), `Optional.empty()` when missing, and null `roleId` / invalid status guards. |
| `UT-WF02-BE-08` | `TC-46` | `FR-WF02-03` | `OrganizationTargetRoleApplicationService.updateTargetRole` | Enforces per-level publish completeness (`IncompleteRoleRequirementsException` if any level lacks competencies/skills) and `UNPUBLISH` status alias normalization. |
| `UT-WF02-BE-09` | `TC-17` | `FR-WF02-03` | `OrganizationTargetRoleApplicationService.createTargetRole` | Verifies successor draft creation from `PUBLISHED`/`UNPUBLISHED` roles and `409 Conflict` (`ResponseStatusException`) when an active non-released draft already exists. |

### B. Frontend Pure-Logic Unit Tests (`UT-WF02-FE-01`..`FE-09` — Vitest)

| Tab ID | Test Cases Sheet ID | Feature | Module & Function | How It Works (Inputs, Rules & Assertions) |
| :--- | :--- | :--- | :--- | :--- |
| `UT-WF02-FE-01` | `TC-31` | `FR-WF02-01` | `CompetencyOntologyPage.helpers.cleanJobPositionTitle` | Strips leading O\*NET code prefixes (e.g., `15-1252.00 - Software Developers` → `Software Developers`) and safely handles blank/null titles. |
| `UT-WF02-FE-02` | `TC-33` | `FR-WF02-02` | `skillProvisionForm.validateSkillProvision` | Ensures `FOUNDATION`, `INTERMEDIATE`, and `ADVANCED` each select `MODULE_ONLY` or `CERTIFICATE_ONLY`; returns `missingLevels` if any level is unconfigured. |
| `UT-WF02-FE-03` | `TC-47` | `FR-WF02-02` | `skillProvisionForm.provisionForm` & `provisionPayload` | Bidirectional mapping between `MicroSkillDto` provisions and 3-level form state, normalizing modes and omitting blank entries. |
| `UT-WF02-FE-04` | `TC-35` | `FR-WF02-03` | `TargetRolesPage.helpers.filterRolesForManagerDepartment` | Filters L&D Manager Target Role catalog strictly by manager `departmentId`/`departmentName`/`jobPositionCodes` and excludes contradicting departments. |
| `UT-WF02-FE-05` | `TC-37` | `FR-WF02-04` | `TargetRoleGraphModal.helpers.buildAndFilterRoleGraph` | Constructs `Role → Level → Competency → MicroSkill` graph nodes/edges matching role config and filters accurately by `selectedLevel` and `searchQuery`. |
| `UT-WF02-FE-06` | `TC-48` | `FR-WF02-03` | `roleRequirements.validRequiredKnowledge` | Validates non-empty `FOUNDATION`/`INTERMEDIATE`/`ADVANCED` arrays and rejects blank/empty selections. |
| `UT-WF02-FE-07` | `TC-49` | `FR-WF02-03` | `roleRequirements.missingRoleLevelRequirements` & `missingRoleLevelCompetencies` | Detects any Target Role level missing ≥1 competency or ≥1 micro-skill with valid knowledge levels before submit/publish. |
| `UT-WF02-FE-08` | `TC-50` | `FR-WF02-03` | `roleReadiness.checkRoleReadiness` | Computes publication readiness status (`ready: true/false`) and honors the `bypassReadiness` flag. |
| `UT-WF02-FE-09` | `TC-51` | `FR-WF02-03` | `TargetRolesPage.helpers.getExpertOptionsForJobPosition` | Filters eligible Domain Experts by selected job position & department scope, falling back safely when job position is unset. |

---

## 2. Source Files & Evidence

- **Backend JUnit Tests:**
  - `backend/src/test/java/com/adaptlearngraph/services/CompetencyServiceTest.java`
  - `backend/src/test/java/com/adaptlearngraph/services/MicroSkillServiceTest.java`
  - `backend/src/test/java/com/adaptlearngraph/services/PrerequisiteServiceTest.java`
  - `backend/src/test/java/com/adaptlearngraph/services/OrganizationTargetRoleApplicationServiceTest.java`
- **Frontend Vitest Suite:**
  - `frontend/src/features/manager/ontology/WF02UnitRules.test.ts` (`16` tests passing)
- **Workbooks & Execution Logs:**
  - `SEP490_Report5_Unit_Test_v2.xlsx` (`18` tabs, all `P`)
  - `SEP490_Report5_Test_Cases_v2.xlsx` (`Test Runs` → `RUN-01`, `RUN-05`)

## 3. How to Reproduce
```powershell
# Backend unit tests (123 tests)
cd backend; .\mvnw.cmd test "-Dtest=CompetencyServiceTest,MicroSkillServiceTest,PrerequisiteServiceTest,OrganizationTargetRoleApplicationServiceTest"

# Frontend unit tests (16 tests)
cd frontend; npx vitest run src/features/manager/ontology/WF02UnitRules.test.ts
```

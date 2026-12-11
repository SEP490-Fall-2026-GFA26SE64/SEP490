UI media from this historical run have been superseded and removed; raw result metadata remains for traceability.

# WF-05 — Report 5 revision 1

Trần An Quốc · 2026-12-05 (UTC+7) · `review-2-198-gc34efc87` + test changes. The runtime JAR used in Compose has SHA-256 `4ad139d7c10fc751ad4daa7bf116f6073686b7a9c6cf8cb219a65e2915a4e33d`. Production Java and frontend source were unchanged by this task.

## Backend

| Scope | Passed | Evidence |
| --- | ---: | --- |
| Unit | 18/18 | [JUnit XML](TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |
| API integration | 12/12 | [JUnit XML](TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |
| State transition | 7/7 | [JUnit XML](TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |
| Architecture | 7/9 | [JUnit XML](TEST-com.adaptlearngraph.architecture.LayeredArchitectureTest.xml) |

MockMvc exercises the real HTTP filters, CSRF and application services on PostgreSQL Testcontainers with Flyway v88. Identity, role assignments, and catalog are controlled fixture ports. The supplemental-learning transition verifies the stored blocker and its release after qualifying evidence. The fixture uses controlled assessment context and does not exercise the full graph-backed early-retake admission path. `LayeredArchitectureTest` excludes test classes. Its failures are `webDoesNotDependOnEntitiesOrRepositories` and `webSignaturesUseNoEntities` in production controllers.

The two removed methods in `RuleAssessmentDomainTest` were `generationAlternatives` and `emptyAlternativesNeedExpert`. UT07 and UT08 cover their assertions, including preventing approval and target release when the last eligible option is missing. The post-cleanup run passed 60/60, comprising the 37 Report 5 cases and 23 related regression cases. [Domain regression XML](TEST-com.adaptlearngraph.services.RuleAssessmentDomainTest.xml), [Role regression XML](TEST-com.adaptlearngraph.services.RoleBaselineFlowTest.xml) and [RIASEC regression XML](TEST-com.adaptlearngraph.services.RiasecWorkflowTest.xml).

## Browser runs

| Run | Passed | Failed | Skipped | Evidence |
| --- | ---: | ---: | ---: | --- |
| First discovery run before web was available | 0 | 0 | 14 | Runner discovery only |
| First browser diagnostic | 0 | 2 | 12 | [JSON](playwright-01-initial.json) |
| Baseline-only rerun | 0 | 2 | 0 | [JSON](playwright-02-baseline.json) |
| Full browser rerun | 0 | 2 | 12 | [JSON](playwright-03-current.json) |

The first diagnostic failed while initializing the recording overlays. The Baseline-only rerun reached the application. In the full rerun ST01 and ST02 stopped at their configurable Role Baseline prerequisite. The other 12 cases lacked the required isolated learners, question-answer fixtures or failure-path fixtures. NFR collected zero samples. No browser case was verified to completion on this revision. ST08 includes a shared retry allowance assertion and still needs a fixture that publishes a content successor during the test.

Compose project `sep490-report5-wf05` used web `127.0.0.1:28088`, API `127.0.0.1:28085`, PostgreSQL `127.0.0.1:25435`, Neo4j ports 27475/27687 and dedicated volumes. `knowledge-seed` failed with `Development skill inventory mismatch` both before and after mounting the built revision JAR. `module-knowledge-seed` could not start. The isolated PostgreSQL instance had zero rows in `platform.assessment_item_knowledge_mapping`. The project was stopped with its volumes retained.

## Reproduction

From `backend`, with the local Docker daemon available:

```powershell
.\mvnw.cmd '-Dtest=Report5Wf05UnitTest,Report5Wf05ApiIntegrationTest,Report5Wf05StateTransitionIntegrationTest,RuleAssessmentDomainTest,RoleBaselineFlowTest,RiasecWorkflowTest' test
```

From `frontend`, with the current build and eligible seed on the isolated Compose web port:

```powershell
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
$env:WF05_FIXTURE_FILE = 'D:/path/to/isolated-wf05-fixtures.json'
npx.cmd playwright test -c playwright.report5-wf05.config.ts
```

The fixture file uses `manager` and `expert` objects with `email` and `password`, plus a `learners` map. Each learner also specifies the published `role` and `level`. The keys are `baseline`, `deadline`, `change`, `lock`, `alternative`, `approve`, `reject`, `retry`, `supplement`, `veto`, `qualify`, `mandatory`, `riasec`, `riasec-peer`, `e2e` and `nfr-0` through `nfr-5`. `answers` maps the synthetic item version UUID to its option ID. Provide `failingGenerationRequest` for ST06 and `aiFailure` credentials for ST12. Keep this fixture file and browser artifacts containing credentials out of Git. Browser JSON is written under `frontend/test-results/report5-wf05/<run-id>`.

## Historical media

[Current WF05 verification](../2026-12-11-ui-alignment/README.md) follows one learner and one pathway through four recorded segments. It shows the Baseline, Expert approval, learning and assessments, certificate approval, required supplementation and Completed/history. The full clip decoded successfully. Duration 08:00.24 and SHA-256 `a148e1e2c09c41afa4cc40bb25e9437b2c02e292394ba78e2b064448e22fa7cf`.

[Current WF05 verification](../2026-12-11-ui-alignment/README.md) combines the seven source videos for demonstration. The full 1280 × 800 WebM decoded successfully. Duration 33:39.67 and SHA-256 `f8099f9e6e375bca96b64c5de1f12131c45ee28b0b57c28a907e8c93c4f4cbb2`. Case labels are from the original recordings. [Source clips and case mapping](../../../../README.md#tc-wf05--seven-feature-videos-and-e2e).

| Approximate start | Feature | Historical cases |
| ---: | --- | --- |
| 00:00 | Baseline | F01–F03 |
| 04:57 | Role selection | F04–F06 |
| 08:33 | Pathway generation and review | F07–F09, S04 retry at about 11:30 |
| 12:38 | Adaptive learning | F10–F12 |
| 19:51 | Skill provision and assessment | F13–F15 |
| 24:52 | Certificate submission and review | F19–F20 |
| 27:20 | RIASEC and Local AI | F16–F18 |

## Workbook verification

The workbook contains 51 distinct case rows and 15 covered commitments. The six Unit feature sheets calculate 18 Passed, 0 Failed and 6 each for normal, boundary and abnormal. The template formulas remain available for Excel recalculation. Noninteractive Excel automation could not start. The alternate preview renderer does not evaluate the template's `TC-*` and `Feature*` wildcard counts consistently. The report checks those values directly against the workbook rows.

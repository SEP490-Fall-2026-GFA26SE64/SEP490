# WF05 backend CI alignment — 2026-12-11

WF05 test/configuration-only update on `update/employee-refactor-assessment-ui`, HEAD `de7ff285`, with resolved pending merge of main `364e8df4`. No commit/push or remote workflow rerun. Production source is unchanged by this test task.

## Current results

- Full `wf05-ci` profile: **203 Passed / 0 Failed / 0 Errors / 0 Skipped**, 35 executed classes.
- Existing Report 5 register: **18 unit +12 API integration +7 state-transition IDs**, all Passed; [exact case mapping](case-audit.json).
- Existing business-service register: **24 UT /101 scenarios**, all accounted for and Passed in the same full run. These are a subset of the 203 checks, not an additional 101 tests. Database-backed service cases are integration checks, not pure unit tests.
- Additional checks include a failed certificate assessment followed by a fresh qualifying pass, preserving the approved submission and failed paper/history. Existing deadline integrity-failure parking remains covered.
- ArchUnit diagnostic: 9 checks, 2 failures, 0 errors, 0 skipped. Failed rules: `webDoesNotDependOnEntitiesOrRepositories`, `webSignaturesUseNoEntities`. This diagnostic is reported separately from the established WF05 CI job; no architecture rule or production code was altered to suppress it. [Summary](architecture-summary.json).

## Changes and preserved behavior

- Replaced three removed `AssessmentPolicyService.Failure` test references with the current `exception.AssessmentFailure` contract.
- MockMvc fixtures register the actual assessment/policy/pathway/current-Role ControllerAdvice after their extraction from controllers. Actual role/CSRF/security filters and negative HTTP assertions remain.
- Certificate approval confirms the learning source and enables assessment, without awarding evidence or fulfilling the requirement. A passing assessment/outcome creates one exact certificate proof and recalculates the pathway. Pending/unassigned/stale decisions, rejected replacement history, approved submission history, frozen certificate/decision provenance, nullable module fields and replay/idempotency are asserted.
- Baseline fixtures respect exact-bank count limits: incomplete draft progress is accepted with an empty bank, completed configuration above capacity is rejected, and shared Role member capacities are evaluated per Employee paper. Atomic/stale draft and active-policy checks remain.
- `backend/pom.xml` adds opt-in `wf05-ci`: explicit 43 current test/fixture sources, 35 execution roots, and no skip/disabled/continue-on-error workaround. `LayeredArchitectureTest` is compiled for explicit diagnostics. Keep both source and execution lists current when adding WF05 tests.
- Only the WF05 workflow branch uses this profile and executes its three Report 5 roots plus current regressions. Other matrix entries and commands remain unchanged; their status is not certified by this run. The default unrestricted backend test source set still contains legacy work outside this slice.
- WF05 CI rejects `WF05_JDBC_URL`; tests must use disposable PostgreSQL Testcontainers. No development/shared database or Compose stack was used. Controlled catalog/storage/authentication ports are explicit fixtures, not end-to-end external-service proof.

## Reproduce

Prerequisites: Java 21, Maven wrapper dependencies available, Docker engine and `postgres:17.6-alpine`, no `WF05_JDBC_URL`. From `backend`:

```powershell
.\mvnw.cmd -B -ntp -Pwf05-ci test
.\mvnw.cmd -Pwf05-ci '-Dtest=Report5Wf05UnitTest,Report5Wf05ApiIntegrationTest,Report5Wf05StateTransitionIntegrationTest' test
.\mvnw.cmd -Pwf05-ci -Dgroups=report5 test
.\mvnw.cmd -Pwf05-ci -Dtest=LayeredArchitectureTest test
```

CI uses `bash ./mvnw -B -ntp -Pwf05-ci test` on Java 21/Linux. Local execution used cached Maven 3.9.11 (same version as wrapper), Java 21.0.12, Windows and Docker Linux engine. It used an external POM copied from the current product POM, with only source/resource/test paths and output redirected to outer `.tools/wf05-test-alignment-20261211`; the `wf05-ci` configuration was unchanged. All production and test resources were included. Local command: cached `mvn.cmd -o -f .tools/wf05-test-alignment-20261211/build-pom.xml -Pwf05-ci -Dsurefire.reportsDirectory=.../runs/full-wf05-final test`.

Manual review: compare the WF05 workflow branch to the profile; check 35 suite rows/203 results, all 37 Report 5 IDs and 101 business-service scenario IDs; inspect the certificate approval/assessment boundary and unchanged source hashes. This backend slice has no browser URL or UI edits. Browser/Compose/system/performance tests were not rerun. No spreadsheet/Drive updates or production-readiness claim.

## Evidence and limits

[Suite summary](suite-summary.json), [unit XML](TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml), [API XML](TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml), [state XML](TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml).

Full logs, all per-class XML (including earlier failures), recovery ZIP, initial staged-merge patch and source-preservation audit remain in the outer workspace `.tools/wf05-test-alignment-20261211`. Audit checked 1641 production/UI files and the original staged merge byte-for-byte; all preserved. Test edits are confined to the selected WF05 set. [Historical December 5 evidence](../2026-12-05-revision-2/README.md) remains unchanged. New results apply only to this local run; GitHub Actions has not been rerun or independently verified.

## Executed classes

| Class | Tests | Failures | Errors | Skipped |
| --- | ---: | ---: | ---: | ---: |
| `BaselinePolicyEditorTest` | 7 | 0 | 0 | 0 |
| `CertificateEvidencePersistenceTest` | 6 | 0 | 0 | 0 |
| `CertificateReviewServiceTest` | 5 | 0 | 0 | 0 |
| `CertificateSubmissionServiceTest` | 8 | 0 | 0 | 0 |
| `CurrentRoleSelectionStoreTest` | 2 | 0 | 0 | 0 |
| `LearningContentServiceUnitTest` | 3 | 0 | 0 | 0 |
| `Report5Wf05ApiIntegrationTest` | 12 | 0 | 0 | 0 |
| `Report5Wf05StateTransitionIntegrationTest` | 7 | 0 | 0 | 0 |
| `Report5Wf05UnitTest` | 18 | 0 | 0 | 0 |
| `RequirementPathwayAdmissionServiceTest` | 3 | 0 | 0 | 0 |
| `RequirementPathwayGenerationPersistenceTest` | 3 | 0 | 0 | 0 |
| `RequirementPathwayGenerationServiceTest` | 3 | 0 | 0 | 0 |
| `RequirementPathwayLevelOrderPersistenceTest` | 1 | 0 | 0 | 0 |
| `RequirementPathwayLevelOrderTest` | 6 | 0 | 0 | 0 |
| `RequirementPathwayPersistenceTest` | 8 | 0 | 0 | 0 |
| `RequirementPathwayPlanningServiceTest` | 6 | 0 | 0 | 0 |
| `RequirementPathwayReviewServiceTest` | 6 | 0 | 0 | 0 |
| `RequirementPathwayWorkflowTest` | 1 | 0 | 0 | 0 |
| `RiasecAiClientTest` | 3 | 0 | 0 | 0 |
| `RiasecServiceTest` | 9 | 0 | 0 | 0 |
| `RiasecWorkflowTest` | 3 | 0 | 0 | 0 |
| `RoleBaselineFlowUnitTest` | 9 | 0 | 0 | 0 |
| `RuleAssessmentAttemptPersistenceTest` | 8 | 0 | 0 | 0 |
| `RuleAssessmentAttemptServiceTest` | 19 | 0 | 0 | 0 |
| `RuleAssessmentContextTest` | 4 | 0 | 0 | 0 |
| `RuleAssessmentDomainTest` | 10 | 0 | 0 | 0 |
| `RuleAssessmentOutcomePersistenceTest` | 7 | 0 | 0 | 0 |
| `RuleAssessmentTest` | 6 | 0 | 0 | 0 |
| `ScopedAssessmentPolicyPersistenceTest` | 5 | 0 | 0 | 0 |
| `ScopedAssessmentPolicyServiceTest` | 3 | 0 | 0 | 0 |
| `SharedRoleBaselinePolicyTest` | 3 | 0 | 0 | 0 |
| `SharedSkillAssessmentPolicyPersistenceTest` | 2 | 0 | 0 | 0 |
| `SharedSkillAssessmentServiceTest` | 3 | 0 | 0 | 0 |
| `SkillKnowledgeEvidencePersistenceTest` | 1 | 0 | 0 | 0 |
| `SkillLearningServiceUnitTest` | 3 | 0 | 0 | 0 |

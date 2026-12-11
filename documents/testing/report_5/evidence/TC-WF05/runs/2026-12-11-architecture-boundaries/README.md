# Controller architecture boundaries — 2026-12-11

## Verified outcome

Full `wf05-ci` profile: **224 Passed /0 Failures /0 Errors /0 Skipped**, 38 classes. This includes all **9 ArchUnit rules**, all **12 new focused checks**, the existing **37 Report 5 IDs**, and the existing **24 UT /101 business-service scenarios**. These counts overlap and must not be added to224. Database-backed cases are service/integration checks, not pure unit tests.

The two architecture failures recorded in [r1](../2026-12-11-ci-alignment/README.md) are resolved. Architecture rules, imports and package exclusions were not weakened or changed. The CI profile now executes `LayeredArchitectureTest` by default rather than compiling it for a separate diagnostic only. It compiles45 explicit current test/fixture files and executes38 roots. Other CI groups/commands are unchanged.

## Changes

- `DemoCheckpointController` delegates through `DemoCheckpointService`, wired under the existing local/non-prod/configuration gate. Authorization, NOT_CAPTURED guard and member seeding run in the same order; capture and baseline capture retain the same token/attempt arguments and existing store guards. Status projection and HTTP errors/cache headers are preserved.
- `RuleAssessmentController` retains its Spring service constructor and removes the obsolete repository constructor. Both direct test construction callers now construct the existing demo service explicitly.
- Both question/certificate HTTP error handlers use `exception.QuestionBankFailure`. The original `QuestionBank.Failure` remains a subclass with the same constructor/status/message contract, preserving existing domain throw/catch behavior. Baseline keeps no-store; the certificate staff-error response keeps its existing absent cache header.
- New tests assert ordering, denial/non-captured guards, argument forwarding, exact status/error bodies and cache behavior, including errors thrown as the original domain subtype. They use mocks/MockMvc and never capture/seed/reset a real checkpoint.

## Reproduce and review

From `backend`, with Java21, Docker/Testcontainers and no WF05_JDBC_URL:

```powershell
.\mvnw.cmd -B -ntp -Pwf05-ci test
.\mvnw.cmd -Pwf05-ci '-Dtest=LayeredArchitectureTest,DemoCheckpointServiceTest,ControllerFailureBoundaryTest' test
```

CI uses `bash ./mvnw -B -ntp -Pwf05-ci test`. Local verification used Java21.0.12, cached Maven3.9.11 (wrapper version), Windows/Docker Linux and disposable PostgreSQL17.6-alpine. Current product POM/profile and all main/test resources were used through an external POM with absolute source/resource paths and output redirected to outer `.tools/archunit-boundaries-20261211`. No dependencies installed. No browser or application URL applies to this backend-only slice.

Manual review:

1. Check the default profile includes all9 architecture checks and both new test classes.
2. Compare the four controller routes, body fields, cache headers, status codes and checkpoint guard ordering with the source snapshot.
3. Check [suite-summary.json](suite-summary.json), [case-audit.json](case-audit.json) and the XML files below for224 results,37 stable Report5 IDs and101 mapped business-service scenarios.
4. Confirm no production checkpoint action, development DB/Compose, UI/browser, migration, dependency, commit/push/deploy or remote Actions rerun was performed.

## Evidence and limits

[ArchUnit XML](TEST-com.adaptlearngraph.architecture.LayeredArchitectureTest.xml), [checkpoint service XML](TEST-com.adaptlearngraph.services.DemoCheckpointServiceTest.xml), [HTTP boundary XML](TEST-com.adaptlearngraph.services.ControllerFailureBoundaryTest.xml), [unit XML](TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml), [API XML](TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml), [state XML](TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml).

Raw logs, all per-class XML, source snapshot ZIP, original staged/unstaged patches and preservation manifest remain in outer `.tools/archunit-boundaries-20261211`. Only the approved source/test/configuration surfaces changed; the original staged merge and architecture rules are unchanged. Earlier r1 evidence is historical and preserved. The legacy SharedSkillScopeHttpTest constructor caller was adapted but its older suite remains outside the current CI profile and was not rerun. Whole-repository legacy suites, UI/system/performance/end-to-end checks and GitHub Actions were not run. Local success does not establish remote CI green, actual deployment or production readiness.

## Executed suites

| Class | Tests | Failures | Errors | Skipped |
| --- | ---: | ---: | ---: | ---: |
| `LayeredArchitectureTest` | 9 | 0 | 0 | 0 |
| `BaselinePolicyEditorTest` | 7 | 0 | 0 | 0 |
| `CertificateEvidencePersistenceTest` | 6 | 0 | 0 | 0 |
| `CertificateReviewServiceTest` | 5 | 0 | 0 | 0 |
| `CertificateSubmissionServiceTest` | 8 | 0 | 0 | 0 |
| `ControllerFailureBoundaryTest` | 7 | 0 | 0 | 0 |
| `CurrentRoleSelectionStoreTest` | 2 | 0 | 0 | 0 |
| `DemoCheckpointServiceTest` | 5 | 0 | 0 | 0 |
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

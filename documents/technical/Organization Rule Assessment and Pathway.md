# Organization-rule assessment and pathway — current source contract

## Initial same-Skill level dependencies — 2026-12-03

New requirement pathways chain the missing knowledge levels established by the selected Baseline, within the same Skill and Skill version. Missing F/I/A creates F → I → A; subsets chain only the missing levels. Required steps are presented low-to-high within each Skill, retaining the encounter order of independent Skills. Passed levels are not recreated as prerequisite steps, and this does not expand unassessed cross-Skill prerequisites or rank modules.

`RequirementPathwayAdmissionService.Baseline.groupIds` retains actual TARGET group IDs in the internal immutable planning snapshot. `RequirementPathwayGenerationService.initialDependencies` attaches each initial edge to the real Baseline attempt and lower-level group. Existing dependency UUID fields and PostgreSQL projections are unchanged; no DDL or historical backfill is introduced. `RequirementPathwayValidationService` checks these edges against the frozen input and rejects missing/replaced initial dependencies, while later Skill Assessment edges retain their existing source validation.

Existing access guards and Employee lock fields enforce the new edges; review treats dependency-bound positions as fixed. Previously started authentic content keeps its existing read access. Recalculation keeps initial edges and deduplicates dependency pairs. This is a new-pathway development slice; verification and remaining gates are recorded in [the dedicated evidence](../testing/integration/REQ-042-F01-initial-level-order-2026-12-03.md).

> Current source separates Skill Assessment configuration by Role. The unchanged Expert editor activates common settings for currently assigned Roles; a shared Skill uses its learning Role's configuration. Attempt history, used attempts and waiting periods still share the same Employee + Skill + knowledge level + Skill version across Roles and modules. Configuration isolation is implemented; full attempt isolation by Role is not. Existing papers retain their original settings. Runtime behavior has not been verified.

Source checkpoint: 2026-11-07, `61d334c307e0a6a604c13b9d265f3e9d3749722c`, branch `Generate-Initial-Adaptive-Pathway-v3`. Confirmed decisions and the later configuration-scope decisions define intended behavior. The observations below describe checked-in implementation; they do not establish applied DB state, runtime acceptance or new business approval. The Docker Linux engine was unavailable during this read-only review; no service was started and no migration/seed was applied.

Update checkpoint: 2026-11-09, working-tree changes based on HEAD `21ab1e4` on the same branch. Sections1.2–1.5 and the route/navigation notes include the subsequently approved implementation. The original checkpoint above describes the November7 review only. Later bounded local API/fixture actions are distinguished from source checks below; this document refresh itself makes no runtime changes and runs no executable tests. Working-tree updates are not a new commit or production acceptance.

<a id="shared-role-baseline-2026-11-19"></a>

## Shared Role baseline and review — source update, 2026-11-19

This section supersedes older baseline Role-Level scope, fixed-duration and combined save/activation descriptions in the dated checkpoints below. It describes the working source, not applied remote configuration.

`AssessmentPolicyScope.roleKey` uses a distinct SHA-256 namespace (`SHARED_ROLE_BASELINE` + Role ID), leaving existing Role-Level keys and policy IDs intact. `Neo4jAssessmentPolicyCatalog` retains those legacy scopes for history and adds a shared scope with `ALL_ROLE_LEVELS`, an exact catalog fingerprint and `memberLevels` containing each Level's own groups. Configuration expands common knowledge-level rules over the union; Employee admission continues to use only the selected Level's requirements after existing evidence/exemption rules. Legacy scopes are read-only for new mutations; historical accepted receipts may replay after current authorization checks.

Existing scoped JSONB stores own drafts, immutable policy versions, active pointers and receipts; no DDL or data rewrite is required. New shared policy JSON adds `baselineTiming: { secondsPerQuestion }` with `timeLimitSeconds: null`. Old fixed-time payloads deserialize with absent `baselineTiming` and keep their original serialization/hash domain. Skill Assessment rejects baseline timing and retains fixed-duration/quota rules.

`PUT /assessment-policies/BASELINE/scopes/{key}/draft/editor` explicitly saves local progress. On first Save, `draftId:null`, `expectedRevision:0` and `expectedActivationRevision` atomically create/update a draft; subsequent Saves require its exact ID/revision. Opening, changing fields and wizard navigation make no mutation. `POST .../activation` consumes only the saved revision with activation/catalog checks. New combined-completion commands return `SAVE_BEFORE_ACTIVATE_REQUIRED`; exact previously accepted combined receipts remain read-only replayable. No silent save occurs during activation.

The per-knowledge-level configuration upper bound is the smallest eligible exact Skill/version bank across the shared Role scope, capped at 500. Draft progress may remain incomplete, but entered counts must fit this bound. Activation checks every applicable member-Level bank and returns `REQUIRED_GROUP_BANK_EMPTY` with Level ID/name, Skill ID/name and knowledge level for empty banks. Admission rechecks its own groups and rejects positive shortages with `INSUFFICIENT_APPROVED_GROUP_BANK`; it never reduces configured counts or passing thresholds. Sample distinct eligible item-version IDs and freeze the configured counts/thresholds and checked `secondsPerQuestion × selected total` into the new paper/deadline. Existing frozen papers are read/resumed without recomputation. New baseline admission requires the shared Role policy; no legacy fallback or automatic promotion exists. A future Expert/L&D bank-minimum request/approval workflow is outside this implementation.

Baseline directory accepts `WORKLIST`, `ACTIVE` and `HISTORY`: worklist excludes active-only policies; current tabs use one Role row, while archived legacy scopes retain member-Level identity. Activation routes the UI to Active with the activated Role filter. Results group by Skill ID, retain per-level status and expand frozen score details; a unique Skill passes only if all its required groups pass. Learning gaps remain level-specific.

Employee pathway empty/pending/failure states retain the target header and graph/timeline shell, using only real target identity and no fabricated nodes/progress. The nullable current-pathway read accepts Spring's HTTP200 empty body as actual absence; archive reads still require a valid body, and non-200 failures remain errors. Expert Include maps an exact module ID/revision/content version to the selected eligible requirement; it never substitutes another node based on labels. Version/provision/eligibility restrictions remain enforced. Check reveals actionable issues and node navigation; `MODULE_OPTIONS_CHANGED` optionally identifies `moduleId`/`moduleRevision`, retaining distinct affected options. Reject uses the existing confirmed reason/authorization lifecycle in the shared action area.

RIASEC stops automatic polling after persistent401/403/404; explicit Reload remains available. A missing-route404 has deployment-specific feedback, distinct from asynchronous worker failures. [Deploy instructions](../../deploy/README.md#riasec-route-and-private-inference) cover enablement, workspace V74, private inference/model setup and resource review. Tenant/actor, session/CSRF, receipt and historical ownership boundaries are unchanged.

## 1. Scope and ownership

| Owner | Current responsibility |
| --- | --- |
| Neo4j | Tenant Role/member Level/Competency/MicroSkill catalog, `requiredKnowledgeLevels`, exact prerequisite pairs, released Module projection and Certificate definitions. No learner attempts, achievement or pathway progress. |
| PostgreSQL | Trusted workspace identity/entitlement, selection and target lock, Question Bank, scoped policies, frozen attempts/answers/group results, learning progress/completion, official evidence/review, certificate submissions/decisions, requirement snapshots/revisions/approval/bypass, audit/outbox/jobs/receipts. |
| Private asset adapter | Learning media and certificate PDF/image bytes. PostgreSQL retains owned metadata/object keys; Neo4j never stores learner uploads. |

Production backend remains Java 21/Spring Boot 3.5. Source uses existing `apis → services → repository/entities` ownership, JPA/native scoped queries and SDN/Neo4jClient. JPA and graph transaction managers are separate; graph reads plus PostgreSQL writes are not a distributed atomic transaction. Fingerprint/version revalidation detects supported drift; it is not proof that every cross-store race is closed.

The current rule composition is explicitly local: `local & workspace-baseline & !local-baseline-demo & !prod`. Assessment APIs require `assessment.baseline.workspace.enabled=true`; pathway/certificate flow also requires `pathway.initial.enabled=true`. Old IRT/optimizer controllers use disjoint demo profiles; retained classes/tables are not an active workspace fallback. Enabled source is not evidence of a production deployment.

## 1.1 Confirmed operating rules - 2026-11-08

Current operating rules, aligned with the text update on 23 November 2026:

1. Generation includes eligible alternatives for actual unmet requirements. Assigned Expert can remove unstarted options; started/completed options remain protected.
2. Bypass requires fresh absence of suitable module/certificate provision. Emptying a selection does not permit bypass or award achievement.
3. Expert configuration must stay within assigned Roles. The unchanged Expert editor activates common settings only for currently assigned Roles. A Skill uses the settings of its learning Role, even if another Role includes the same Skill.
4. Drafts precede unconfigured entries. Save & Activate saves then activates; retry repeats only the failed stage.
5. Assessment history, active attempt, retake allowance and wait are shared for the same Employee, Skill, knowledge level and version across modules. Each module still needs authorized learning completion.

## 1.2 Confirmed employee placement and learning targets - 2026-11-09

Scope: baseline configuration, Employee Role/Level selection, baseline/results, pathway submission/review/approval, learning, Skill Assessment, prerequisites and pathway completion. Admin authoring and other product flows are outside this change. The original approval covered implementation and related documents; subsequent explicitly approved local API synchronization and bounded certificate fixture actions are distinguished in sections1.4–1.5. No executable test suite was authorized or run for these changes.

- The Admin-assigned Role/Level describes the employee's actual company position. It is separate from the selected learning target and is not learning evidence or a reason to skip a baseline, learning requirement or prerequisite.
- Employee target selection uses every available Role in the authorized organization catalog, without filtering by the employee's department or assigned Job Position. Existing organization ownership, catalog availability, assessment activity and pathway locks remain enforced.
- With no assigned Role or no assigned Level, existing free selection remains. For the same assigned Role with a configured Level, only a higher member Level is eligible: lower numeric rank means higher seniority (Senior=1, Middle=2, Junior=3 in the supplied example). Other Roles permit any available member Level; ranks are not compared between different Roles. Match stable Role identity/code and actual member-Level identifiers, not display names or digits extracted from IDs. An assigned Level that cannot be resolved must be corrected or refreshed rather than guessed.
- Apply this rule when a new/changed target is persisted under the learner lock. Do not apply it when reading, resuming or progressing an existing target/pathway, or replaying an already accepted command. Admin reassignment must not hide, replace, invalidate or reset that learning target, baseline, pathway, approval, prerequisite state or learning history. For example, an existing Role A/Junior pathway continues after Admin assigns Role A/Senior.
- A bound unfinished pathway prevents changing the target Role or Level, including during generation/review/learning. Retain the existing server-owned completion/unlock policy and assessment-in-progress guard. Show a clear locked-target message and a link to the current pathway; do not report a rejected change as successful.

Source delta: `RoleBaselineFlow.View` now returns own `placement` (nullable Role ID/code/name and assigned Level label) separately from `selection` and `progress`, plus `targetLocked`. `JpaEmployeeCareerPlacements` reads only the trusted organization/account's active membership and existing Admin-owned `jobPositionName` encoding (` || TR:`); it neither grants directory access nor changes Admin storage. This compatibility reader must follow any future owner-approved placement-storage replacement. `CurrentRoleSelectionStore` enforces the new-target rank rule at the shared write boundary after existing lock checks and before state changes. No schema/seed/reset is needed for rank, which already exists in the catalog projection.

The Employee catalog uses the backend Role/member-Level IDs, ranks, fingerprints and requirements directly. Selection/progress come from the persisted backend response; department-scoped reconstruction, browser selection overrides, generated IDs, fabricated READY states and success fallbacks on API errors have been removed from this flow. Other browser prototypes/Admin/Profile behavior are unchanged by this scoped implementation. Runtime correctness remains unverified.

Deployment compatibility: an older running API may return only `selection` and `progress`. A missing `targetLocked` is treated as unknown, not `false`: the Employee view retains the server's learning data, displays a selection-unavailable notice and blocks target-change actions until the API is updated. Malformed present fields still fail validation. This is not a browser selection/READY/success fallback. Frontend source reload and backend compilation alone do not update the running packaged API.

## 1.3 Employee Overview projection - 2026-11-09

Overview reads the saved target, compatible evidence, history and current pathway. Viewing does not start attempts or award achievement.

- Skills meeting target counts original target Skills whose required levels are met through Baseline or official achievement.
- Levels met includes target levels and added prerequisites.
- Required pathway steps completed counts fulfilled required steps, excluding bypassed steps.
- A current learning gap takes precedence over an older Baseline pass. Expanded levels show the evidence source and current pending/achieved state.
- Target Skills and added prerequisites remain distinguishable. Pathway lines show learning order.
- Start/end/duration follow first-approval timing. Missing data remains unavailable. Pathway completion does not imply official achievement for every target level.

RIASEC stays independent. Start/Continue opens its dedicated assessment page; confirmed submission returns to Overview.

## 1.4 Certificates workspace and development provisions - 2026-11-09

Expert Certificates has its own sidebar route `/expert/certificates`, with separate catalog and employee-evidence-review tabs. Ontology no longer embeds those two lists. Catalog search and knowledge-level filters run before pagination in the owned graph query. The creation dialog has a searchable clickable Skill/knowledge pair list, certificate details, and confirmation steps; selection starts empty and no Skip/unassigned certificate is supported. The visible URL label is Reference URL; exact certificate-only provision checks, HTTPS validation, expected Skill version, replacement history and idempotent commands remain authoritative. The page omits its standalone visible header. Certificate links/actions use distinct spacing and semantic primary/secondary colors.

Review has pending and reviewed-history views. GET certificate-submissions accepts status PENDING (default) or REVIEWED (APPROVED and REJECTED), filtering within current owned Role assignments before paging. Assignment discovery includes completed submissions, so history remains available after the pending queue empties; this does not grant cross-organization or unassigned access. Responses include nullable learnerName from the same-organization account/profile; UI displays a generic Employee label if unavailable, never a raw UUID. History details retain decision reason/time and original evidence. Rejecting preserves the immutable submission/decision and awards no evidence; the Employee may submit a replacement linked to the latest rejected submission under the existing approved-pathway/current-provision checks. Certificate creation alone awards no learner evidence.

Certificate leaves now share the same rendering in Roadmap and Timeline. A persisted requirement state `FULFILLED` selects the existing success-green background/border; unresolved requirements retain their normal pending styling. The display follows official requirement achievement after evidence/recalculation, not certificate definition publication, a successful upload, or a pending submission. This corrects the previously hardcoded unresolved color on the certificate leaf; it does not change scoring, approval, evidence or stored pathway state.

`backend/src/main/resources/db/seed/application-developer-certificates.json` defines two explicit development references: MS-FS12/INTERMEDIATE (input validation) and MS-FS08/ADVANCED (ICT code review), both bound to Skill version0.12.1 without Outcome Codes. The gated development module seed applies these provisions after releasing modules, including when its module-release receipt already exists. Therefore a fresh normal development bootstrap supplies these two certificate routes from the start. Other levels remain module-only; released module documents and their history are retained. These are shared Skill-level provisions, so every Role requiring the same pair sees the same mode. Reference links are development learning references, not issued employee credentials or human approvals. The sealed catalog comparison recognizes only this exact marked fixture; unrelated catalog drift is still rejected. Existing authored/replaced definitions are preserved by explicit drift checks instead of being overwritten on reseed.

The separate `certificate-pathway-fixture` runner is non-production, requires the workspace-development gate plus an explicit enable/request/revision, and accepts only the user-approved development request `f7dd9f48-1290-4b50-bdce-cd0e5ec6dbed`. It refuses changed/started/resolved target steps, existing target evidence/attempts, target dependencies, wrong learner/Role, or revision drift. It retains pre-change graph/pathway snapshots, reuses the normal immutable revision/projection/audit/outbox publisher, changes only those two steps, and leaves the new revision awaiting actual Expert approval. Ordinary API startup and fresh bootstrap never run this existing-pathway conversion. No attempts, submissions, completion or approvals are seeded.

## 1.5 Employee navigation, eligibility and feedback - 2026-11-09

- Finalized Skill Assessment results include Back to pathway. Per-module actions distinguish Open (no attempt), Resume (unfinished attempt), and Retake (finalized attempt), with a separate Assessment history dialog for the exact module/revision. History reads do not create attempts. Retake remains subject to the server's current context, attempt allowance, wait and learning/prerequisite checks.
- Discovered prerequisites are displayed before their dependents in both Roadmap and Timeline using persisted dependency edges. Unrelated steps retain order; shared prerequisites appear once; parallel supplements remain separate. This display ordering does not rewrite stored ordinals/history or invent new prerequisites.
- Module content completion, passing the MAIN assessment group, and official requirement achievement remain distinct. Ordinary missing prerequisite evidence retains the MAIN pass while the supplement is completed; already achieved prerequisite failure creates review work without revoking earlier achievement. A configured all-wrong veto can still require a full retake.
- A replacement provision revision awaiting Expert review does not inherit approval automatically. The current Employee projection hides its module/certificate options when no accepted step set exists and marks them locked. Stored options/history remain intact; this is different from deletion or an assessed prerequisite gate. The approved development conversion initially changed revision5's16 module choices into revision6's14 module choices plus2 certificates, with the new revision awaiting actual Expert approval. This is a dated transition observation, not a claim about the latest live revision.
- Existing UI limitation: the generic locked message can say Required supplementation is pending when the actual cause is pending Expert approval. No contextual-message fix or partial-revision approval behavior is claimed by this documentation update.

Source/build checks passed for the delivered changes: frontend build/type-check/scoped lint, backend offline package with all tests skipped, and diff checks. Bounded local deployment checks confirmed healthy API/JAR identity, retained other service containers and explicit seed/migration-off normal API configuration. These do not establish authenticated end-to-end UI behavior, a fresh-volume bootstrap, rejection/resubmission execution, every concurrency boundary or production readiness.

### 1.6 Outcome Code retirement — source update 2026-11-09

Outcome Codes are removed from new authoring and all module/question/evidence matching. A module teaches one complete Skill at one knowledge level. Pathways include every valid module for the same organization, Skill, knowledge level and Skill version; existing release/review, revision/content, prerequisite, official-evidence and approval rules still apply. Human-readable objectives/descriptions remain.

Compose now mounts `ontology_seed-skill-level.json`; the complete module manifest and the 711-question development bank have updated byte checksums and no OC fields. Sealed catalog verification remains exact for the declared properties, inventory and relationships; only legacy OC properties are outside the new expected property set. The two Application Developer certificate provisions remain MS-FS12/INTERMEDIATE and MS-FS08/ADVANCED. New policy catalog hashes exclude OC. Existing development policy fingerprints can be recognized from the checksum-pinned original catalog plus unchanged current non-OC semantics; published policy content/hash and activation are retained.

V63 was prepared in all three supported migration lineages. After explicit user approval, the local workspace lineage migrated V62->V63 and API `without-oc-20261109` was synchronized with startup seed/Flyway disabled. Immediately after migration all178 existing tables retained their data hashes;711 version bindings were added. Health/JAR and authenticated read-only Employee/Expert GETs returned successfully; other four service containers retained their IDs. No reset/reseed,assessment/submission/approval command or executable test ran.

The demo was read at revision7/APPROVED before migration. After API startup the existing refresh worker appended revision8,also APPROVED with approval basis6. Plan comparison shows only13 legacy OC option lists emptied;12 steps,3 dependencies,all other module/state/provenance fields remain identical. Historical pathway rows through7 and account/target/learning/attempt/answer/result/evidence/certificate/approval tables remained unchanged. Source snapshots were never edited in place. Fresh-volume bootstrap,authenticated visual behavior and full-flow correctness remain unverified.

<a id="current-flow-2026-11-18"></a>

## 1.7 Baseline → pathway → Skill Assessment → recalculation — current source, 2026-11-18

### Configuration and authority

L&D configures Baseline per organization and Role; selected Level determines Employee groups. Counts, passing rules, seconds per question, attempts and wait follow saved settings. Save & Activate saves then activates the saved revision.

Skill Assessment uses common F/I/A and prerequisite settings with mandatory quotas and retake rules. A concrete policy is retained with each new paper. Expert authority follows assigned Roles. The Expert's common configuration is activated separately for each currently assigned Role. A new paper uses its owning Role's configuration. Shared Skills do not share configuration between Roles. Historical configurations and frozen papers are retained.

Required groups need sufficient Published questions. Missing bank or invalid references block the affected operation. Matching uses organization, Skill, knowledge level and Skill version; Outcome Codes are retired.

### Ordered learning flow

1. Employee selects Role and Level. Admin placement is separate; an unfinished pathway binds both learning-target fields.
2. Baseline checks target Skills through required knowledge levels, including lower levels and certificate-mode Skills. Compatible official evidence and retained lower-level history are considered. A pass can avoid initial learning but never grants official achievement. Baseline does not invent unassessed cross-Skill prerequisite needs.
3. Employee confirms a pathway request. Generation creates actual requirement steps with module alternatives or a certificate; missing provision stays explicit.
4. Assigned Expert adjusts supported choices/order. Changes autosave; Check focuses exact Skill/knowledge issues. Approval waits for acknowledged saving and valid coverage. Reject requires a reason and preserves repairable work. Bypass needs genuinely missing suitable provision; the current editor has no Bypass action.
5. First approval sets calendar-month timing in UTC. Later updates preserve this clock, accepted work and valid approval.
6. Employee completes approved content. Skill Assessment checks MAIN, its lower levels and cross-Skill prerequisites, which current readers assess at Advanced.
7. Actual failed prerequisite groups may add work even when MAIN fails. Cross-Skill prerequisites precede missing lower main-Skill levels. Official achievement is retained with NEED_REVIEW where appropriate.
8. Missing needs require actual learning/evidence. Completing them does not rewrite the old paper; Employee takes a new full assessment when eligible. Attempts/wait/history are shared for the same Employee/Skill/knowledge/version across modules.
9. Qualifying assessment or approved evidence creates official achievement and updates the pathway. Submission alone does not. A processed result may still leave learning pending.
10. Refresh preserves completed work, exclusions, valid approval and history. Certificate replacement affects new pathways after publication; old pathways retain their original definition. Carried bypass work stays parallel to a new target.

### Certificate publication and notifications

Expert imports, resolves conflicts/duplicates, reviews and submits definitions. L&D acknowledges the exact revision and approves/rejects it; batches support 100 definitions. Publication can be pending or require retry. PostgreSQL holds authoring/review; Neo4j holds published definitions. Learner evidence review is separate: approval reason optional, rejection reason required.

Assigned Expert receives Important in-app pathway/evidence requests; L&D receives in-app content submissions. Active non-staff Employees can receive semantic pathway/certificate mail. Staff requests stay in-app. SMTP acceptance does not prove inbox delivery.

Shared configuration API is /api/v1/assessment-policies/SKILL_ASSESSMENT/shared. Other assessment/pathway/certificate APIs retain their owners and guards. Local feature gates and background workers must be enabled in a running environment; source presence is not runtime proof.

![Current baseline to pathway and recalculation flow](../diagrams/baseline-pathway-flow.svg)

[Flow source](../diagrams/baseline-pathway-flow.puml) · [PNG](../diagrams/baseline-pathway-flow.png) · [Assessment schema](../diagrams/postgresql-assessment.svg) · [Pathway schema](../diagrams/postgresql-pathway.svg). Images are selected workspace source views aligned on 2026-11-23, including Role configuration, independent/shared attempts and V79-V82 certificate/notification additions. Old global DB catalog JSON/DB-xx captures keep their original lineage/date. RIASEC V74 remains separate and unchanged.

Source owners: [policy](../../backend/src/main/java/com/adaptlearngraph/services/ScopedAssessmentPolicyService.java), [catalog scopes](../../backend/src/main/java/com/adaptlearngraph/repository/Neo4jAssessmentPolicyCatalog.java), [context](../../backend/src/main/java/com/adaptlearngraph/repository/CurrentRoleKnowledgeCatalog.java), [attempts](../../backend/src/main/java/com/adaptlearngraph/services/RuleAssessmentAttemptService.java), [outcomes](../../backend/src/main/java/com/adaptlearngraph/services/RuleAssessmentOutcomeService.java), [review](../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayReviewService.java), [recalculation](../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayRecalculationService.java), [refresh](../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayRefreshService.java), [timing](../../backend/src/main/java/com/adaptlearngraph/services/PathwayTiming.java). These are checked-in safeguards, not all-entry authorization/concurrency/runtime certification. Earlier WF05/certificate evidence keeps its exact fixture/version; closed work is not reopened here.

[Certificate definition review/publication sequence](../diagrams/mermaid/seq-13.png) ? [Editable source](../diagrams/mermaid/seq-13.mmd). It complements Employee evidence review without merging their approval responsibilities.

## 2. Source-defined diagrams

[Assessment storage](../diagrams/postgresql-assessment.svg), [pathway storage](../diagrams/postgresql-pathway.svg), [ontology](../diagrams/neo4j.svg) and [business flow](../diagrams/mermaid/swimlanes/act-05.png) describe the current source structure. These are not live database captures.

## 3. Neo4j physical mapping

| Element | Current source mapping and boundary |
| --- | --- |
| Role and member Level | Existing Role/Level topology and explicit target knowledge. Baseline also checks lower levels without granting achievement by inheritance. |
| Skill provision | `moduleOnlyKnowledgeLevels` / `certificateOnlyKnowledgeLevels` configure disjoint per-level provision. Readers also recognize common `provisionMode`; conflicting/unconfigured mappings fail readiness. Skill version remains required. Legacy Outcome Code properties are read-only history, never new requirements. |
| Module | Exactly one `TEACHES` Skill; payload/projection pins `knowledgeLevel`, `skillVersion`, module revision and contentVersion. Eligible alternatives require matching Skill/version/level and approved active released complete content; every valid module is included. Teaching focus/difficulty and numeric readiness are retired from this flow. V61 rejects price in new authoring documents; old price-bearing snapshots remain history. |
| Prerequisite | `MicroSkill -HAS_SKILL_PREREQUISITE-> MicroSkill` carries `dependentKnowledgeLevel` and `prerequisiteKnowledgeLevel`. The assessment context traverses the exact transitive closure with cycle/duplicate/capacity checks. Initial baseline planning does not traverse it to invent learning needs. |
| Certificate | `MicroSkill -REQUIRES_CERTIFICATE-> Certificate`, not `Certificate -CERTIFIES-> Skill`. Definition contains id/org/name/description, knowledgeLevel, skillVersion, HTTPS referenceUrl, version/lifecycle and actual author metadata. One active definition for the configured certificate-only pair; definitions are not learner evidence. |

Source owners: [CurrentRoleKnowledgeCatalog](../../backend/src/main/java/com/adaptlearngraph/repository/CurrentRoleKnowledgeCatalog.java), [Neo4jAssessmentPolicyCatalog](../../backend/src/main/java/com/adaptlearngraph/repository/Neo4jAssessmentPolicyCatalog.java), [RulePathwayCatalog](../../backend/src/main/java/com/adaptlearngraph/repository/RulePathwayCatalog.java), [CertificateCatalogRepository](../../backend/src/main/java/com/adaptlearngraph/repository/CertificateCatalogRepository.java). Certificate writes lock/recheck the owned Skill and expected Skill version, retain prior definitions and reject conflicting provision. Current catalog creation sets definition reviewStatus APPROVED with actual author metadata; it is not an L&D learner-evidence review.

## 4. PostgreSQL schema mapping

This is **source-defined schema**, including forward V50–V63, not a fresh `pg_catalog` capture. Select exactly the instance's existing [migration lineage](MIGRATION_LINEAGES.md); `workspace-baseline` defaults to `db/workspace-migration`, with an explicit location override. UUID workflow identities coexist with existing text organization/learner keys in learning tables. Cross-store catalog IDs are text snapshots, never SQL FKs into Neo4j.

### 4.1 Policies, questions and papers

| Table | Current fields, keys and handling |
| --- | --- |
| Existing `question_bank_workspace` / `item_version` | Staff authoring/review/version owner and protected key remain. Question content now uses exact Skill + knowledgeLevel + Skill version + mandatory, not difficulty-to-knowledge conversion. Four distinct options and one correct answer are required at submission. Legacy unclassified published items cannot silently qualify. |
| `question_bank_scope` (V59) | PK org+bank; bank unique across organizations. Allows one authoring workspace to retain multiple owned source banks without moving/publishing/reclassifying their items. |
| `assessment_item_knowledge_mapping` (V52/V59) | PK item_version_id; owned bank FK now points to `question_bank_scope`; skill/knowledge/mandatory, mapping_version/hash. V63 permits NULL legacy outcome_code for new mappings; existing mapping hashes are unchanged. Published item/skill/owner consistency and immutable mapping protect frozen papers. |
| `assessment_item_skill_scope` (V63) | Append-only item-version → Skill-version sidecar, FK to the original immutable mapping. New publication uses the trusted owned catalog version. Legacy binding comes only from agreeing frozen contexts or exact pinned development item IDs/mapping hashes; unknown versions stay ineligible. No protected item, paper, mapping hash or result is rewritten. |
| `assessment_rule_policy_version` (V52/V56/V57/V62) | UUID id; org, purpose, scope_key/catalog_hash, version, configuration/hash_domain/hash, actual created/published actor/time. Active uniqueness is **org+purpose+scope+version** for scoped rows; retained null-scope policies have a separate legacy numbering namespace. V62 records old/new labels without changing policy IDs, hashes, receipts or attempt FKs. |
| `assessment_rule_policy_draft` (V57/V58) | PK org+purpose+scope_key; one mutable draft with UUID id, revision, nullable configuration, catalog_hash, updated_by/at and optional baseline editor_state. Draft may coexist with active version. Incomplete saved progress cannot activate. |
| `assessment_rule_scoped_activation` (V57) | PK org+purpose+scope_key; same-scope policy FK, pointer revision and changed_by/at. Atomic publication replaces this pointer and consumes draft. Legacy `assessment_rule_policy_activation` remains physically retained but is not new workspace admission authority. |
| `assessment_rule_abandoned_draft` (V60) | Immutable last-saved draft/editor snapshot, actor/time and exact scope. Explicit baseline abandonment does not deactivate current policy or delete attempts. |
| `assessment_rule_policy_version_number_history` (V62) | Immutable mapping from policy ID and previous number to scoped number; migration-only label rewrite is distinct from ordinary published-policy immutability. |
| `rule_assessment_attempt` (V52/V57) | Owned UUID id, purpose/context_key, selection id/revision, policy id/hash, context_snapshot, state IN_PROGRESS/FINALIZED, revision, start/deadline/finish/reason, previous attempt, processing PENDING/PROCESSED and finalization retry fields. Partial unique active attempt per owned purpose/context. Insert guard requires the exact scoped activation. |
| `rule_assessment_group` | PK attempt+group; unique attempt+skill+knowledge; owned learner, historical outcome_codes (empty for new papers), TARGET/MAIN/PREREQUISITE and frozen count/pass/mandatory/veto rules; V64 adds nullable mandatory_count with 0..total and mandatory_required/quota consistency checks. |
| `rule_assessment_item` | PK attempt+position; unique item version per paper; same-group/tenant/mapping FKs, option/hash snapshot and mandatory flag. Immutable published item definition retains prompt/options/protected key. No answer key in Employee projection. |
| `rule_assessment_answer` | PK attempt+position; response/is_correct, answer revision/accepted_at/source_command. Only presented options, expected attempt revision and server-before-deadline writes are accepted. Accepted command history survives answer changes. |
| `rule_assessment_group_result` | PK attempt+group; correct/total, mandatory_satisfied, passed/veto/reasons/finalized_at. Frozen after finalization; no aggregate compensation or theta/SE/mastery. |
| `rule_assessment_command` | Unique org+actor+operation+resource+retry_key, body hash, retained JSON outcome/time. Same key with changed body conflicts; authorized exact replay returns the retained result. |

Configuration owner is **L&D: org+Role+member Level BASELINE**; **Expert: org+Skill+knowledge level SKILL_ASSESSMENT**, shared across equivalent modules. There is no module-owned policy and no global-purpose version sequence. [ScopedAssessmentPolicyService](../../backend/src/main/java/com/adaptlearngraph/services/ScopedAssessmentPolicyService.java) validates trusted role/membership/entitlement, serializes writes by org+purpose advisory lock, then applies scope/revision/catalog-hash checks. Database keys reinforce uniqueness. Current source restricts Expert discovery/read/write/replay to Skills in active assigned Roles; see section 1.7. The older organization-wide observation in section 8 is superseded. No direct Skill assignment is required.

Directory discovers real member-Level/Skill scopes, including unconfigured pairs; it filters/counts before pagination, supports owner/name/level/status, and exposes invalid catalog issues. Actual ordering is draft first, then unconfigured, then other configured rows. Draft-before-unconfigured ordering is confirmed on 2026-11-08; no fresh implementation verification is claimed.

Current hard validation: group total 1–500; requiredCorrectCount 1..total; unique group rules up to 1,000; positive timer/maxAttempts, nonnegative retake wait. Paper ceiling defaults to `assessment.rule.max-paper-items=1000` (constructor accepts 1..10000); catalog/group/query bounds also apply. Bank must provide enough distinct approved mapped items for the exact Skill/knowledge/Skill version before any usable paper is persisted. New Skill groups require mandatoryCount, sample exactly that mandatory quota and fill remaining slots from ordinary items, without duplicates; both sub-pool capacities must suffice. Frozen legacy null-quota groups retain their prior interpretation. Baseline editor disables mandatory conditions and veto; target groups use random fill. Correct=1; wrong/unanswered=0. No universal pass threshold.

### 4.2 Profile, learning provenance and certificate

| Table / owner | Current mapping |
| --- | --- |
| `skill_knowledge_evidence` (V53) | Append-only owned Skill+knowledge+requirement snapshot; only MODULE_ASSESSMENT or CERTIFICATE sources, source ID/version, actual achieved_at. Unique exact accepted source. Compatibility requires exact Skill, knowledge level and Skill version; baseline/bypass cannot write official achievement. |
| `skill_knowledge_review` (V53) | Exact failed prerequisite attempt/group; NEED_REVIEW or RESOLVED, reason/time and resolving evidence FK. Earlier official achievement is not revoked. |
| `learning_module_completion` / `learning_self_study` (V50) | Original text-keyed learning owner, immutable module revision/content/Skill/time provenance and explicit optional-study admission. No second progress system. |
| `learning_completion_requirement` (V53) | Sidecar PK/FK org+learner+module+revision; exact knowledge and requirement JSON (Skill version). Skill-only legacy eligibility does not authorize the rule exam. |
| `certificate_submission` | Owned learner, Skill/knowledge, definition ID/version/snapshot, immutable submitted revision/time/replacement link; status PENDING/APPROVED/REJECTED. One pending submission per request+step and one successor per rejected submission. |
| `certificate_submission_attachment` | One LINK/PDF/IMAGE: HTTPS URL OR private object key/media/size/hash. One evidence form only. No bytes/public file URL in PG. |
| certificate_submission_decision | Exact submission/revision, assigned Expert and actual decision/time. Approval reason optional; rejection reason required. History is immutable and approved evidence is recorded once. |

Actual content eligibility requires every lesson in the pinned nonempty revision: reached-end plus explicit Text completion; Video at least 90% distinct bounded watched coverage plus explicit confirmation. Final lesson transaction records original completion and exact requirement sidecar once. [CurrentRoleKnowledgeCatalog](../../backend/src/main/java/com/adaptlearngraph/repository/CurrentRoleKnowledgeCatalog.java) / [RuleAssessmentContextJpaRepository](../../backend/src/main/java/com/adaptlearngraph/repository/RuleAssessmentContextJpaRepository.java) additionally require a current accepted option, matching selection, module revision/content version, Skill version/level and assessment access. No content-only achievement.

Certificate: one HTTPS link OR one PDF OR one PNG/JPEG, max 10 MiB subject to tighter platform image limit. Existing private asset service validates media/bytes/ownership; submission binds request/step/selection/definition snapshot and expected pathway revision/hash. No server fetching of evidence URLs or issuer/expiry engine. Review uses current assigned Expert authority but the original submitted definition/revision. Rejected evidence is retained and replaced through a linked new submission, never edited into a pass. Private downloads reauthorize own learner or assigned reviewer. Full certificate runtime scenarios remain unverified in this task.

### 4.3 Existing pathway machinery, new requirement projections

| Owner | Current mapping |
| --- | --- |
| `employee_role_selection` | Role snapshot contains actual member Level; target revision and replay/history retained. `CurrentRoleSelectionStore.writeSelection` calls targetBound and active-assessment guards before archive/end/write/audit/outbox. Same pair is a reauthorized no-op. |
| `pathway_requirement_snapshot` (V54) | Owned selection/revision, immutable planning JSON/hash with published Role/catalog, explicit target/required needs, compatible evidence, actual diagnostics and carried bypass provenance. No fabricated old numeric gap snapshot. |
| `initial_pathway_request` (V54) | flow_version REQUIREMENT_V1 (V56) and requirement_snapshot_id; new-flow input differs from retained legacy gap input. Request is accepted before asynchronous generation and immediately binds Role+Level. |
| Existing run/revision/current/approval/receipt | Reuses claim/lease/fencing/retry history, exact revision/hash and assignment approval. New revisions carry change_origin/source event and approval_basis_revision; no invented Expert on automatic revisions. |
| `pathway_requirement_step` | Owned request+revision+step; Skill/knowledge/requirement snapshot, ordinal, provision, kind REQUIRED/PARALLEL_SUPPLEMENT, source_bypass_id, state/reason, fulfilled_evidence_id, options/certificate/assessed-source projections. State is NEEDS_SUPPLEMENTATION, NEEDS_EXPERT_ACTION, IN_PROGRESS, FULFILLED or BYPASSED. |
| `pathway_requirement_option` | Same step/revision module_id+module_revision+content_version and compatible snapshot. Existing learning owner supplies independent per-option progress; no boolean selected-module completion substitute. |
| `pathway_requirement_dependency` | Same-revision prerequisite/dependent IDs and actual failed attempt/group source. No initial speculative edges; parallel supplements cannot be dependency gates. |
| `pathway_requirement_bypass` | Actual Expert/assignment/reason/time/retry and exact owned request/requirement source. A waiver is not evidence. |
| Refresh/outcome jobs, audit/outbox/receipts | Persist source events and dedup consumer effects; retryable failures/pending supplementation are separate from finalized score and visible plan revision. Delivery is recoverable, not exactly-once network notification. |

V64 `initial_pathway_current` stores six timing columns: timing_duration_months, timing_basis, timing_started_at, timing_deadline_at, timing_completed_at, timing_on_time. Consistency checks/triggers freeze first approval and completion, preserve historical untimed approvals and allow REJECTED only with a current revision. `learning_notification` gains deep_link/toast_observed_at and permits module_id NULL only for supported deep links, extended through V80-V82 to assigned-Expert and L&D review routes. These are source definitions, not a new applied-schema capture.

Composite FKs, immutable-history triggers, current-pointer CAS and scoped native queries support ownership/history. These are source safeguards, not a blanket security/concurrency certification.

### Later source schema additions

V64 adds timing, mandatory counts and notification links. V71-V73/V75 support independent context, ownership and shared Skill attempts; V77 supports compatible history. RIASEC is V74. V79 adds certificate_authoring, batch, review acknowledgement and event records. V80-V82 extend notification targets and allow blank approval notes while requiring rejection reasons. Updated figures retain their selected scope and existing connectors. No migration is applied by this text change.

## 5. Ordered business flow and completion

Follow the ordered flow in section 1.7. Required work is fulfilled through actual qualifying learning/assessment or approved certificate evidence. Explicit missing-provision bypass can release this pathway but never awards achievement. Existing started content, original approval timing and history remain preserved. Optional alternatives, NEED_REVIEW and carried parallel work do not block a new target after mandatory work is resolved.

## 6. API and UI contract delta

All URLs below are implemented route families under the local rule composition, not production exposure claims. Services derive actor/org/roles/entitlement; client supplies references, expected identities/revisions/hashes, answers and retry keys only. Existing session/CSRF helpers remain. Rule responses use no-store; keys/protected answers never enter learner projections.

| Surface | Current routes / contract |
| --- | --- |
| Role choice | `/api/v1/employee/target-roles`, `/target-role-selection`, `/next-step`; current controller/RoleBaselineFlow with explicit Level and binding guard. Selection view includes own nullable `placement` and `targetLocked`; new target writes reject `TARGET_LEVEL_NOT_HIGHER` / `ASSIGNED_LEVEL_UNAVAILABLE` as applicable, after existing pathway/assessment locks. |
| Policy configuration | Baseline/scoped policies retain their existing scope routes. Shared Skill settings use GET /api/v1/assessment-policies/SKILL_ASSESSMENT/shared and POST /commands with membership, assignment, revision and retry checks. |
| Rule attempts | `/api/v1/employee/baseline-attempts`, `/context`, `/{id}`, `/{id}/answers`, `/submit`, `/result`, `/history`. Both purposes use the family; start includes purpose, expected selection, optional previousAttemptId and exact step/module context. History accepts paired moduleId/moduleRevision filters, applied before paging within trusted learner/organization and SKILL_ASSESSMENT. Header Idempotency-Key for writes. |
| Employee Overview | `GET /api/v1/employee/learning-overview`; own selected target requirements, compatible official-evidence keys and initial baseline-passed keys. See section1.3 for KPI definitions and read-only/frozen-target boundaries. |
| Requirement pathway | `/api/v1/employee/role-gaps`, `/initial-pathway-requests`, request status/retry, `/pathway`, `/pathways/{id}`; Expert `/api/v1/expert/initial-pathways` detail/validation/module-selection/check/module-selection/confirmation/bypasses/refresh. |
| Certificate | [CertificateController](../../backend/src/main/java/com/adaptlearngraph/apis/CertificateController.java) owns catalog, upload/submission/history, assigned review/decision and private file reads. Catalog GET `/api/v1/expert/certificates` accepts q/level/offset/limit. Expert submission GET `/api/v1/expert/certificate-submissions` accepts status=PENDING or REVIEWED plus offset/limit. No public object access or automatic approval. |
| FE | L&D `/ld-manager/baseline-assessments`; Expert `/expert/skill-assessment-config`, `/expert/assessment-bank`, `/expert/certificates?tab=manage` or `tab=review`, and `/expert/pathway-review`; Employee `/employee/overview`, selected Roles, baseline routes, `/employee/my-mastery`, `/employee/pathway` and module reader. Account Profile links to My Mastery. Certificates is no longer embedded in Ontology. Legacy baseline-config/assessment-bank/guidance aliases redirect; RIASEC is a separate persisted local opt-in flow at `/employee/overview?tab=riasec`; see [current assessment contract](../features/Assessment%20workflows/README.md#riasec-personal-assessment--current-implementation-2026-11-18). |

The pathway uses Skill/knowledge requirement roots branching to alternatives. Assessment status badges appear on module cards, not repeated on roots. Reader-to-assessment navigation supplies exact option context; retake failures remain inline. Existing design tokens/components/typography/spacing and EN/VI are retained. Needs supplementation = Cần bổ sung; Role = Vị trí / Vị trí làm việc mong muốn.

Common explicit failures include 400 invalid request/presented item/option, 401 unauthenticated, 403 forbidden/not approved, owned 404, 409 stale selection/draft/activation/attempt/pathway/idempotency/retake/target lock, 422 policy/catalog/group/bank/capacity readiness, 423 required supplement not ready, and 503 dependency/integrity failure. Controller-specific payloads differ (pathway includes retryable/correlationId); preserve real codes rather than inventing a universal envelope.

Employee finalized Skill Assessment results provide a Back to pathway link. The shared roadmap/timeline presentation orders REQUIRED steps by their actual persisted prerequisite dependencies, placing discovered prerequisites before their dependents while retaining the existing order of unrelated steps and showing a shared prerequisite once. This presentation change applies to existing pathways without rewriting their revisions, IDs, approval or learning state; parallel supplements retain their separate section. Learning eligibility remains server-owned: an unfulfilled/unbypassed prerequisite blocks new content admission, while authentic previously started content remains readable. Completing content alone is not official Skill achievement.

Module assessment actions use Open, Resume or Retake based on shared Skill history. History covers the same Employee, Skill, knowledge level and Skill version across learning contexts, while each attempt retains its source module/pathway. Reads do not create papers. New attempts still need the selected module learning completion, current access, allowance and wait.

## 7. Data transition, retirement and seed design

Forward V50–V63 are present across the supported migration directories. Applied checksums and old SQL are not edited. Research/evidence/backups and unrelated data remain. Normal new-flow attempts, frozen policies and history are retained. Source-defined migrations are not proof they ran on this machine or another deployment.

`compose.dev.yml` mounts `ontology_seed-prerequisite-knowledge.json` for catalog consumers and `dataset/module-knowledge/development-complete-release.json` for module knowledge provisioning. The explicit knowledge-bank/module-knowledge seed compositions and their gates are development-only. The module seed now additionally applies the bundled two-certificate fixture from section1.4. Historic v0.8/v0.10/v0.11/v0.12 resources remain compatibility/research inputs, not the active product authority. The original November7 documentation pass performed no policy activation, question reclassification, seed/import execution or learner action; the later approved two-provision conversion is described separately in sections1.4–1.5. This documentation refresh does not reseed/reset anything. Do not promote fixture counts, default-on local bootstrap behavior, CORE01 Foundation seed variants with the same four answer texts in different order (verified in the pinned 711-item source manifest) or synthetic development publication into production truth.

## 8. Source implementation gap and review boundary

The table below retains the original November7 review boundary. Its code-confirmation-pending notes are historical observations, not a fresh defect list: the later approved source deltas in sections1.2–1.5 and current route/navigation notes take precedence for their exact scope. Full runtime/security/concurrency acceptance remains unverified; updating documentation does not reopen retired work or certify the historical cases.

| Classification | Finding / remaining boundary |
| --- | --- |
| Implemented in source; runtime unverified here | Scoped policy drafts/publication/version numbering, shared frozen papers/scoring/deadlines, exact completion/evidence, target lock, requirement generation/review/recalculation/refresh, certificate submission/assigned review and parallel provenance. No new executable or manual learner checks were run. |
| Assignment boundary | Scoped configuration follows assigned Roles. The common editor is scoped to currently assigned Roles, including reads, commands and retry checks. Role-specific activation prevents configuration from leaking between Roles that share a Skill. |
| Decision cleared: module alternatives | Generate all eligible modules, allow Role-assigned Expert reduction, fulfil step through one qualifying module and assessment, retain voluntary access to other eligible modules. Reconfirm source guards and post-fulfilment assessment access. |
| Missing-provision bypass | Current server checks fresh suitable provision; available modules/certificates cannot be waived. Runtime edge cases remain unverified. |
| Ordering and retries | Drafts precede unconfigured entries. History, active attempt, allowance and wait are shared by Employee/Skill/knowledge/version; another module does not reset them. |
| Unverified | Full certificate/bypass/parallel/backfill and FS04→FS05 progression, all-entry isolation/races/recovery, actual DB metadata/active policy state and production integration. Historical resolved CORE03/SQL42883 notes are not reopened as current defects. |
| Missing separate capabilities | Persisted RIASEC/Job Position AI is implemented separately by V74; actual ROI remains outside this delivery. RIASEC does not feed rule assessment/mastery. Retained numeric/IRT/optimizer research code is not the active engine. Knowledge-tracing/CBF/HitRate academic obligations remain for explicit submission reconciliation. |

Source lookup used the local lexical/import map at the checkpoint (1,444 Java/TypeScript sources, no recorded parse diagnostics), then actual files. It is not native CodeGraph, a call graph, SQL semantic analysis or runtime evidence. This documentation task performs reference/diff/preservation checks only; it creates/runs no executable tests or test-result documents and makes no C3/production acceptance claim.

### Shared Skill attempt scope (source change, 2026-11-17)

Skill attempts now share history, active papers, allowance and cooldown by trusted organization + learner + MAIN Skill + knowledge level + exact frozen Skill version across Pathway and independent learning. New attempts use a canonical scope key; frozen source module/pathway snapshots and old keys remain intact. Historical identity is derived from persisted MAIN groups and a unique matching frozen definition. Unknown identity blocks new attempts pending reconciliation; it is never inferred from current catalog data. Baseline keeps its original context.

V73 replaces the same-context predecessor FK with an owner FK plus purpose/scope validation, retains immutable row guards and serializes shared Skill starts. It creates no table and rewrites no existing attempts/results/evidence. Multiple legacy active papers remain available and prohibit new starts until normal completion/original deadline handling. New paper admission still requires exact current completed learning evidence.

`GET /api/v1/employee/baseline-attempts/skill-scope/history` accepts either Skill/knowledgeLevel/SkillVersion or exact moduleId/moduleRevision, with page/size; trusted actor scopes all reads. Response contains paginated summaries, complete bounded active-paper list, shared count, unresolved count, predecessor, nullable policy limit/cooldown and policyIssue. It exposes no questions or protected keys and does not finalize papers on read. Old unsupported API404 uses the prior frontend entry. Local runtime V69 rollout is verified on the existing workspace lineage; [verification](../testing/integration/FR-06.08-07.05-shared-skill-scope-20261117.md) distinguishes source and runtime.

# Role Catalog and Publication

> **Adaptive consumer update 2026-11-18:** baseline/pathway/Skill Assessment match trusted org + Skill + explicit knowledge level + Skill version; Outcome Codes are legacy compatibility fields, not active selection/evidence filters. Module price is retired; Level duration is frozen separately at first pathway approval. [Current consumer flow](../../technical/Organization%20Rule%20Assessment%20and%20Pathway.md#current-flow-2026-11-18) supersedes older outcome-based adaptive prose below without recertifying unrelated catalog authoring/publication.

**Source alignment — 2026-11-07.** Confirmed behavior is distinguished from checked-in implementation below. [Current source/schema/API contract](../../technical/Organization%20Rule%20Assessment%20and%20Pathway.md) records local profile gates, exact ownership and remaining mismatches. Runtime/database acceptance is not established by this prose update.

**Source:** [Version 2](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md), section 3.2(c), Functional Requirements.

**Aligned:** 2026-10-28. **Source requirements in this domain:** 4.

**Contract basis:** confirmed behavior plus the later L&D Role–Level / Expert Skill–knowledge configuration decisions. Historical evidence retains its original scope; it is not a fresh passing result.

## Current Implementation

**Source-inspected:** HEAD `61d334c`, 2026-11-07; source inspection only. See the [implementation legend](../README.md#current-implementation-overview). Existing role operations are not yet the Version 2 publication workflow.

| Requirement | Status | Current behavior | Remaining boundary |
| --- | --- | --- | --- |
| [FR-04.03](#fr-04-03) | Implemented | Organization role APIs and Neo4j persistence support listing/filtering, creation, details, updates, versions and assigned Expert IDs under `/roles`. Target role Title/Name and Description enforce trimmed `2–128` character bounds across L&D Create/Edit modals (with live counters) and backend APIs. The L&D page mandates active job position selection, enforces department privacy boundaries, displays Role Levels with clarified Est. Duration copy, and eliminates all Job Zone inputs/badges. | Multi-tenant workspace synchronization operates within authorized organization boundaries. |
| [FR-04.04](#fr-04-04) | Implemented | L&D publication lifecycle supports `APPROVED` intermediate state following Expert submission. Attempting to publish an approved role verifies that all assigned micro-skills have at least one learning module and one question bank item; publication is denied with clear feedback if content is missing. | Batch bulk-publishing remains sequential through the publication modal. |
| [FR-05.02](#fr-05-02) | Implemented | The Expert screen loads assigned roles and micro-skills, edits configurations under "Edit Role: {Title}", adds/removes explicit skill requirements and saves requiredKnowledgeLevels for actual member Levels. Experts configure only the micro-skills required by the target role without prerequisite gating, and submit directly to L&D Manager without missing prerequisite validation. Stored targets are projected into graph requirement relationships; role graphs and prerequisites can be viewed. | Numeric target/weight is replaced by explicit knowledge levels (FOUNDATION, INTERMEDIATE, ADVANCED). |
| [FR-05.03](#fr-05-03) | Implemented | Assigned-role authoring persists configuration edits and status changes. Experts submit roles (`SUBMITTED`), which L&D Managers can review and approve (`APPROVED`) before publishing (`ACTIVE`/`PUBLISHED`), or return for revision. | Audit history captures reviewer actions on transitions. |

**Current inputs/rules:** roles carry code/name, domain/family, track/seniority, description, responsibilities, version, status and assigned Expert ID. Duplicate code/version is checked within an organization; track and seniority are validated. Active adaptive consumers use skill identity and explicit requiredKnowledgeLevels on the member-Level relationship; no percentage-to-knowledge inference is allowed. These fields do not establish all Version 2 job position, approval or importance semantics.

**Entry points:** `/ld-manager/target-roles`, `/expert/target-roles` (also `/expert/assigned-roles`). Employee catalog selection is documented under [Role guidance](../Role%20guidance/README.md#current-implementation).

**Code references:** [L&D role page](../../../frontend/src/features/manager/target-roles/TargetRolesPage.tsx), [Expert authoring/publication](../../../frontend/src/features/expert/target-roles/ExpertAssignedRolesPage.tsx), [role API](../../../backend/src/main/java/com/adaptlearngraph/apis/OrganizationTargetRoleController.java), [role service](../../../backend/src/main/java/com/adaptlearngraph/services/TargetRoleService.java), [graph persistence](../../../backend/src/main/java/com/adaptlearngraph/repository/Neo4jTargetRoleRepository.java), [skill-target model](../../../frontend/src/features/manager/data/ldManagerMockData.ts). See also the [shared authorization limitation](../README.md#cross-domain-boundaries).

Historical verification remains scoped to its original behavior: [target-role management](../../testing/REQ-023-target-role-management.md), [Expert assignment](../../testing/REQ-024-expert-assignment.md), [requirements](../../testing/REQ-015-role-requirements.md) and [graph editing](../../testing/REQ-018-target-role-graph-editing.md); these are not evidence that the revised L&D publication lifecycle is complete.

## Requirements

### Explicit Role–Level skill requirements

L&D retains Role management, Expert assignment and publication responsibility. The assigned Expert specifies each Role member Level's required Skill + explicit knowledge level(s), current Skill version and human-readable objectives. FOUNDATION / INTERMEDIATE / ADVANCED describe organization-defined knowledge, not job seniority. ADVANCED alone never implies lower levels. Current source already has member Levels; no new physical RoleLevel node is approved here.

Business inputs are Role/member-Level identity and version, skill references, explicitly selected knowledge levels and Skill version. Organization, actor, assignment and review metadata are server-derived; clients cannot set approvers or learner achievement. Organization-wide skill–knowledge provision mode comes from [Learning catalog](../Learning%20catalog/README.md#provision-modes-and-certificate-definitions), not a conflicting per-Role copy.

1. L&D assigns the Role; Expert reads its current configuration and member Levels.
2. Expert explicitly selects Skill–knowledge requirements. Reject duplicate/foreign/unknown references and stale revisions; keep incomplete configuration visibly unresolved.
3. Expert submits the exact revision to L&D; return/revision/publication preserve responsibility split and history. Review exposes missing module/certificate coverage; absence is not an automatic achievement or fabricated provider.
4. Baseline/planning consume coherent published requirements and retain their identity. Later changes cannot rewrite old attempts, approvals or official evidence.

Outputs show required Skills/knowledge levels, Skill version, revision/status and missing coverage. Numeric target mastery/requiredScore and gap subtraction are replaced in this flow. Legacy threshold/relative-importance fields do not supply another scoring or optimizer rule. Other consumers require an inventory before physical retirement; no global field deletion is authorized here.

Keep current Target Roles list/details/graph, components, tokens, fonts, sizes, spacing and layout. English uses Role; Vietnamese uses Vị trí / Vị trí làm việc mong muốn. Current Role screens already display Required Knowledge and save explicit selections. Existing sample/fallback and legacy catalog authorization remain separate limitations; the rule flow cannot approve them by inference.

Current source implements the local rule flow and versioned mappings described in the technical contract. Full runtime, authorization, certificate/bypass/backfill and production verification remain unproved; source-policy mismatches are retained explicitly.

<a id="fr-04-03"></a>

### FR-04.03: Manage target roles

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-04.03 |
| 2. Requirement Name | Manage target roles |
| 3. Description | The L&D Manager shall create and update target role details within job positions, assign target roles to Experts, and monitor configuration status. |
| 4. Actor | L&D Manager |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-04-04"></a>

### FR-04.04: Manage target role publication

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-04.04 |
| 2. Requirement Name | Manage target role publication |
| 3. Description | The L&D Manager shall review submitted target role configurations, publish or unpublish target roles, and return configurations to Experts for revision. |
| 4. Actor | L&D Manager |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-05-02"></a>

### FR-05.02: Manage role competency requirements

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.02 |
| 2. Requirement Name | Manage role competency requirements |
| 3. Description | The assigned Expert shall manage each Role member Level's required skills and explicitly selected knowledge levels/outcomes, replacing numeric target mastery in this flow. |
| 4. Actor | Expert |
| 5. Preconditions | Trusted assigned Expert; same-organization Role/skills and current editable revision. |
| 6. Main Flow | Select member Level; explicitly choose Skill/knowledge/Skill version; validate; save revision and submit through FR-05.03. |
| 7. Alternative / Exception Flows | No implicit inheritance or duplicate/foreign/stale references; missing coverage remains visible. |
| 8. Postconditions | Versioned explicit requirements are available for L&D review; learner evidence is unchanged. |
| 9. Acceptance Criteria | Knowledge level differs from seniority; numeric target/weight does not calculate gaps or choose module difficulty. |

<a id="fr-05-03"></a>

### FR-05.03: Submit completed target role configurations

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.03 |
| 2. Requirement Name | Submit completed target role configurations |
| 3. Description | The Expert shall submit completed target role competency configurations to the L&D Manager and revise returned configurations. |
| 4. Actor | Expert |
| 5. Preconditions | Assigned Expert and current editable configuration with explicit requirements. |
| 6. Main Flow | Submit exact revision to L&D; inspect return feedback; revise/resubmit preserving history. |
| 7. Alternative / Exception Flows | Stale/invalid references or assignment loss deny submission. Missing provision stays visible; the retained direct Expert publication path remains a conflict with Expert-submit/L&D-publish responsibility. |
| 8. Postconditions | Actual actors/reasons and submitted/returned history retained; submission itself does not publish. |
| 9. Acceptance Criteria | Expert submission and L&D publication stay distinct; existing direct-publish behavior is not reconfirmed. |

## Legacy ID Traceability

These anchors preserve existing references, not additional functional requirements. They identify related source-level records only; former subfunctions, UI choices, policies and implementation claims are not reconfirmed by this mapping. Historical test results retain their original scope. Legacy IDs remain reserved and must not be reassigned.

| Legacy reference | Current source record / disposition |
| --- | --- |
| <a id="req-023"></a>REQ-023 | [FR-04.03](#fr-04-03) |
| <a id="req-023-f01"></a>REQ-023-F01 | [FR-04.03](#fr-04-03) |
| <a id="req-023-f02"></a>REQ-023-F02 | [FR-04.03](#fr-04-03) |
| <a id="req-023-f03"></a>REQ-023-F03 | [FR-04.03](#fr-04-03) |
| <a id="req-024"></a>REQ-024 | [FR-04.03](#fr-04-03) |
| <a id="req-024-f01"></a>REQ-024-F01 | [FR-04.03](#fr-04-03) |
| <a id="req-024-f02"></a>REQ-024-F02 | [FR-04.03](#fr-04-03) |
| <a id="req-011"></a>REQ-011 | [FR-05.02](#fr-05-02) |
| <a id="req-011-f01"></a>REQ-011-F01 | [FR-05.02](#fr-05-02) |
| <a id="req-015"></a>REQ-015 | [FR-05.02](#fr-05-02); [FR-05.03](#fr-05-03) |
| <a id="req-015-f01"></a>REQ-015-F01 | [FR-05.02](#fr-05-02) |
| <a id="req-015-f02"></a>REQ-015-F02 | [FR-05.02](#fr-05-02) |
| <a id="req-015-f03"></a>REQ-015-F03 | [FR-05.02](#fr-05-02) |
| <a id="req-015-f04"></a>REQ-015-F04 | [FR-05.02](#fr-05-02) |
| <a id="req-015-f05"></a>REQ-015-F05 | [FR-05.02](#fr-05-02) |
| <a id="req-015-f06"></a>REQ-015-F06 | [FR-05.03](#fr-05-03) |
| <a id="req-015-f07"></a>REQ-015-F07 | [FR-05.03](#fr-05-03) |
| <a id="req-052"></a>REQ-052 | [FR-04.04](#fr-04-04) |
| <a id="req-052-f01"></a>REQ-052-F01 | [FR-04.04](#fr-04-04) |
| <a id="req-052-f02"></a>REQ-052-F02 | [FR-04.04](#fr-04-04) |
| <a id="req-052-f03"></a>REQ-052-F03 | [FR-04.04](#fr-04-04) |
| <a id="req-052-f04"></a>REQ-052-F04 | [FR-04.04](#fr-04-04) |
| <a id="req-001"></a>REQ-001 | [FR-06.04](../Role%20guidance/README.md#fr-06-04) |
| <a id="req-001-f01"></a>REQ-001-F01 | [FR-06.04](../Role%20guidance/README.md#fr-06-04) |
| <a id="req-001-f02"></a>REQ-001-F02 | [FR-06.04](../Role%20guidance/README.md#fr-06-04) |

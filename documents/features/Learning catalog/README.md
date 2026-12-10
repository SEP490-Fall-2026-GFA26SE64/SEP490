# Learning Catalog and Approval

> **Adaptive consumer update 2026-11-18:** baseline/pathway/Skill Assessment match trusted org + Skill + explicit knowledge level + Skill version; Outcome Codes are legacy compatibility fields, not active selection/evidence filters. Module price is retired; Level duration is frozen separately at first pathway approval. [Current consumer flow](../../technical/Organization%20Rule%20Assessment%20and%20Pathway.md#current-flow-2026-11-18) supersedes older outcome-based adaptive prose below without recertifying unrelated catalog authoring/publication.

**Source alignment — 2026-11-07.** Confirmed behavior is distinguished from checked-in implementation below. [Current source/schema/API contract](../../technical/Organization%20Rule%20Assessment%20and%20Pathway.md) records local profile gates, exact ownership and remaining mismatches. Runtime/database acceptance is not established by this prose update.

**Source:** [Version 2](../../FA26SE267_KNOWLEDGE_GRAPH_BASED_ADAPTIVE_LEARNING__haht43_Version_2.md), section 3.2(c), Functional Requirements.

**Aligned:** 2026-10-28. **Source requirements in this domain:** 5.

**Contract basis:** confirmed behavior plus the later L&D Role–Level / Expert Skill–knowledge configuration decisions. Historical evidence retains its original scope; it is not a fresh passing result.

## Current Implementation

**Source-inspected:** HEAD `61d334c`, 2026-11-07. Older module/content results remain separately dated; no new behavior checks were run. See the [implementation legend](../README.md#current-implementation-overview).

| Requirement | Status | Current behavior | Remaining boundary |
| --- | --- | --- | --- |
| [FR-04.06](#fr-04-06) | API-backed module/content slice | L&D reads submitted immutable Module revisions, inspects numbered lessons/history, returns with feedback or approves publication to Neo4j; pending projection can be retried. | Module assessment construction/review and full production learning acceptance remain separate. |
| [FR-05.01](#fr-05-01) | Implemented | Micro-skill and competency APIs and Neo4j persistence support search, create, update/status, guarded deletion, and Excel workbook import with multi-sheet relationship mapping and knowledge level modes (`MODULE_ONLY`, `CERTIFICATE_ONLY`). Competency and micro-skill Name and Description enforce trimmed `2–128` character bounds across Create/Edit modals (with live counters), Excel import validation, and backend APIs. The Micro-skills tab filters by competency using the shared searchable `<Combobox />` dropdown (without an `Unassigned` option), matching the Competencies tab. The ontology page provides downloadable templates (an Instructions tab first, then one tab per data sheet with orange required / light-orange optional headers, drop-downs and in-sheet validation, matching the organization-structure template), validation preview, and batch execution for both competencies and micro-skills. | Complete assigned-job position proficiency-level management integrates through Role matrix definitions. |
| [FR-05.04](#fr-05-04) | Implemented | Prerequisites are defined directly between micro-skills without requiring knowledge levels. In the Explore Graph and Skill Prerequisites tab, prerequisites are created, edited, reversed, and deleted with cycle prevention. Excel workbook import supports 2-column prerequisite declarations (`Dependent_Skill_Code`, `Prerequisite_Skill_Code`). | Cross-organization prerequisite sharing is strictly prohibited by tenant isolation. |
| [FR-05.05](#fr-05-05) | API-backed module/content slice | The responsible Expert authors skill-mapped Modules and ordered Text/Video lessons through authenticated APIs; PostgreSQL owns versions/history and MinIO owns private assets. ZIP packages with Excel structure, Word readings and MP4 videos use preview and atomic confirmation while preserving ownership. | Vimeo live-provider acceptance and production delivery remain limited as recorded in dedicated evidence. |
| [FR-05.08](#fr-05-08) | API-backed module/content slice | Owner-only submit/withdraw and L&D return/approval operate on exact persisted Module/content revisions; peers can inspect history. | This does not construct or submit a complete module assessment bundle. Question Bank has its own review workflow. |

**Entry points:** `/expert/ontology`, `/expert/modules`, `/expert/assessment-bank`, `/ld-manager/modules`, `/ld-manager/approvals`.

**Code references:** [ontology page](../../../frontend/src/features/manager/ontology/CompetencyOntologyPage.tsx), [micro-skill API](../../../backend/src/main/java/com/adaptlearngraph/apis/MicroSkillController.java), [prerequisite service](../../../backend/src/main/java/com/adaptlearngraph/services/PrerequisiteService.java), [shared module workspace](../../../frontend/src/features/expert/modules/ModuleManagementWorkspace.tsx), [approval entry](../../../frontend/src/features/manager/approvals/ContentApprovalQueuePage.tsx). Module assessment authoring is separately described in [Assessment workflows](../Assessment%20workflows/README.md#current-implementation).

## Requirements

The Module management UI uses the Job Positions visual language: a compact, filterable 7-column directory (`Module`, `Responsible person`, `Skill taught`, `Knowledge level`, `Duration`, `Status`, `Action`) consolidates lifecycle, review and authoring workflow into a single unified **Status** column and filter dropdown, and shows the current responsible Expert, initially the module creator/importer; details group business information and actual lessons/history with technical metadata collapsed. Catalog records without lesson data state that limitation explicitly. Create/Edit keeps the existing ordered Text/Video editor and fixed actions; Import uses Upload → Review → Confirm with server-reported errors and batch reference diagnostics. ZIP contains module.xlsx with Modules/Lessons sheets, lesson/ DOCX readings and video/ MP4 files. The Excel uses one plain Skill code, batch module/lesson references and relative file paths; the system generates module IDs. Each batch creates new drafts, with blank/duplicate/unmatched references blocking confirmation; existing modules are edited separately. Old templates/previews require reupload. Its ZIP-only upload supports drag/drop and keyboard file browsing through the same shared dropzone as Assessment Bank, with uploads blocked while busy. Missing optional metadata uses —. Existing owner/peer and L&D approval boundaries remain unchanged. [Local UI verification](../../testing/system/REQ-013-module-ui-m1-20261111.md) · [Unified Status verification](../../testing/system/FR-05.05-04.06-module-status-20261118.md).

Expert and L&D module details provide a read-only View as learner tab for the selected content snapshot, including legacy Markdown, desktop/mobile sizing and full preview. Catalog views resolve the matching content URI/version rather than the latest draft; unavailable lesson data is stated explicitly. Create/Edit uses a compact, grouped rich-text icon toolbar with active formatting states, named tooltips and additional mobile tools, alongside the shared learner-preview tab. Staff preview does not record learner progress. At the import Review step, each parsed Module offers View as learner using its server-preview Text/Video lessons before confirmation. Closing the viewer returns to the same batch without creating Modules or learner progress. After confirming an import, Expert can navigate only the newly saved draft modules and their lessons in the shared learner preview, including uploaded video, desktop/mobile sizing and full preview. The viewer uses the commit response snapshots and returns to the module directory without submitting or publishing them. Existing revision history and approval actions remain available. Module catalog, working-revision detail and Approvals reuse the same information, learner-preview and version-history tabs. Approval-specific request metadata and recorded comparison remain inside that shared presentation. The L&D Module directory omits the responsible Expert name under Workflow; responsibility remains visible in details.

L&D Content Approvals presents pending publication/archive requests and projection retries in a dedicated queue. Review opens the exact current revision in a centered, wide dialog with fixed decision actions, recorded request identity/time, editor/feedback, lesson content, history and available released snapshots. Existing server search/Skill/module-type filters, revision locks, required return feedback and state-specific authorization remain authoritative; missing request history or snapshots is explicit. [Content Approvals UI verification](../../testing/system/REQ-053-content-approvals-a1-20261111.md).

L&D Learning Content groups Modules and Approvals under one sidebar entry and stable parent header. Modules defaults to the Active/Approved catalog using server filtering before pagination; All statuses is explicit. Matching retained release content is used for published detail, while newer working revisions are labelled separately and never substituted for a missing published snapshot. Approvals retains pending/retry decisions, with compact result counts and distinct loading/empty/filter states. [Unified workspace verification](../../testing/system/REQ-053-learning-content-l1-20261111.md).

### Module outcomes and prerequisite requirements

Each module teaches exactly one skill at one knowledge level (FOUNDATION / INTERMEDIATE / ADVANCED), with explicit outcomes and normal content/version/publication/access metadata. Multiple modules are interchangeable only when Expert validates equivalent minimum outcomes. Same skill identity alone is insufficient. Preserve responsible-Expert ownership, immutable content review, ordered lessons, private assets and independent progress.

Experts define Skill prerequisites with ownership and cycle checks. Direct Skill-to-Skill prerequisites need no level selection. Current readers assess prerequisite Skills at Advanced and include lower main-Skill levels. Actual missing results establish learning dependencies; display order alone does not. Older level-specific fields remain compatibility data.

### Provision modes and certificate definitions

| Organization + skill + knowledge level | Allowed provision | Missing provision |
| --- | --- | --- |
| MODULE_ONLY | All approved, active, accessible modules matching the exact Skill, knowledge level and Skill version form alternatives. One completed module plus successful assessment and required completion conditions satisfies the requirement. | No eligible module gives NEEDS_EXPERT_ACTION. |
| CERTIFICATE_ONLY | One assigned accepted certificate definition. Employee submits evidence; authorized Expert approval establishes exact official achievement. | No definition gives NEEDS_EXPERT_ACTION. |

Modes are mutually exclusive. Provisioned CERTIFICATE_ONLY has exactly one assigned certificate definition, not a list of alternatives or a module fallback. Absence remains unmet until provisioned or explicitly bypassed for the learner. Explicit mode changes preserve evidence, progress and history; treatment of active work/validity remains open for define C2.

### Expert Add certificate

On the dedicated Certificates page, Expert chooses a Skill and certificate-only knowledge level, enters the definition and mandatory HTTPS reference URL, reviews it and submits it to L&D. The definition identifies an exact Skill/knowledge/version; saving it does not approve learner evidence. Invalid ownership, mode conflicts and missing URLs block submission.

Certificate definitions and Employee evidence have separate workflows. Expert and L&D use dedicated Certificates pages. Expert creates/imports definitions, reviews selected content and submits it. L&D reviews the exact revision and approves or rejects it. Approval starts publication; only successful publication makes it available for new pathways. Failed publication needs correction/retry. Creating or publishing a definition awards no learner achievement.

### Certificate import, review and replacement

Import follows Upload, Check & resolve, then Review & submit. Only the current six-column template (Vietnamese or English, with a read-only Skill Name lookup) is accepted; earlier layouts, such as the five-column file, must be moved into a freshly downloaded template. Identical definitions are skipped. Changed content on the same Skill and level requires choosing the existing or imported version. Include/Exclude controls submission. Replacing a pending definition creates a new revision for L&D. Expert confirms review of all selected definitions.

L&D acknowledges the exact submitted revision before approval. Batch review supports up to 100 definitions. Rejection requires a reason; approval may leave it empty. Publication can be pending or need retry. An approved replacement applies to pathways created after publication; existing pathways and submissions keep their original definition. Replacement may create a new definition identity rather than increase a version on one node.

### Authoring, publication and later provision

1. Reauthorize organization/Expert ownership or assignment; read current Skill/knowledge/version and provision revision.
2. Author module/content for MODULE_ONLY or the assigned certificate definition for CERTIFICATE_ONLY; validate scope/mode. Retain module submit/L&D publication safeguards.
3. Keep immutable versions and actual author/reviewer history. Output eligible provision and missing/blocked reasons; clients cannot supply approval or learner achievement.
4. Later provision triggers scoped [recalculation/backfill](../Adaptive%20engine/README.md#recalculation-bypass-and-later-provision), preserving started/completed work. Never automatically approve evidence or convert bypass to ACHIEVED.

[Employee evidence](../Employee%20experience/README.md#certificate-evidence-and-review) supports link OR PDF OR picture with private authorized access. [Expert decisions](../Pathway%20review/README.md#certificate-and-missing-provision-decisions) handle approval/rejection and scoped bypass.

Keep current Module workspace, shared components, tokens, fonts, sizes, spacing, density and responsive EN/VI. Detailed UI/data binding needs user review in define C2. Current mapping uses Skill version and exact knowledge, exclusive provision and immutable definition/submission snapshots. One HTTPS link or PDF/PNG/JPEG up to 10 MiB (subject to tighter platform limits) is supported in source. General expiry/revocation is excluded; arbitrary active mode transitions and full runtime acceptance are not established.

<a id="fr-04-06"></a>

### FR-04.06: Approve learning offerings

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-04.06 |
| 2. Requirement Name | Approve learning offerings |
| 3. Description | The L&D Manager shall review submitted learning modules, learning content, and module assessments; approve them; or return them to Experts for revision. |
| 4. Actor | L&D Manager |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-05-01"></a>

### FR-05.01: Manage micro-skills

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.01 |
| 2. Requirement Name | Manage micro-skills |
| 3. Description | The Expert shall create, view, update, and deactivate micro-skills within assigned job positions, including descriptions and proficiency levels. |
| 4. Actor | Expert |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

<a id="fr-05-04"></a>

### FR-05.04: Manage skill prerequisites

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.04 |
| 2. Requirement Name | Manage skill prerequisites |
| 3. Description | The Expert shall manage skill–knowledge prerequisite requirements, outcomes and dependency semantics for learning and assessment groups. |
| 4. Actor | Expert |
| 5. Preconditions | Trusted authorized Expert; same-organization exact requirement references and current revision. |
| 6. Main Flow | Define dependent and prerequisite Skills; validate acyclic references; save traceable version. |
| 7. Alternative / Exception Flows | Reject self/cyclic/duplicate/stale references; missing mapping/provision remains unresolved, not a numeric default/pass. |
| 8. Postconditions | Dependencies are available to consumers without rewriting official evidence/attempts. |
| 9. Acceptance Criteria | Only actual dependencies gate learning; numeric mastery and screen order do not define prerequisites. |

<a id="fr-05-05"></a>

### FR-05.05: Manage learning modules

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.05 |
| 2. Requirement Name | Manage learning modules |
| 3. Description | The Expert shall author/import modules and content for exactly one skill at one knowledge level and Skill version, and manage exclusive module/certificate provision as defined above. |
| 4. Actor | Expert |
| 5. Preconditions | Trusted responsible Expert; valid Skill/knowledge/version mapping, provision mode and revision. |
| 6. Main Flow | Choose scope; author/import content or Add certificate with mandatory reference URL; follow applicable review/publication. |
| 7. Alternative / Exception Flows | Incomplete drafts do not supply requirements; wrong scope/mode conflict or missing provision remains explicit. |
| 8. Postconditions | Versioned provision preserves prior evidence/progress; authoring awards no achievement. |
| 9. Acceptance Criteria | Equivalent module alternatives OR one assigned certificate definition per skill/knowledge level, never both modes. |

<a id="fr-05-08"></a>

### FR-05.08: Submit content for approval

| Field | Description |
| --- | --- |
| 1. Requirement ID | FR-05.08 |
| 2. Requirement Name | Submit content for approval |
| 3. Description | The Expert shall submit new or revised learning modules, including their learning content and module assessments, to the L&D Manager for approval. |
| 4. Actor | Expert |
| 5. Preconditions |  |
| 6. Main Flow |  |
| 7. Alternative / Exception Flows |  |
| 8. Postconditions |  |
| 9. Acceptance Criteria |  |

## Legacy ID Traceability

These anchors preserve existing references, not additional functional requirements. They identify related source-level records only; former subfunctions, UI choices, policies and implementation claims are not reconfirmed by this mapping. Historical test results retain their original scope. Legacy IDs remain reserved and must not be reassigned.

| Legacy reference | Current source record / disposition |
| --- | --- |
| <a id="req-012"></a>REQ-012 | [FR-05.01](#fr-05-01) |
| <a id="req-012-f01"></a>REQ-012-F01 | [FR-05.01](#fr-05-01) |
| <a id="req-012-f02"></a>REQ-012-F02 | [FR-05.01](#fr-05-01) |
| <a id="req-012-f03"></a>REQ-012-F03 | [FR-05.01](#fr-05-01) |
| <a id="req-012-f05"></a>REQ-012-F05 | [FR-05.01](#fr-05-01) |
| <a id="req-018"></a>REQ-018 | [FR-05.04](#fr-05-04) |
| <a id="req-018-f01"></a>REQ-018-F01 | Related to [FR-05.04](#fr-05-04); graph presentation is not a separate function in section 3.2(c). |
| <a id="req-018-f02"></a>REQ-018-F02 | [FR-05.04](#fr-05-04) |
| <a id="req-013"></a>REQ-013 | [FR-05.05](#fr-05-05) |
| <a id="req-013-f01"></a>REQ-013-F01 | [FR-05.05](#fr-05-05) |
| <a id="req-013-f02"></a>REQ-013-F02 | [FR-05.05](#fr-05-05) |
| <a id="req-013-f03"></a>REQ-013-F03 | [FR-05.05](#fr-05-05) |
| <a id="req-013-f05"></a>REQ-013-F05 | [FR-05.05](#fr-05-05) |
| <a id="req-016"></a>REQ-016 | [FR-05.05](#fr-05-05) |
| <a id="req-016-f01"></a>REQ-016-F01 | [FR-05.05](#fr-05-05) |
| <a id="req-016-f02"></a>REQ-016-F02 | [FR-05.05](#fr-05-05) |
| <a id="req-054"></a>REQ-054 | [FR-05.05](#fr-05-05) |
| <a id="req-054-f01"></a>REQ-054-F01 | [FR-05.05](#fr-05-05) |
| <a id="req-054-f02"></a>REQ-054-F02 | [FR-05.05](#fr-05-05) |
| <a id="req-054-f03"></a>REQ-054-F03 | [FR-05.05](#fr-05-05) |
| <a id="req-054-f04"></a>REQ-054-F04 | [FR-05.05](#fr-05-05) |
| <a id="req-054-f05"></a>REQ-054-F05 | [FR-05.05](#fr-05-05) |
| <a id="req-053"></a>REQ-053 | [FR-04.06](#fr-04-06); [FR-05.08](#fr-05-08) |
| <a id="req-053-f01"></a>REQ-053-F01 | [FR-05.08](#fr-05-08) |
| <a id="req-053-f02"></a>REQ-053-F02 | [FR-04.06](#fr-04-06) |
| <a id="req-053-f03"></a>REQ-053-F03 | [FR-04.06](#fr-04-06) |
| <a id="req-053-f04"></a>REQ-053-F04 | [FR-04.06](#fr-04-06) |

## ZIP import with Word lessons

Expert downloads a self-contained ZIP containing module.xlsx, two sample Word readings, two short sample MP4 files and English/Vietnamese instructions, also available inside the workbook. The Skill choices come from the current organization; no eligible module-learning Skill produces an actionable configuration error. Modules holds title, one plain Skill code, knowledge level, type and positive estimated duration. Lessons holds batch module/lesson references, positive order, title, Reading/Video and the exact case-sensitive relative content path. Supporting guide/catalog sheets are not module data.

Word readings become editable sanitized content with paragraphs, standard headings, emphasis, lists, simple tables and supported embedded images. Uploaded MP4 duration is read from media. Exact Word page layout/fonts/headers/footers are not retained; unsupported drawings, equations, embedded objects, external media/data, merged tables or pending tracked changes require conversion before import. Missing/wrong files, invalid Skill/level/type, duplicate references/order, unsafe paths and size violations block the batch with row-specific errors where applicable. RAR, standalone XLSX, JSON/Markdown templates, earlier `module.xlsx` layouts (without the read-only Skill Name / Module Title columns) and old cached previews require the current ZIP template. Headers must match the current Vietnamese or English template.

Review previews the actual imported readings/videos. Confirmation revalidates and creates new owned drafts atomically; existing modules and review/publication states are not changed. No schema migration or dependency was added for this import change. [Verification and manual checklist](../../testing/unit/REQ-013-zip-word-import-20261118.md).

## Learning Content local delivery — 2026-10-29

The existing Module workspace now supports ordered Text/Video lessons, rich text/table/code/link/private-image editing and preview, MP4 upload, YouTube/Vimeo adapters, and immutable content revisions. Incomplete manual drafts can be saved; submission/import requires complete valid content. L&D reviews the whole Module revision. Creator, responsible Expert, subsequent editor and reviewer history stay in PostgreSQL; another Expert has read-only access.

Historical format, superseded by the ZIP/Word workflow above: Excel imports used Modules/Lessons sheets; ZIP packages added referenced Markdown/video/images. Preview makes no Module writes; confirmation revalidates the complete batch atomically. A foreign-owned duplicate rejects the batch. An owned released duplicate requires explicit confirmation to create a new draft revision; unresolved draft/review conflicts are rejected. Legacy Markdown becomes one stable Text lesson; absent content is shown as Needs content.

Manual test assignment was retired on 2026-10-30. Employee lesson access now requires the current authorized generated pathway entry; historical manual rows do not grant access. Versioned content, resume/coverage/completion and notifications are persisted; private bytes are stored in MinIO. Upload limits are audited global Platform Administrator settings. No automatic asset deletion is installed. [Architecture/store fields](../../ARCHITECTURE.md#learning-content-runtime-extension--v35v38), [actual tests and manual checklist](../../testing/system/REQ-013-learning-content.md). Local YouTube and uploaded MP4 playback passed; Vimeo live acceptance remains blocked by the external provider's connection-security restriction. This does not claim full production or module-assessment completion.


## R4 local refinement — 2026-10-29

Module and content creation now require the responsible Expert's real organization/session, valid skill mappings and the existing content rules; no Job Position selection or grant is required. Content reuse is not filtered by Job Position. New records have no job position membership; old snapshot tags/history remain intact. Excel/ZIP templates omit job positionIds, and the optional old column is ignored. Owner and cross-organization protections remain enforced.

L&D Details & history displays each revision's **Lesson 1, Lesson 2, Lesson 3…** as individual cards with title, Reading/Video, duration and actual content/player. The combined “Preview this content version” expander is removed. Review still approves or returns the complete Module revision, not individual lessons. Shared preview components use the same numbered presentation.

Private media also revalidates the trusted session/workspace on async servlet redispatch, fixing an actual AccessDenied stream failure without public access or fake identities. Catalog intake assignment and acceptance were retired on 2026-11-18; historical intake metadata remains readable.

Verified locally: creation without Job Position, three-lesson desktop/mobile L&D reading/playback/release, Excel new/legacy compatibility, organization/owner isolation, Employee private video 90%/reload, 43 backend unit/API checks, 12 frontend checks and 2 affected store-integration scenarios across focused runs. [Evidence and manual checklist](../../testing/system/REQ-013-learning-content-R4.md). This refinement does not certify the separate Vimeo/live-provider or complete module-assessment boundaries.


## Module responsibility and peer visibility

For the implemented local FR-05.05/FR-05.08 slice, each Module has one responsible Expert. A new Module is owned by its authenticated creator. Only that Expert may edit, submit, delete an eligible draft, request archiving or restore a Module. Other Experts in the same organization may inspect content, creator, edit dates and review history; sharing an Job Position grants no editing permission. Organization isolation and existing deletion/archive safeguards remain in effect.

Module creation and ZIP import initially assign responsibility to the authenticated creator/importer account. L&D Manager can change the responsible Expert to an active Expert in the same organization. Each transfer preserves the recorded creator/importer and all previous transfers, including previous/new owners, the Manager and time. The former owner becomes view-only; the new owner receives state-appropriate editing rights. Content, review and publication states are unchanged; conflicting changes require reload. [Local verification and manual checks](../../testing/unit/REQ-013-responsibility-transfer-20261118.md). Catalog assignment and acceptance are no longer available. L&D continues approving or returning submitted revisions under FR-04.06. The local existing-data handover assigns modules to the selected development Expert with an audit event, preserves previous versions/decisions and does not auto-approve imported content. Creator/editor/reviewer names and dates are shown separately.

### Manual test assignment retired — 2026-10-30

Expert Module Management retains import/authoring and removes the test assignment panel. Manual assignment endpoints return 410; existing content and learning history are preserved. Employee sees its real initial pathway or guidance to review Roles. [Verification/manual checklist](../../testing/system/REQ-013-retire-manual-pathway.md).

## Merge verification boundary — 2026-11-01

The current router uses the shared API-backed workspace for Expert authoring and separate L&D module catalog/approval views. The retired standalone L&D content URL redirects to the module catalog; lessons remain inside module details/history. This supersedes prototype-only observations dated28 October above. [Current integration evidence](../../testing/integration/REQ-013-014-merge-resolution.md) and [deployment/manual checklist](../../testing/system/REQ-013-014-merge-resolution.md) distinguish verified stores, local8088 smoke checks and remaining full-browser acceptance. Existing IDs and unagreed requirements remain unchanged.

### Module workspace navigation — 2026-11-01

Expert Modules has no local Modules/Content Studio navigation or copy-existing-content selector. Create and Import actions sit in the page header with the same compact Plus/Upload button treatment as Target Roles; Import opens the existing Excel/ZIP upload, template, preview and confirmation flow in a shared dialog; no inline import section is displayed. Closing an idle dialog discards only its unconfirmed preview. Dismissal is blocked during upload or import confirmation. The Expert composes Text/Video lessons within the module editor; opening existing modules retains their saved lessons. The editor offers Edit content and View as learner tabs for current unsaved lesson values, with mobile/full preview. Create/revise opens a wide authoring surface with separate Module details/Learning content tabs, a collapsible lesson list and one selected lesson at a time. Reordering retains the selected lesson identity. Tiptap uses shared reading typography and semantic paragraph/heading styles; native required-field validation reveals the owning tab. L&D review offers the same read-only presentation for the exact requested revision; published/history content remains separately selected. These previews reuse Employee document/video rendering and private asset URLs without starting learning or writing progress. The import template link uses the existing download endpoint with a highlighted, accessible icon treatment.

L&D uses **Modules** for catalog lookup, lessons/history and responsible Expert information. The directory shows the current responsible Expert; catalog-only records without an authoring record remain viewable without assignment or acceptance actions. **Approvals** lists only submitted revisions, archive requests and publication/archive actions awaiting retry; filtering and totals are calculated before pagination. Approval/return/retry buttons appear only in this queue. The old intake-permission panel and standalone Learning content navigation are removed; the legacy content URL redirects to Modules. Module/content records, assets, version history and the existing owner/review rules remain intact. [Verification and manual checklist](../../testing/system/REQ-013-ld-approval-queue.md).

Module statistics reuse the Target Roles gradient StatCard treatment, with contextual icons, semantic value colors and concise English/Vietnamese descriptions. Matching modules, available content and available skills retain their existing API-backed counts and filters.

L&D Modules/Approvals navigation uses shared button styling inside a bordered card surface. The current section has a solid primary fill and `aria-current="page"`; the other section has a soft tint. Decorative icons distinguish catalog from review. Existing routes, pagination reset and permissions are unchanged.

L&D navigation text uses medium weight, primary-foreground on the active button and muted-foreground on the inactive button. Pending actions counts submitted reviews, archive requests and pending publication/archive processing; it is not the catalog module total.

Module workspace loading exposes a screen-reader-only status without a visual placeholder or progress bar. Navigation, pagination and dropdown filters request fresh data immediately; only search text is debounced180ms. L&D catalog/approval reads omit the unused content payload and fetch Expert choices in parallel with other reference data. No response cache is introduced; existing abort/error handling is retained.

L&D Modules and Approvals routes render the same ModuleManagementWorkspace component with different mode props. Switching between them preserves the mounted session state rather than remounting through a separate page wrapper. List data is still re-requested for the selected mode; server-side identity and authorization remain unchanged. Leaving/re-entering the workspace still initializes its session normally.

Both L&D module routes share a persistent parent route and the same workspace-entitlement query scope (account/organization scoped). Existing15-second identity and5-second entitlement polling, logout cache clearing, server request authorization and failure screens remain in place. Switching these two sections no longer unmounts the workspace while a new path-keyed access query starts. Other routes retain their existing scope.

Module cards group View module first in the same wrapping action row as Details & history and available Edit/request/review actions. Button handlers and ownership/role eligibility are unchanged.

Module status labels reuse shared Badge variants: Approved/Active/Released use success; submitted/review/publication/archive-pending use warning; Rejected/Returned use destructive; Draft uses secondary; Archived/unknown remain neutral outline. Labels retain text and align at their natural height. Status data, decisions and action buttons are unchanged.

Companion state machine for the current Module/Content main review flow: [ST-11](../../diagrams/mermaid/st-11.mmd) ([SVG](../../diagrams/mermaid/st-11.svg)). This models the current document revision; lessons are reviewed together and published history remains immutable.

### Single-Skill Module authoring — 2026-11-05

FR-05.05 now requires exactly one Skill for each authored/imported Module; a Skill may have multiple Modules. The TEACHES relationship is retained. The editor, import template and active catalog responses omit Teaching focus and difficulty. Existing ownership, same-organization choices, review and publication safeguards remain. Dataset 0.12 narrows each Module to its actual content; eight Skills have no dedicated provider and are reported explicitly. Legacy snapshots remain readable. [Technical contract and dataset audit](../../technical/Skill-Learning-Eligibility.md).

The Module editor presents Skill selection before learning content so the Expert chooses the teaching target before composing lessons.

Current Module matching uses knowledge level and Skill version for the taught Skill; Outcome Codes are no longer selection rules. Content completion is recorded separately from official assessment/certificate achievement. Optional study still requires authorized access.

### Module directory and staff preview layout

Expert Module directory omits the creator subtitle under Workflow, while identities remain available in details/history. Vietnamese status labels use compact wording and consistent centered single-line badges; desktop and tablet retain the compact table with horizontal scrolling inside the directory when required; mobile screens use the card layout. Shared staff learner preview keeps lesson navigation items at a fixed size. Long titles wrap within the bounded item, with the complete name available on hover/focus or through the information button on touch. The selected lesson heading retains its full title and wraps within the reading area. Selection and preview do not write learner progress.

Staff learner preview groups read-only status, device sizing and full-screen controls in a compact toolbar. Lesson navigation shows a fixed card with number, Reading/Video type, actual duration and an internal full-title information action. The selected card has a primary marker. Shared document spacing and selected contents-link styling keep the reading hierarchy consistent with Employee rendering. Imported text remains intact; the viewer does not remove duplicate authored headings or generate replacement lesson content.

# Local demo pathway background completion

Source contract, updated 2026-12-19. Every authenticated active Employee can use this workspace utility in their own organization; there is no email or organization-code allowlist. Existing endpoint configuration remains `local & workspace-baseline & !prod & !local-baseline-demo` and `assessment.baseline.workspace.enabled=true`. Learning/assessment rules remain in force.

`PathwayCompletionController → PathwayCompletionJobs → PathwayCompletionJobStore` starts/observes persisted work. A dedicated one-thread `PathwayCompletionConfiguration` scheduler calls `processNext` every second. Each tick reuses `PathwayCompletionService` and ordinary module progress, assessment start/answers/submission and outcome processing.

| API | Behavior |
| --- | --- |
| `POST /api/v1/employee/pathways/{id}/complete-remaining` | Authorizes the current active Employee/current approved pathway, atomically starts or reuses work, returns 202 with `{phase, detail}`. It no longer executes one browser-driven completion tick. |
| `GET /api/v1/employee/pathways/{id}/complete-remaining` | Owner-scoped status only; never advances work. Returns 200 with `IDLE`, `RUNNING`, `COMPLETED`, or `FAILED`; `detail` is empty or the retained failure code. |

Both responses are `no-store`. React Query keys include organization, account and pathway request. The UI sends one start command and polls status; cancelling GETs, unmounting, browser timer throttling or reloading does not cancel accepted work. A lost POST response is reconciled by reading server status. Completion refreshes pathway and role overview data.

Auto fill for Baseline, Skill Assessment and RIASEC and the completion control use the authenticated Employee session for visibility, without a separate capability request. Retake therefore does not need to reload a demo permission before showing Auto fill. Commands still use server authorization, and action failures remain visible through the existing error handling. The compatibility `auto-fill-access` endpoint uses the same active Employee eligibility. Answer presets remain unchanged for existing Brightpath and Lotus demo papers; the Lotus Employee can use the ordinary preset on other owned papers.

## Existing persistence, no schema changes

The event/handler is `DEMO_PATHWAY_COMPLETION` in the existing `platform.outbox_event` and `platform.processing_job` tables.

| Field | Ownership/lifecycle |
| --- | --- |
| Event `aggregate_id`, `source_revision` | Server pathway request UUID and monotonically increasing run number; starts serialize with a transaction-scoped advisory lock. |
| Event JSON payload | Required server-derived `organizationId`/`accountId` UUID strings and `mfaVerified`/`mfaRequired` booleans from the authenticated start. No password, session cookie or token is persisted. |
| Job status, attempts, retry/lease timestamps | Server-managed. Claim uses `FOR UPDATE SKIP LOCKED` and a five-minute lease. A tick locks the leased row throughout its business transaction. Expired jobs can be reclaimed; stale leases cannot perform writes or overwrite the new owner. |
| Job `learner_id`, `submission_sequence`, `predecessor_job_id` | Intentionally null for this generic handler; its trusted owner is the event payload, not the legacy sequenced baseline-job projection. |
| Failure code/event delivery | Failure is nullable; successful ticks clear consecutive-failure state. Terminal success/failure marks the event delivered. |

`PathwayCompletionIdentity` delegates normal HTTP identity to the original servlet adapter. Only the worker's scoped thread-local context reconstructs an Employee from a persisted server-created job; each use reloads live account, organization, membership, Employee role and workspace entitlement. It always clears that context on success/failure. Session closure does not cancel a previously authorized job; account/membership/entitlement revocation still blocks work.

Progress ticks return to `PENDING`; transient failures use `RETRY` up to five consecutive failed ticks, reset after successful progress. Context/revision races are re-resolved from saved state. Full JSON-value comparison avoids treating object-key formatting as an assessment-context change; actual changed values still fail. Certificate approval, manual-video completion, unavailable policy/provision and authorization failures remain explicit business blockers. No achievement, score, review identity or completion timestamp is fabricated.

[Local unit/build evidence](../testing/unit/REQ-008-F01-demo-background-20261204.md), [PostgreSQL integration](../testing/integration/REQ-008-F01-demo-background-20261204.md), [browser/manual checks and deferred deploy validation](../testing/system/REQ-008-F01-demo-background-20261204.md).

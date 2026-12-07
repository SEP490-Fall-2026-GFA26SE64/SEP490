# TC-WF03-NFR01 — Concurrent module progress and assessment submissions (NFR-P03)

Measured: 2026-12-06T17:57:37.905Z · Automated test: `frontend/system-tests/EVIDENCE-WF03-nfr-concurrent-learning.spec.ts` · **Result: Failed**

## Workload

- **Progress (P):** 20 rounds × 3 lessons of 3 different released modules = 60 `PUT …/progress` per phase, at most 12 in flight.
- **Answers (A):** baseline attempt `c8a9fc99-b301-4ce2-8d8d-d520218e77d8`, 30 open questions. Per question 3 duplicate retries share one `Idempotency-Key` and 2 competing answers use other keys; all 5 are sent at the same time with the same `expectedRevision`.
- **Phases:** P1 progress only · P2 answers only (8 questions) · P3 progress and answers at the same time (22 questions) · Submit: 3 concurrent `POST …/submit` with one shared key.
- One learner (chi.truong@lotus-digital.example.com); every request targets the same learner rows — the strictest case for duplicate records.

## Timings (client-side round trip, ms)

No fixed latency threshold is committed for NFR-P03; timings are the observed result. `409` is the expected rejection of a stale or competing write.

| Operation | Requests | 2xx | 409 | Other 4xx | 5xx / network | Min | Median | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 progress only · PUT lesson progress | 60 | 60 | 0 | 0 | 0 | 2286.4 | 3883.4 | 6012.3 | 6565.8 |
| P2 answers only · POST answer | 40 | 16 | 24 | 0 | 0 | 240.9 | 406.1 | 2154.1 | 2159.8 |
| P3 mixed · PUT lesson progress | 60 | 60 | 0 | 0 | 0 | 765.3 | 4540.7 | 9700.2 | 10377.3 |
| P3 mixed · POST answer | 110 | 40 | 69 | 0 | 1 | 113 | 970.6 | 11305.3 | 14404.2 |
| Submit · POST submit | 3 | 3 | 0 | 0 | 0 | 11607.5 | 11632.8 | 11721.2 | 11721.2 |

## Answer rounds

| Phase | Rounds | Exactly one accepted | No answer accepted | 5xx responses |
|---|---:|---:|---:|---:|
| P2 answers only | 8 | 8 | 0 | 0 |
| P3 mixed | 22 | 22 | 0 | 1 |

## Accepted-write reconciliation (PostgreSQL / API)

| Check | Observed | Expected |
|---|---:|---:|
| `learning_lesson_progress` rows for the 3 lessons | 3 | 3 |
| Duplicate progress keys (org, learner, module, revision, lesson) | 0 | 0 |
| Rounds with more than one accepted state | 0 | 0 |
| Answered questions after the run | 30 | 30 |
| `rule_assessment_answer` rows of the attempt | 30 | 30 |
| Duplicate answer positions | 0 | 0 |
| Attempt revision after answers | 31 | 31 |
| Attempt state after 3 concurrent submits (200, 200, 200) | FINALIZED | FINALIZED |
| Finalized `rule_assessment_attempt` rows / group results | 1 / 10 | 1 / 10 |

## Environment

- OS: Darwin 25.5.0 arm64
- CPU: Apple M1 × 8
- RAM: 8 GB
- Node.js: v22.16.0
- Docker: Docker version 29.2.0, build 0b9d198
- Stack: docker compose -p alg-report5-an (compose.dev.yml; API with PATHWAY_INITIAL_WORKER_ENABLED=false, WORKSPACE_DEVSEED_ENABLED=false) at http://127.0.0.1:8094

# TC-WF03-NFR01 — Concurrent module progress and assessment submissions (NFR-P03)

Measured: 2026-12-04T19:58:05.725Z · Automated test: `frontend/system-tests/EVIDENCE-WF03-nfr-concurrent-learning.spec.ts` · **Result: Failed**

## Workload

- **Progress (P):** 20 rounds × 3 lessons of 3 different released modules = 60 `PUT …/progress` per phase, at most 12 in flight.
- **Answers (A):** baseline attempt `1a97ee48-0aa6-448e-bda9-8e94f55a478f`, 27 open questions. Per question 3 duplicate retries share one `Idempotency-Key` and 2 competing answers use other keys; all 5 are sent at the same time with the same `expectedRevision`.
- **Phases:** P1 progress only · P2 answers only (8 questions) · P3 progress and answers at the same time (19 questions) · Submit: 3 concurrent `POST …/submit` with one shared key.
- One learner (an.pham@lotus-digital.example.com); every request targets the same learner rows — the strictest case for duplicate records.

## Timings (client-side round trip, ms)

No fixed latency threshold is committed for NFR-P03; timings are the observed result. `409` is the expected rejection of a stale or competing write.

| Operation | Requests | 2xx | 409 | Other 4xx | 5xx / network | Min | Median | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 progress only · PUT lesson progress | 60 | 60 | 0 | 0 | 0 | 264.8 | 593.4 | 971 | 1057.8 |
| P2 answers only · POST answer | 40 | 18 | 22 | 0 | 0 | 57.9 | 96.4 | 147 | 173.7 |
| P3 mixed · PUT lesson progress | 60 | 41 | 0 | 0 | 19 | 128.7 | 1286.4 | 2542.1 | 2656.2 |
| P3 mixed · POST answer | 95 | 38 | 52 | 0 | 5 | 41 | 69 | 1787.9 | 3010.2 |
| Submit · POST submit | 3 | 3 | 0 | 0 | 0 | 135.3 | 146.1 | 154.1 | 154.1 |

## Answer rounds

| Phase | Rounds | Exactly one accepted | No answer accepted | 5xx responses |
|---|---:|---:|---:|---:|
| P2 answers only | 8 | 8 | 0 | 0 |
| P3 mixed | 19 | 18 | 1 | 5 |

Rounds without an accepted answer (status of the 5 concurrent requests; the question was then answered by one sequential request):

- P3 mixed, position 12: 503 DEPENDENCY_UNAVAILABLE, 503 DEPENDENCY_UNAVAILABLE, 500, 500, 500

## Accepted-write reconciliation (PostgreSQL / API)

| Check | Observed | Expected |
|---|---:|---:|
| `learning_lesson_progress` rows for the 3 lessons | 3 | 3 |
| Duplicate progress keys (org, learner, module, revision, lesson) | 0 | 0 |
| Rounds with more than one accepted state | 0 | 0 |
| Answered questions after the run | 30 | 30 |
| Attempt revision after answers | 31 | 31 |
| Attempt state / `baseline_attempt_result` rows after 3 concurrent submits (200, 200, 200) | FINALIZED / 0 | FINALIZED / 1 |

## Environment

- OS: Darwin 25.5.0 arm64
- CPU: Apple M1 × 8
- RAM: 8 GB
- Node.js: v22.16.0
- Docker: Docker version 29.2.0, build 0b9d198
- Stack: docker compose -p alg-report5-an (compose.dev.yml; API with PATHWAY_INITIAL_WORKER_ENABLED=false, WORKSPACE_DEVSEED_ENABLED=false) at http://127.0.0.1:8094

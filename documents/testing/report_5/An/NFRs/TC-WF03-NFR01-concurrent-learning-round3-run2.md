# TC-WF03-NFR01 — Concurrent module progress and assessment submissions (NFR-P03)

Measured: 2026-12-06T18:39:28.849Z · Automated test: `frontend/system-tests/EVIDENCE-WF03-nfr-concurrent-learning.spec.ts` · **Result: Passed**

## Workload

- **Progress (P):** 20 rounds × 3 lessons of 3 different released modules = 60 `PUT …/progress` per phase, at most 12 in flight.
- **Answers (A):** baseline attempt `d692d7f3-092a-415e-82f1-5ab4be7cc6a0`, 30 open questions. Per question 3 duplicate retries share one `Idempotency-Key` and 2 competing answers use other keys; all 5 are sent at the same time with the same `expectedRevision`.
- **Phases:** P1 progress only · P2 answers only (8 questions) · P3 progress and answers at the same time (22 questions) · Submit: 3 concurrent `POST …/submit` with one shared key.
- One learner (an.pham@lotus-digital.example.com); every request targets the same learner rows — the strictest case for duplicate records.

## Timings (client-side round trip, ms)

No fixed latency threshold is committed for NFR-P03; timings are the observed result. `409` is the expected rejection of a stale or competing write.

| Operation | Requests | 2xx | 409 | Other 4xx | 5xx / network | Min | Median | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 progress only · PUT lesson progress | 60 | 60 | 0 | 0 | 0 | 549.5 | 1522.8 | 2866.9 | 3004.6 |
| P2 answers only · POST answer | 40 | 18 | 22 | 0 | 0 | 97.7 | 227.5 | 886.7 | 922.4 |
| P3 mixed · PUT lesson progress | 60 | 60 | 0 | 0 | 0 | 265.2 | 971.2 | 1952.5 | 2005.1 |
| P3 mixed · POST answer | 110 | 44 | 66 | 0 | 0 | 102.1 | 219.7 | 2215.7 | 2464.6 |
| Submit · POST submit | 3 | 3 | 0 | 0 | 0 | 415.6 | 421.7 | 440.1 | 440.1 |

## Answer rounds

| Phase | Rounds | Exactly one accepted | No answer accepted | 5xx responses |
|---|---:|---:|---:|---:|
| P2 answers only | 8 | 8 | 0 | 0 |
| P3 mixed | 22 | 22 | 0 | 0 |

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

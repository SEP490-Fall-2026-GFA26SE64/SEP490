# TC-WF01-NFR01 — Response time of ordinary WF-01 requests (NFR-P01)

Measured: 2026-12-04T15:15:15.676Z · Automated test: `frontend/system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts`

Method: 5 warm-up requests, then 30 sequential requests per endpoint from one user. Times are client-side round trips in milliseconds.
No fixed latency threshold is committed; the result is reported. Payment, email and AI calls are excluded.

| Endpoint | Samples | Errors | Min | Median | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| `GET /api/v1/registration/subscription/plans` | 30 | 0 | 422.2 | 542.9 | 764.6 | 816.5 |
| `GET /api/v1/registration/current` | 30 | 0 | 449.7 | 602.4 | 870 | 878.6 |
| `POST /api/v1/registration/org-structure/validate` | 30 | 0 | 424.8 | 588.4 | 1098.5 | 1146.3 |

## Environment

- OS: Windows_NT 10.0.26300 x64
- CPU: 13th Gen Intel(R) Core(TM) i7-1355U × 12
- RAM: 31.7 GB
- Node.js: v22.15.0
- Docker: Docker version 28.1.1, build 4eba377
- Stack: docker compose -p alg-report5-wf01 (compose.dev.yml + compose.subscription-test.yml) at http://127.0.0.1:8092

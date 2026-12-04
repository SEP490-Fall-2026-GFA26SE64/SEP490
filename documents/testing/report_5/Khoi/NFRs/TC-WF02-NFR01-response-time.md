# TC-WF02-NFR01 — Graph query execution latency of WF-02 endpoints (NFR-P02)

Measured: 2026-12-04T18:28:50.741Z · Automated test: `frontend/system-tests/EVIDENCE-WF02-nfr-response-time.spec.ts`

Method: 5 warm-up requests, then 30 sequential requests per Neo4j-backed endpoint. Times are round trips in milliseconds.
No fixed latency threshold is committed; the observed result is reported.

| Endpoint | Samples | Errors | Min | Median | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| `GET /api/v1/organizations/{orgId}/competencies` | 30 | 0 | 226.7 | 302.1 | 697.9 | 899.3 |
| `GET /api/v1/organizations/{orgId}/micro-skills` | 30 | 0 | 219.6 | 294.1 | 876.9 | 917.1 |
| `GET /api/v1/organizations/{orgId}/target-roles` | 30 | 0 | 211.3 | 337.8 | 725.5 | 874 |
| `GET /api/v1/organizations/{orgId}/target-roles/{roleId}/graph` | 30 | 0 | 201.4 | 290.9 | 541.9 | 896.6 |

## Environment

- OS: Windows_NT 10.0.22621 x64
- CPU: AMD Ryzen 7 6800H with Radeon Graphics          x 16
- RAM: 27.7 GB
- Node.js: v25.2.1
- Docker: Docker version 29.9.2, build a82e528
- Stack: docker compose -p alg-report5-wf02 (compose.dev.yml) at http://127.0.0.1:8093

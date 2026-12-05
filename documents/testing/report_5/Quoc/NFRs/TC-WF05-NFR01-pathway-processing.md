# TC-WF05-NFR01 — Pathway processing time (NFR-P04)

**Current result:** Passed on 2026-12-05. Five measured runs completed for each action with zero errors, plus one practice run.

**Method:** Make one practice run and five timed runs for each action. For pathway creation, start the timer when the request is accepted and stop when the pathway is saved. For certificate review, start when approval is accepted and stop when the requirement becomes complete. Record the elapsed time and any errors for each run. Report the median and p95, the time at or below which roughly 95% of measurements fall. The commitment asks for a measurement report.

| Action | Samples | Errors | Median | p95 |
| :--- | ---: | ---: | ---: | ---: |
| Create a pathway | 5 | 0 | 1,247.7 ms | 2,674.8 ms |
| Update a pathway after certificate approval | 5 | 0 | 62.4 ms | 113.9 ms |
| Send the certificate approval and observe the saved update | 5 | 0 | 333.4 ms | 535.2 ms |

The test checks saved changes at 250 ms intervals after the first read. The last row also includes the time to send the approval and receive its response. The run used the isolated local Docker project and the built web app at `127.0.0.1:28088`.

- [Automated test](../../../../../frontend/system-tests/EVIDENCE-WF05-nfr-pathway-processing.spec.ts)
- [Raw timing samples](../../evidence/TC-WF05/runs/2026-12-05-revision-2/NFR-P04-measurements.json)
- [Playwright report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-aligned.json)
- [Repeat measurements from the full Chromium run](../../evidence/TC-WF05/runs/2026-12-05-revision-2/NFR-P04-revision-2-z-final-complete.json)
- [Run notes](../../evidence/TC-WF05/runs/2026-12-05-revision-2/README.md)

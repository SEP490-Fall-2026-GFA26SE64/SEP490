# Certificate evidence inline preview — verification evidence

Scope: [Pathway review › Certificate and missing-provision decisions](../../features/Pathway%20review/README.md) (Expert review dialog) and [Employee experience › Certificate evidence and review](../../features/Employee%20experience/README.md#certificate-evidence-and-review) (own submission history). Frontend-only change; the backend file endpoint (`GET /api/v1/{expert|employee}/certificate-submissions/{id}/file`, attachment + nosniff) is unchanged.

- **Date:** 2026-12-09, macOS, Chrome (system install), Vite dev server on `http://127.0.0.1:5191`.
- **Delivery boundary:** local UI slice. API responses are mocked with Playwright routes (WF02 harness + certificate routes); no backend/Compose stack was running, so the real authorized file stream is **Not Run** end-to-end.

## Unit / component

| Check | Command | Result |
| --- | --- | --- |
| `CertificateEvidencePreview` — PDF inline from expert endpoint, object URL revoked on unmount; PNG from employee endpoint; non-PDF/image content type rejected with retry and no preview; link card without fetch | `cd frontend; npx vitest run src/shared/components/CertificateEvidencePreview.test.tsx` | 4/4 Passed |
| Typecheck | `npx tsc -p tsconfig.app.json --noEmit` | Passed |
| Lint (changed files) | `npx oxlint --deny-warnings <changed files>` | Passed |
| Full frontend suite | `npx vitest run` | 627 passed / 58 failed — the 58 failures are in 14 unrelated files (e.g. `WorkspaceLayout`, `orgStructureFile`, question-bank) and fail identically with this change stashed; none import the changed modules |

## System (Playwright, mocked API)

- **Spec:** `frontend/system-tests/CERT-evidence-preview.spec.ts`, config `frontend/playwright.cert-evidence-preview.config.ts`
- **Command:** `cd frontend; npx playwright test --config=playwright.cert-evidence-preview.config.ts` (set `CERT_PREVIEW_SERVER` to a custom dev-server command if `vite-plugin-node-polyfills` is not installed locally)
- **Result:** 5 passed (14.6 s)

| Scenario | Expected | Status |
| --- | --- | --- |
| Expert opens PDF submission (1440×900) | iframe with blob URL, "Open in new tab" + "Download" links; evidence column left of decision panel; no console errors | Passed |
| Expert opens PNG submission | `<img>` from blob URL decodes (naturalWidth > 0) | Passed |
| Expert opens link submission | Host + "External link" badge; "Open link" points to submitted HTTPS URL; nothing embedded | Passed |
| File endpoint returns 503 | Retryable alert inside preview, no iframe | Passed |
| Mobile 390×844 | Evidence stacked above decision panel; no horizontal page scroll | Passed |

Artifacts (local, gitignored): `frontend/test-results/cert-evidence-preview/expert-{pdf-desktop,image-desktop,link-desktop,error-desktop,pdf-mobile}.png`.

**Limitation:** headless Chrome has no PDF viewer, so the PDF screenshot shows an empty dark frame; the test asserts the iframe source only. PDF rendering must be confirmed manually in a headed browser (checklist step 3).

## Manual checklist

1. Prerequisites: running stack, an Employee with a CERTIFICATE_ONLY step, and the assigned Expert account.
2. Employee: open the certificate step, submit one PDF, then (after rejection) one PNG; in history click **View evidence** — the file renders inline; **Hide evidence** collapses it.
3. Expert: open `/workspace/<slug>/expert/certificates?tab=review`, click the review (eye) action on the PDF submission — the PDF is readable inline on the left, decision panel on the right; **Open in new tab** opens it; **Download** saves the original file.
4. Expert: open the PNG submission — image fits the frame; clicking it opens full size.
5. Expert: open a link submission — card shows the domain and **Open link** only.
6. Narrow the window below 1024 px — evidence stacks above the decision panel; Approve/Reject still work.

## Real Compose stack attempt (2026-12-09)

- **Stack:** existing `alg-report5-an` containers restarted unchanged (`compose.dev.yml`; web `http://127.0.0.1:8094` mounts current `./frontend`, API `127.0.0.1:18086`, image `adapt-learn-graph-backend:dev`).
- **Spec:** `frontend/system-tests/CERT-evidence-preview-real.spec.ts` — Employee uploads PDF/PNG through the real API, assigned Mekong Cloud Expert opens the review dialog, file bytes and inline preview are asserted.
- **Command:** `cd frontend; SYSTEM_TEST_BASE_URL=http://127.0.0.1:8094 CERT_PREVIEW_MATCH=CERT-evidence-preview-real.spec.ts npx playwright test --config=playwright.cert-evidence-preview.config.ts`
- **Result: Blocked.** The database has no certificate submissions, and none could be created:
  - `POST /employee/pathways/851436f8-…/certificate-uploads` (linh.bui, CERTIFICATE_ONLY step `IN_PROGRESS`) → **403 `PATHWAY_APPROVAL_INVALID`**: the seeded pathway approval no longer matches the current Role review assignment/version (`CatalogRoleReviewAssignments.requireApprovalValid`). The Employee API also reports `learningLocked=true` and `certificate=null` for these steps.
  - Employee pathway page stays on "Loading…"; API log shows `IllegalStateException: Published imported Role catalog is incomplete or inconsistent` for `/employee/target-roles`.
  - Both are pre-existing seed/catalog state issues unrelated to this frontend change. No data was written (the upload was rejected before storage).
- **Next action:** re-approve a learner pathway with its assigned Expert (or reseed a consistent demo org), then rerun the command above.

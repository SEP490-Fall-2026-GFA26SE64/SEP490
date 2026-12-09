# WF05 remaining cases - 2026-12-09

[Latest result per case](case-results.csv): 8 passed, 3 blocked. Playwright itself recorded 8 passes, 2 failures and 1 skip on the latest attempts. The two failures did not verify a product defect: ST10 stopped at a fixture assertion and ST11 did not have a working local model. The workbook was not changed.

## Reproduce locally

- Use only the isolated `sep490-report5-wf05-r2` at `http://127.0.0.1:28088`. Use its Employee, manager and expert fixtures; keep other projects and volumes untouched.
- The development bank and the additive `app-dev-mandatory-questions-v1.json` seed must be published. These four extra mappings do **not** make every Skill paper eligible for ST10.
- From `frontend`, run `$env:WF05_FIXTURE_FILE = node .\system-tests\prepareWf05Nfr.mjs --system`. The file is private; never publish it. Omitting `--system` prepares the six independent NFR learners instead. ST03 also requires an already-earned certificate and a current selection different from the proposed Junior target.
- Set `SYSTEM_TEST_BASE_URL` to the URL above, `WF05_VERIFY_ONLY=1`, and a unique `WF05_RUN_ID`. Run `playwright test --config playwright.report5-wf05.config.ts --workers=1 --retries=0 --grep '<case ID or regex>'` with the installed frontend Playwright CLI. Use a distinct working/output directory per batch. For a repeat of a consumed learner scenario, prepare a fresh fixture. Activate the shared Skill settings via ST09 before dependent scenarios. For ST12, bind `aiFailure` to the isolated learner whose current AI result was actually observed as `FAILED`; use a separate `riasec-peer` account.
- Delete the private fixtures and stop only the isolated services after use. Do not reset the database or copy results between learners.

## Attempts and follow-up

ST09 initially could not find the create-configuration control. ST07/ST08/ST10 initially tried to start an assessment before completing learning. After correcting the helpers, E2E01 and ST09 passed. ST07 then exceeded the 240-second whole-test limit and ST08 encountered an aborted expert navigation. Both passed on fresh learners with the updated workflow. The ST07 assertion timeouts were not increased. ST12 initially skipped without a failed AI result and passed when bound to the subsequently observed ST11 failure.

| Blocked case | Prerequisite for the next run |
| --- | --- |
| ST06 | A real request in `FAILED_RETRYABLE`, or `BLOCKED` with `RETRY_EXHAUSTED`, belonging to the retry learner. No fault was injected. |
| ST10 | A learnable MAIN requirement whose published bank and active policy actually produce a mandatory question, plus a separate certificate step. Then rerun the wrong-answer, rejection and replacement assertions together. |
| ST11 | An approved working model and worker belonging to this stack. Rerun with a fresh learner and verify scores and eligible recommendations, not just job acceptance. |

# Quoc — NFRs

- **Member:** Trần An Quốc
- **Scope:** WF-05 (`FR-WF05-01`..`FR-WF05-06`)
- **Target:** 1 test case

Test documentation, reports and evidence for `NFRs`.

- Test cases: [WF-05_NFR_Test_Cases.md](./WF-05_NFR_Test_Cases.md)
- Measurements: [TC-WF05-NFR01-pathway-processing.md](./TC-WF05-NFR01-pathway-processing.md)
- [2026-12-09 isolated retest: warm-up, five samples and summaries](../../evidence/TC-WF05/runs/2026-12-09-nfr-retest/NFR-P04-measurements.json)

To retest from `frontend` on the dedicated `sep490-report5-wf05-r2` stack
(`127.0.0.1:28088`), first verify that the development knowledge/module seeds,
Application Developer / Middle Baseline policy, Expert and initial pathway worker are ready.
The helper creates six new Employee memberships and maps the development manifest to published
question options. It does not create learner history, assessment results or certificate approvals.

```powershell
$env:WF05_FIXTURE_FILE = node .\system-tests\prepareWf05Nfr.mjs
if ($LASTEXITCODE -ne 0) { throw 'WF05 fixture preparation failed' }
$env:WF05_RUN_ID = 'nfr-' + [guid]::NewGuid().ToString()
$env:WF05_VERIFY_ONLY = '1'
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
try {
    node .\node_modules\playwright\cli.js test -c playwright.report5-wf05.config.ts EVIDENCE-WF05-nfr-pathway-processing.spec.ts
    if ($LASTEXITCODE -ne 0) { throw 'WF05 NFR failed; inspect the run-specific results' }
} finally {
    Remove-Item -LiteralPath $env:WF05_FIXTURE_FILE
    Remove-Item Env:\WF05_FIXTURE_FILE
}
```

Keep the generated fixture and raw runner output private. The measurement attachment
includes the warm-up for inspection but excludes it from both median and p95.

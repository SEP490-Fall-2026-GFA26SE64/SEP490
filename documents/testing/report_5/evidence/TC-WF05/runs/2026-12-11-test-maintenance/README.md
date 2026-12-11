# WF05 test maintenance — 2026-12-11

Obsolete WF05 tests and media were removed after ownership review and explicit user approval. Current tests were aligned with the existing assessment exceptions, controller advice, Role ownership query and requirement-based catalog fingerprint. No application source or architecture rule changed during this cleanup.

| Verification | Passed | Failed / skipped |
| --- | ---: | ---: |
| Current WF05 backend selection, including architecture | 266 | 0 / 0 |
| WF01 CI selection, unchanged | 147 | 0 / 0 |
| WF02 CI selection, unchanged | 191 | 0 / 0 |
| WF03/WF04 CI selection, unchanged | 32 | 0 / 0 |
| Frontend unit/component | 47 | 0 / 0 |
| Browser UI with isolated HTTP fixtures | 12 | 0 / 0 |
| System tests using real APIs and databases | 12 | 0 / 0 |
| Actual API end-to-end workflow | 1 | 0 / 0 |

[Machine-readable results](results.json) · [WF05 JUnit reports](wf05-surefire-reports.zip) · [Current UI/system/real-AI evidence](../2026-12-11-ui-alignment/README.md).

Backend verification used bounded selections. The 266 WF05 checks combine the current functional selection, all nine unchanged architecture checks and the newly aligned regressions. Earlier verification failures from shared build output and a nonstandard external build directory remain in the outer workspace logs. The corrected build layout uses `target/test-classes`, as required by ArchUnit's existing test-class exclusion. No architecture assertion was weakened. The other CI selections and the approved shared-reference changes were verified against the final test source.

Unrestricted compilation of all 212 remaining backend test/fixture sources passed. The `wf05-ci` profile now includes 52 sources/fixtures and executes 45 test classes. Its canonical command is:

```sh
cd backend
./mvnw -B -ntp -Pwf05-ci test
```

The existing 18 unit, 12 API and 7 state-transition Report5 IDs, plus the 24-unit/101-scenario service register, remain preserved. RIASEC's optional profile no longer lists an already absent test file. Existing cases were not removed merely because an assertion failed: active tests were corrected to the current contract and rerun.

Cleanup removed 44 backend test/fixture files whose implementations had retired, three superseded WF05 baseline-recording files, and 145 obsolete images/videos. Nineteen current verified screenshots remain. The exact lists and recovery ZIPs are outside the product repository under `.tools/wf05-maintenance-20261211`. Historical raw result metadata is retained; its UI media links now point to current evidence.

Five shared test files received only explicitly approved removal of WF05 references: retired mapper registrations, the obsolete calibration-only and IRT-pin-only cases, an unused baseline-store import, and the removed baseline fixture registration. Other feature assertions and subscription/payment/registration beans remain unchanged. Only the WF05 section of the shared Report5 index was updated.

ST11 used the real project model `qwen3:4b-instruct-2507-q4_K_M`, copied from a read-only cache into independent test storage. It persisted three eligible grounded suggestions and six scores without changing Role selection or official evidence. The isolated application, AI and database services were stopped after verification. Development data was preserved.

GitHub's older branch run failed while downloading Maven, before test compilation. The latest inspected main run succeeded. PR44 still requires publication of the already resolved merge and these approved changes before new GitHub checks can run. No commit, push or deployment has been performed as part of this maintenance record; remote results for the new tree remain unverified.

The existing TanStack disabled-observer warning remains documented with the UI evidence. NFR tests were not rerun, and these results do not establish production readiness.

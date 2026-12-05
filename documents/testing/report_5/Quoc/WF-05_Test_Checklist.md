# WF-05 — Assessment and Adaptive Learning Pathway

- **Member:** Trần An Quốc
- **Scope:** 51 cases across six features.
- **References:** [Testing Guide](../Report5_Testing_Guide.md), [Test Case Allocation](../SEP490_Test_Case_Allocation.md), [Review 2 Commitment](../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md).

## Test cases

### Unit-Test (18)

[Open the case list](Unit-Test/WF-05_Unit_Test_Cases.md)

- [x] `TC-WF05-UT01` — Normal: set up a Baseline for two skills
- [x] `TC-WF05-UT02` — Boundary: use the smallest available question set
- [x] `TC-WF05-UT03` — Abnormal: require more correct answers than questions
- [x] `TC-WF05-UT04` — Normal: choose a published role and level
- [x] `TC-WF05-UT05` — Boundary: require more time for a higher target
- [x] `TC-WF05-UT06` — Abnormal: change the target during an assessment
- [x] `TC-WF05-UT07` — Normal: keep both eligible module choices
- [x] `TC-WF05-UT08` — Boundary: remove the last eligible module
- [x] `TC-WF05-UT09` — Abnormal: add a module and certificate to one requirement
- [x] `TC-WF05-UT10` — Normal: add learning for a missed prerequisite
- [x] `TC-WF05-UT11` — Boundary: complete the last required step
- [x] `TC-WF05-UT12` — Abnormal: miss every prerequisite question
- [x] `TC-WF05-UT13` — Normal: include the required question in a Skill Assessment
- [x] `TC-WF05-UT14` — Boundary: use the exact number of available questions
- [x] `TC-WF05-UT15` — Abnormal: miss a required question despite enough correct answers
- [x] `TC-WF05-UT16` — Normal: score all six RIASEC interests
- [x] `TC-WF05-UT17` — Boundary: score the lowest and highest RIASEC answers
- [x] `TC-WF05-UT18` — Abnormal: reject an AI suggestion outside the job list

### API-Integration (12)

[Open the case list](API-Integration/WF-05_API_Integration_Test_Cases.md)

- [x] `TC-WF05-IT01` — Rejected input: an answer belongs to a different question
- [x] `TC-WF05-IT02` — Missing permission: another Employee opens a private Baseline
- [x] `TC-WF05-IT03` — Rejected input: the chosen level belongs to a different role
- [x] `TC-WF05-IT04` — Missing permission: a non-Employee tries to change a target
- [x] `TC-WF05-IT05` — Rejected input: an Expert approves an earlier pathway version
- [x] `TC-WF05-IT06` — Missing permission: an unassigned Expert opens a pathway
- [x] `TC-WF05-IT07` — Rejected input: the Employee skips the learning for the chosen module
- [x] `TC-WF05-IT08` — Missing permission: another Employee opens a private pathway
- [x] `TC-WF05-IT09` — Rejected input: a Skill Assessment rule asks for too many correct answers
- [x] `TC-WF05-IT10` — Missing permission: an unassigned user updates assessment rules
- [x] `TC-WF05-IT11` — Rejected input: RIASEC answers are invalid or incomplete
- [x] `TC-WF05-IT12` — Missing permission: another user tries to access a RIASEC result

### State-Transitions (7)

[Open the case list](State-Transitions/WF-05_State_Transitions_Test_Cases.md)

- [x] `TC-WF05-STT01` — Activate a Baseline and replace it with an updated rule
- [x] `TC-WF05-STT02` — Finish a Baseline by submission or when time runs out
- [x] `TC-WF05-STT03` — Change a target only after required work is complete
- [x] `TC-WF05-STT04` — Retry a failed pathway request and record the Expert's decision
- [x] `TC-WF05-STT05` — Complete extra learning and pass a fresh assessment
- [x] `TC-WF05-STT06` — Reject a certificate and accept a corrected submission for review
- [x] `TC-WF05-STT07` — Approve a certificate and complete the matching requirement

### System-Test (12)

[Open the case list](System-Test/WF-05_System_Test_Cases.md)

- [x] `TC-WF05-ST01` — Main flow: An Employee resumes and submits a saved Baseline
- [x] `TC-WF05-ST02` — Alternative flow: A Baseline ends when time runs out
- [x] `TC-WF05-ST03` — Main flow: An Employee changes to a published role and level
- [x] `TC-WF05-ST04` — Alternative flow: An Employee cannot change a locked target
- [x] `TC-WF05-ST05` — Main flow: The assigned Expert approves a saved pathway
- [x] `TC-WF05-ST06` — Alternative flow: A failed request can be retried and a rejected pathway keeps its history
- [x] `TC-WF05-ST07` — Main flow: An Employee completes extra learning after missing a prerequisite
- [x] `TC-WF05-ST08` — Alternative flow: Two module choices keep separate learning progress
- [x] `TC-WF05-ST09` — Main flow: Skill Assessment and certificate approval complete requirements
- [x] `TC-WF05-ST10` — Alternative flow: An Employee corrects rejected certificate evidence
- [x] `TC-WF05-ST11` — Main flow: An Employee saves RIASEC results and sees job suggestions
- [x] `TC-WF05-ST12` — Alternative flow: An Employee resumes a RIASEC draft and recovers a result

### NFRs (1)

[Open the case list](NFRs/WF-05_NFR_Test_Cases.md)

- [x] `TC-WF05-NFR01` — NFR-P04: Measure pathway creation and certificate updates

### E2E-WF-Test (1)

[Open the case list](E2E-WF-Test/WF-05_E2E_WF_Test_Cases.md)

- [x] `TC-WF05-E2E01` — Main workflow: An Employee completes an approved learning pathway

## Evidence

- System demo: [TC-WF05-system-tests-historical.webm](../evidence/TC-WF05/videos/TC-WF05-system-tests-historical.webm)
- End-to-end demo: [TC-WF05-e2e.webm](../evidence/TC-WF05/videos/TC-WF05-e2e.webm)
- Round entries use the dates in the test records. A checkmark indicates a passed run of the listed case.

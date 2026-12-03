# Role Selection – Test Cases

| Item | Value |
| --- | --- |
| Feature | Role Selection |
| Test requirement | Check target Role and Level selection, blocked changes during unfinished work, and preserved achievements and history when the target changes. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F04` – `TC-WF05-F06` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-05` – `UT-WF05-07` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F04 | Choose a target Role and Level | 1. Open the feature using an account with the permissions listed below.<br>2. Choose an available Role and one of its Levels.<br>3. Confirm the same choice again and check the estimated learning time.<br>4. Reopen the affected page and compare the saved result and history. | Only available Published Roles and their own Levels can be selected. Repeating the same choice creates no duplicate. Learning time follows the selected target and assigned position. | Employee has an assigned position, available target Roles and no work blocking a change. |
| TC-WF05-F05 | Keep the target while required work is unfinished | 1. Open the feature using an account with the permissions listed below.<br>2. Try changing Role or Level during an assessment.<br>3. Repeat while a pathway is being prepared, reviewed or learned.<br>4. Reopen the affected page and compare the saved result and history. | Target changes are blocked while required work is unfinished. The current target, assessment, pathway and history remain unchanged. | Employee has unfinished required work and another available target. |
| TC-WF05-F06 | Keep achievements when changing targets | 1. Open the feature using an account with the permissions listed below.<br>2. Record current Skill achievements, then change to another available target.<br>3. Compare the new Skill requirements and previous history.<br>4. Reopen the affected page and compare the saved result and history. | Previous targets and achievements remain available. Only achievements matching the required Skill, level and version are reused. Every new Baseline still includes all required question groups. | Previous required work is resolved. Two targets and existing Skill achievements are available. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F04 | `UT-WF05-05`, `UT-WF05-06`, `UT-WF05-07` |
| TC-WF05-F05 | `UT-WF05-06` |
| TC-WF05-F06 | `UT-WF05-06` |

| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S03 | Current → Ended; new target → Current | `UT-WF05-06` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-05](#ut-wf05-05--find-available-roles) | Find available Roles | Verify that Role search returns matching available Roles. | Available Roles are provided. | `RoleBaselineFlow` | `roles()` | 3 | 2 | 0 | 1 |
| [UT-WF05-06](#ut-wf05-06--choose-a-role-and-level) | Choose a Role and Level | Verify target changes end the old selection and are blocked while required work is unfinished. | The current selection is up to date. | `RoleBaselineFlow / CurrentRoleSelectionStore` | `choose(), select()` | 5 | 2 | 3 | 0 |
| [UT-WF05-07](#ut-wf05-07--calculate-learning-time-for-the-target) | Calculate learning time for the target | Verify learning time follows the selected target and assigned position. | The target Level has a 12-month duration. | `RoleBaselineFlow` | `pathwayDuration()` | 3 | 2 | 1 | 0 |
| **Total** | | | | | | **11** | 6 | 4 | 1 |

### 2.3 Unit Test Specifications

#### UT-WF05-05 – Find available Roles

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-05 |
| Function Name | Find available Roles |
| Class Name | `RoleBaselineFlow` |
| Method Signature | `List<Role> roles(String search)` |
| Test Class | `RoleBaselineFlowUnitTest` |
| Test Requirement | Verify that Role search returns matching available Roles. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 7 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 2 | 0 | 1 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | Available Roles are provided. | O | O | O |
|  | **search** | Matching Role name | O |  |  |
|  |  | Unmatched text |  | O |  |
|  |  | 101 characters |  |  | O |
| **Confirm** | **Return** | Matching Roles | O |  |  |
|  |  | Empty list |  | O |  |
|  | **Exception** | None | O | O |  |
|  |  | Failure – INVALID_REQUEST |  |  | O |
|  | **Log Message** | INVALID_REQUEST |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RoleBaselineFlow](../../../../backend/src/main/java/com/adaptlearngraph/services/RoleBaselineFlow.java#L81).

#### UT-WF05-06 – Choose a Role and Level

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-06 |
| Function Name | Choose a Role and Level |
| Class Name | `RoleBaselineFlow / CurrentRoleSelectionStore` |
| Method Signature | `Selection choose(String roleId,String levelId,UUID expected,String key); @Override Selection select(Actor a,Role role,String levelId,String retry,String hash)` |
| Test Class | `RoleBaselineFlowUnitTest`; `CurrentRoleSelectionStoreTest` |
| Test Requirement | Verify target changes end the old selection and are blocked while required work is unfinished. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 36 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 2 | 3 | 0 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | The current selection is up to date. | O | O | O |  |  |
|  |  | No unfinished assessment blocks a change. | O | O |  |  |  |
|  |  | An assessment is unfinished. |  |  | O |  |  |
|  |  | A current target exists and required work is finished. |  |  |  | O |  |
|  |  | The current target has unfinished pathway work. |  |  |  |  | O |
|  | **roleId** | Available Role | O |  |  |  |  |
|  |  | Unavailable Role |  | O |  |  |  |
|  |  | Different available Role |  |  | O |  |  |
|  | **levelId** | Level in the Role | O |  |  |  |  |
|  |  | Valid Level |  | O |  |  |  |
|  |  | Level in the new Role |  |  | O |  |  |
|  |  | Valid target Level |  |  |  | O | O |
|  | **method** | choose | O | O | O |  |  |
|  |  | select |  |  |  | O | O |
|  | **role** | A different valid Role |  |  |  | O | O |
| **Confirm** | **Return** | Saved target selection | O |  |  |  |  |
|  |  | Old selection becomes Ended; new selection becomes Current; history and achievements remain |  |  |  | O |  |
|  | **State after failure** | Current target and history stay unchanged |  |  |  |  | O |
|  | **Exception** | None | O |  |  | O |  |
|  |  | Failure – ROLE_NOT_AVAILABLE |  | O |  |  |  |
|  |  | Failure – ASSESSMENT_IN_PROGRESS |  |  | O |  |  |
|  |  | Failure – TARGET_ROLE_LEVEL_LOCKED |  |  |  |  | O |
|  | **Log Message** | ROLE_NOT_AVAILABLE |  | O |  |  |  |
|  |  | ASSESSMENT_IN_PROGRESS |  |  | O |  |  |
|  |  | TARGET_ROLE_LEVEL_LOCKED |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | N | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |

Source: [RoleBaselineFlow](../../../../backend/src/main/java/com/adaptlearngraph/services/RoleBaselineFlow.java#L160).
Additional method: [CurrentRoleSelectionStore](../../../../backend/src/main/java/com/adaptlearngraph/repository/CurrentRoleSelectionStore.java#L60).

#### UT-WF05-07 – Calculate learning time for the target

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-07 |
| Function Name | Calculate learning time for the target |
| Class Name | `RoleBaselineFlow` |
| Method Signature | `int pathwayDuration(Role role,String levelId,Placement placement)` |
| Test Class | `RoleBaselineFlowUnitTest` |
| Test Requirement | Verify learning time follows the selected target and assigned position. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 2 | 1 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The target Level has a 12-month duration. | O | O | O |
|  |  | The assigned Level in the same Role has a 6-month duration. | O |  |  |
|  |  | The target Role differs from the assigned Role. |  | O |  |
|  |  | The selected Level is the assigned Level. |  |  | O |
|  | **levelId** | Higher target Level | O |  |  |
|  |  | Valid target Level |  | O |  |
|  |  | Assigned Level |  |  | O |
| **Confirm** | **Return** | 6 months | O |  |  |
|  |  | 12 months |  | O |  |
|  | **Exception** | None | O | O |  |
|  |  | Failure – TARGET_LEVEL_NOT_HIGHER |  |  | O |
|  | **Log Message** | TARGET_LEVEL_NOT_HIGHER |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RoleBaselineFlow](../../../../backend/src/main/java/com/adaptlearngraph/services/RoleBaselineFlow.java#L136).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.

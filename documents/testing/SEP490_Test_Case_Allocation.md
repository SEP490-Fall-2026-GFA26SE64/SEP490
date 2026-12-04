# SEP490 Report 5 — Per-Member Test Case Allocation

Based on **BM04 Review 2 Commitment** (`SWP490_R2_BM04_Review2_Commitment_1.docx`) and the SEP490 minimum test-case formula:

- **Unit test** = `3 × Mandatory Features` *(at least 1 Normal, 1 Boundary, 1 Abnormal per rule/function)*
- **API integration test** = `2 × Mandatory Features + State Transitions` *(rejected input & missing permission per feature + 1 per state transition)*
- **System test (use case + NFR)** = `2 × Mandatory Features + NFRs` *(main path + alternative/exception flow per feature + 1 per NFR)*
- **E2E workflow test** = `1 × Main Workflow`
- **Minimum Total** = `7 × Mandatory Features + Main Workflows + State Transitions + NFRs`
- *(UAT: 10 scenarios across the team, not counted in the 188 total)*

---

## 1. Team Summary (`188` Test Cases Total)

| Member | Workflows | Features | Main Workflows | State Transitions | NFRs | Unit Test (`×3`) | API Integration (`×2 + TR`) | System Test (`×2 + NFR`) | E2E Workflow | **Minimum Total** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Đặng Minh Hoàng** | WF-01 | 8 | 1 | 1 | 1 (`NFR-P01`) | **24** | **17** | **17** | **1** | **59** |
| **Nguyễn Anh Khôi** | WF-02 | 4 | 1 | 1 | 1 (`NFR-P02`) | **12** | **9** | **9** | **1** | **31** |
| **Nguyễn Trần Việt An** | WF-03, WF-04 | 6 (3+3) | 2 | 2 (1+1) | 1 (`NFR-P03`) | **18** | **14** | **13** | **2** | **47** |
| **Trần An Quốc** | WF-05 | 6 | 1 | 7 | 1 (`NFR-P04`) | **18** | **19** | **13** | **1** | **51** |
| **Team Total** | **5** | **24** | **5** | **11** | **4** | **72** | **59** | **52** | **5** | **188** |

---

## 2. Detailed Breakdown per Member

### 1) Đặng Minh Hoàng (`WF-01`) — **59 test cases**
- **Scope**: 8 mandatory features (`FR-WF01-01`..`FR-WF01-08`), 1 main workflow (`WF-01`), 1 state transition, 1 NFR (`NFR-P01`)
- **Unit test**: `8 × 3 = 24`
- **API integration test**: `8 × 2 + 1 = 17`
- **System test (use case + NFR)**: `8 × 2 + 1 = 17` (`16` feature use-case tests + `1` NFR test)
- **E2E workflow test**: `1`

### 2) Nguyễn Anh Khôi (`WF-02`) — **31 test cases**
- **Scope**: 4 mandatory features (`FR-WF02-01`..`FR-WF02-04`), 1 main workflow (`WF-02`), 1 state transition *(minimum per BM04)*, 1 NFR (`NFR-P02`)
- **Unit test**: `4 × 3 = 12`
- **API integration test**: `4 × 2 + 1 = 9` *(Note: if expanding Target Role transitions to `TR-01`–`TR-09`, this becomes `4 × 2 + 9 = 17`, total `39`)*
- **System test (use case + NFR)**: `4 × 2 + 1 = 9` (`8` feature use-case tests + `1` NFR test)
- **E2E workflow test**: `1`

### 3) Nguyễn Trần Việt An (`WF-03` & `WF-04`) — **47 test cases**
- **Scope**: 6 mandatory features (`3` in `WF-03` + `3` in `WF-04`), 2 main workflows (`WF-03`, `WF-04`), 2 state transitions (`1` in `WF-03` + `1` in `WF-04`), 1 NFR (`NFR-P03`)
- **Unit test**: `6 × 3 = 18`
- **API integration test**: `6 × 2 + 2 = 14`
- **System test (use case + NFR)**: `6 × 2 + 1 = 13` (`12` feature use-case tests + `1` NFR test)
- **E2E workflow test**: `2`

### 4) Trần An Quốc (`WF-05`) — **51 test cases**
- **Scope**: 6 mandatory features (`FR-WF05-01`..`FR-WF05-06`), 1 main workflow (`WF-05`), 7 state transitions, 1 NFR (`NFR-P04`)
- **Unit test**: `6 × 3 = 18`
- **API integration test**: `6 × 2 + 7 = 19`
- **System test (use case + NFR)**: `6 × 2 + 1 = 13` (`12` feature use-case tests + `1` NFR test)
- **E2E workflow test**: `1`

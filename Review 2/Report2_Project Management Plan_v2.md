**CAPSTONE PROJECT REPORT**

**Report 2 – Project Management Plan**

**Knowledge Graph-Based Adaptive Learning and Competency Intelligence Platform (Adapt-Learn-Graph)**

– September 2026 –

---

**Table of Contents**

- [I. Record of Changes](#i-record-of-changes)
- [II. Project Management Plan](#ii-project-management-plan)
  - [1. Overview](#1-overview)
    - [1.1 Scope \& Estimation](#11-scope--estimation)
    - [1.2 Project Objectives](#12-project-objectives)
    - [1.3 Project Risks](#13-project-risks)
  - [2. Management Approach](#2-management-approach)
    - [2.1 Project Process](#21-project-process)
    - [2.2 Quality Management](#22-quality-management)
    - [2.3 Training Plan](#23-training-plan)
  - [3. Project Deliverables](#3-project-deliverables)
  - [4. Responsibility Assignments](#4-responsibility-assignments)
  - [5. Project Communications](#5-project-communications)
  - [6. Configuration Management](#6-configuration-management)
    - [6.1 Document Management](#61-document-management)
    - [6.2 Source Code Management](#62-source-code-management)
    - [6.3 Tools \& Infrastructures](#63-tools--infrastructures)

---

# I. Record of Changes

| Date | A\*M, D | In charge | Change Description |
| --- | --- | --- | --- |
| 13/09/2026 | A | Đặng Minh Hoàng | Created the first version of the Project Management Plan: scope, WBS estimation, risks, process and communication plan. |
| 04/10/2026 | M | Đặng Minh Hoàng | Updated the WBS and responsibility assignments after the SRS was baselined. |
| 01/11/2026 | M | Trần An Quốc | Updated assessment and adaptive-pathway estimates and the related risks. |
| 04/12/2026 | M | Đặng Minh Hoàng | Final update of deliverables, responsibility matrix and tools before project closure. |

\*A - Added, M - Modified, D - Deleted

---

# II. Project Management Plan

## 1. Overview

### 1.1 Scope & Estimation

The project runs from **07/09/2026 to 04/12/2026** (about 13 weeks) with four developers. The scope below follows the major features defined in Report 1, grouped by actor. Each function is classified as Simple, Medium or Complex, and its effort (man-days) covers design, coding and unit testing of that function.

| # | WBS Item | Complexity | Est. Effort (man-days) |
| --- | --- | --- | --- |
| ***1*** | ***Guest*** |  | ***31*** |
| *1.1* | *Public Information Access* |  | *2* |
| 1.1.1 | View landing page and product introduction | Simple | 1 |
| 1.1.2 | View subscription plans, pricing and seat limits | Simple | 1 |
| *1.2* | *Organization Registration* |  | *10* |
| 1.2.1 | Register organization and administrator account | Medium | 2 |
| 1.2.2 | Verify administrator email | Medium | 2 |
| 1.2.3 | Import initial organization structure from Excel | Complex | 4 |
| 1.2.4 | Resume an incomplete registration | Medium | 2 |
| *1.3* | *Subscription Purchase* |  | *7* |
| 1.3.1 | Select a subscription plan | Simple | 1 |
| 1.3.2 | Pay through payOS checkout | Complex | 4 |
| 1.3.3 | View payment result and retry payment | Medium | 2 |
| *1.4* | *Onboarding Tracking* |  | *6* |
| 1.4.1 | Track payment and provisioning status | Medium | 2 |
| 1.4.2 | Provision the organization workspace automatically | Complex | 3 |
| 1.4.3 | Enter the provisioned workspace | Simple | 1 |
| *1.5* | *Account Access* |  | *6* |
| 1.5.1 | Sign in | Medium | 2 |
| 1.5.2 | Activate an invited account | Medium | 2 |
| 1.5.3 | Forgot / reset password | Medium | 2 |
| ***2*** | ***Platform Administrator*** |  | ***19*** |
| *2.1* | *Organization Management* |  | *4* |
| 2.1.1 | View registered organizations and workspace status | Simple | 1 |
| 2.1.2 | View organization details, subscription and seat usage | Simple | 1 |
| 2.1.3 | Suspend / reactivate an organization workspace | Medium | 2 |
| *2.2* | *Subscription Plan Configuration* |  | *3* |
| 2.2.1 | View subscription plans | Simple | 1 |
| 2.2.2 | Update plan price, duration, seat limit and status | Medium | 2 |
| *2.3* | *Research Benchmark Tools* |  | *12* |
| 2.3.1 | RQ1 – Graph-Traversal vs. Content-Based Filtering benchmark | Complex | 4 |
| 2.3.2 | RQ2 – Neo4j multi-hop query latency benchmark | Medium | 3 |
| 2.3.3 | RQ3 – Adaptive vs. static pathway simulation | Complex | 4 |
| 2.3.4 | Export benchmark results | Simple | 1 |
| ***3*** | ***Organization Administrator*** |  | ***21*** |
| *3.1* | *Administration Dashboard* |  | *1* |
| 3.1.1 | View workspace overview (users, seats, subscription) | Simple | 1 |
| *3.2* | *User Account Management* |  | *10* |
| 3.2.1 | Create and invite user accounts | Medium | 2 |
| 3.2.2 | Assign and change the effective role | Medium | 2 |
| 3.2.3 | Activate / deactivate memberships | Medium | 2 |
| 3.2.4 | Bulk import users from Excel with error report | Complex | 3 |
| 3.2.5 | Search and filter users | Simple | 1 |
| *3.3* | *Department Management* |  | *2* |
| 3.3.1 | Create, view and update departments | Simple | 1 |
| 3.3.2 | Activate / deactivate departments | Simple | 1 |
| *3.4* | *Organization Subscription Management* |  | *5* |
| 3.4.1 | View current plan, paid period and payment history | Simple | 1 |
| 3.4.2 | View allocated and used Employee seats | Simple | 1 |
| 3.4.3 | Renew subscription or buy additional seats via payOS | Complex | 3 |
| *3.5* | *Knowledge Graph View* |  | *3* |
| 3.5.1 | Visualize the organization competency knowledge graph | Complex | 3 |
| ***4*** | ***L&D Manager*** |  | ***29*** |
| *4.1* | *Development Dashboard* |  | *4* |
| 4.1.1 | View development indicators | Medium | 2 |
| 4.1.2 | Filter by department, job position and period | Medium | 2 |
| *4.2* | *Job Position Management* |  | *5* |
| 4.2.1 | Create and update job positions | Simple | 1 |
| 4.2.2 | Define the RIASEC profile of a job position | Medium | 2 |
| 4.2.3 | Assign responsible Experts | Medium | 2 |
| *4.3* | *Target Role Management* |  | *8* |
| 4.3.1 | Create target roles with levels | Medium | 2 |
| 4.3.2 | Manage role versions | Complex | 3 |
| 4.3.3 | Assign Experts to configure requirements | Simple | 1 |
| 4.3.4 | Review, publish, unpublish or return role configurations | Medium | 2 |
| *4.4* | *Baseline Assessment Configuration* |  | *4* |
| 4.4.1 | Configure coverage, question rules, timing and retake policy | Complex | 3 |
| 4.4.2 | Activate / deactivate baseline configurations | Simple | 1 |
| *4.5* | *Learning Offering Approval* |  | *5* |
| 4.5.1 | Review learning modules and content | Medium | 2 |
| 4.5.2 | Review certificates and question bank | Medium | 2 |
| 4.5.3 | Approve or return submissions with feedback | Simple | 1 |
| *4.6* | *Employee Development Monitoring* |  | *3* |
| 4.6.1 | View employees with role, level and pathway status | Simple | 1 |
| 4.6.2 | View competency profile, gaps, results and progress | Medium | 2 |
| ***5*** | ***Expert*** |  | ***37*** |
| *5.1* | *Assigned Role Configuration* |  | *7* |
| 5.1.1 | View assigned target roles | Simple | 1 |
| 5.1.2 | Configure competencies and micro-skills per level | Complex | 3 |
| 5.1.3 | Import role configuration from Excel | Medium | 2 |
| 5.1.4 | Submit configuration to the L&D Manager | Simple | 1 |
| *5.2* | *Competency Ontology Management* |  | *8* |
| 5.2.1 | Create, update and deactivate competencies and micro-skills | Medium | 2 |
| 5.2.2 | Set the provision mode of each skill knowledge level | Simple | 1 |
| 5.2.3 | Define directed prerequisites (with cycle validation) | Complex | 3 |
| 5.2.4 | View the ontology as a graph | Medium | 2 |
| *5.3* | *Learning Module & Content Management* |  | *6* |
| 5.3.1 | Create learning modules | Medium | 2 |
| 5.3.2 | Upload and order learning materials | Medium | 2 |
| 5.3.3 | Preview module content | Simple | 1 |
| 5.3.4 | Submit modules for approval | Simple | 1 |
| *5.4* | *Certificate Management* |  | *3* |
| 5.4.1 | Define accepted certificates | Simple | 1 |
| 5.4.2 | Review certificate evidence | Medium | 2 |
| *5.5* | *Assessment Bank Management* |  | *6* |
| 5.5.1 | Create and edit questions | Medium | 2 |
| 5.5.2 | Import questions from Excel with preview and validation | Complex | 3 |
| 5.5.3 | Submit questions for review | Simple | 1 |
| *5.6* | *Skill Assessment Configuration* |  | *2* |
| 5.6.1 | Configure skill assessment rules per skill and level | Medium | 2 |
| *5.7* | *Learning Pathway Review* |  | *5* |
| 5.7.1 | View pathways waiting for review | Simple | 1 |
| 5.7.2 | Include, exclude or reorder suggested modules | Complex | 3 |
| 5.7.3 | Approve the initial pathway | Simple | 1 |
| ***6*** | ***Employee*** |  | ***45*** |
| *6.1* | *Employee Overview* |  | *3* |
| 6.1.1 | View competency profile and skill gaps | Medium | 2 |
| 6.1.2 | View pathway status and recent activity | Simple | 1 |
| *6.2* | *RIASEC Interest Assessment* |  | *5* |
| 6.2.1 | Take the 60-item RIASEC assessment with autosave | Medium | 2 |
| 6.2.2 | View RIASEC scores and history | Simple | 1 |
| 6.2.3 | Remove, recover or permanently delete results | Medium | 2 |
| *6.3* | *Target Role Guidance & Selection* |  | *6* |
| 6.3.1 | View AI-suggested job positions (local LLM) | Complex | 3 |
| 6.3.2 | Browse published target roles and levels | Simple | 1 |
| 6.3.3 | Select a target role and level | Medium | 2 |
| *6.4* | *Baseline Assessment* |  | *4* |
| 6.4.1 | Take the timed baseline assessment | Complex | 3 |
| 6.4.2 | View baseline results by skill | Simple | 1 |
| *6.5* | *Adaptive Learning Pathway* |  | *12* |
| 6.5.1 | Generate pathway from skill gaps and prerequisites | Complex | 4 |
| 6.5.2 | View the approved pathway | Medium | 2 |
| 6.5.3 | Choose among equivalent module alternatives | Medium | 2 |
| 6.5.4 | Recalculate the pathway after new assessment results | Complex | 4 |
| *6.6* | *Learning & Skill Assessment* |  | *7* |
| 6.6.1 | Study module materials and track progress | Medium | 2 |
| 6.6.2 | Take skill assessments | Complex | 3 |
| 6.6.3 | Submit certificate evidence | Medium | 2 |
| *6.7* | *Independent Skill Learning (Upskilling)* |  | *3* |
| 6.7.1 | Browse the skills catalog | Simple | 1 |
| 6.7.2 | Learn an individual skill outside the pathway | Medium | 2 |
| *6.8* | *Progress Tracking* |  | *3* |
| 6.8.1 | View my skills and achieved mastery | Medium | 2 |
| 6.8.2 | View completed modules and assessment history | Simple | 1 |
| *6.9* | *Profile Management* |  | *2* |
| 6.9.1 | Update personal profile | Simple | 1 |
| 6.9.2 | Change password | Simple | 1 |
| ***7*** | ***Common Functions*** |  | ***5*** |
| *7.1* | *Notifications* |  | *2* |
| 7.1.1 | Send email notifications for key events | Medium | 2 |
| *7.2* | *Language & Session* |  | *3* |
| 7.2.1 | Switch interface language (English / Vietnamese) | Medium | 2 |
| 7.2.2 | Sign out | Simple | 1 |
| ***Total Estimated Effort (man-days)*** |  |  | ***187*** |

*Table 1 - Scope & Estimation*

### 1.2 Project Objectives

**Overall objective:** Deliver, within 13 weeks (07/09/2026 – 04/12/2026), a working and deployed multi-tenant web platform that lets an organization register and pay for a workspace, define its roles and competencies as a knowledge graph, assess employees, and generate Expert-reviewed adaptive learning pathways; and answer the three research questions (RQ1–RQ3) with reproducible benchmark results.

**Quality**

| # | Testing Stage | Test Coverage | No. of Defects | % of Defect | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Reviewing | 100% of pull requests and documents reviewed | ≤ 5 minor issues per review | < 2% | At least one non-author reviewer before merging into `main` |
| 2 | Unit Test | ≥ 70% coverage of service/business logic | ≤ 10 per sprint | < 5% | JUnit 5 + Mockito (backend), Vitest (frontend) |
| 3 | Integration Test | 100% of critical APIs and cross-store flows | ≤ 5 per release | < 3% | Spring Boot Test + Testcontainers (PostgreSQL, Neo4j) |
| 4 | System Test | ≥ 95% of main user flows | ≤ 3 major defects | < 2% | Playwright end-to-end tests on Docker Compose |
| 5 | Acceptance Test | 100% of major features (Report 1) | 0 blocker defects | 0% | Demonstrated to the supervisor at sprint reviews |

**Milestone Timeliness:** ≥ 90% of deliverables in Section 3 are completed on or before their due date; no deliverable is late by more than 3 days.

**Allocated Effort (man-days):**

| Activity | Effort (man-days) | Ratio |
| --- | --- | --- |
| Requirement (analysis, SRS) | 16 | 6% |
| Design (architecture, database, UI) | 32 | 13% |
| Coding & unit testing | 155 | 60% |
| Integration, system & acceptance testing | 32 | 13% |
| Project management & documentation | 21 | 8% |
| **Total** | **256** | **100%** |

*Table 2 - Allocated Effort*

Design and coding together (187 man-days) correspond to the WBS total in Table 1. The total of 256 man-days fits the team capacity of 4 members × about 64 working days.

### 1.3 Project Risks

| # | Risk Description | Impact | Possibility | Response Plans |
| --- | --- | --- | --- | --- |
| 1 | Short timeline (13 weeks) compared with a large scope of 7 actor groups | High (late or incomplete features) | High | Prioritize the core flow (onboarding → catalog → assessment → pathway) first; weekly re-planning; move non-critical functions to later sprints. |
| 2 | Unclear or changing requirements from the supervisor | High (rework, delays) | Medium | Confirm scope at the weekly supervisor meeting (Friday 13:00); record decisions in the meeting minutes and update the backlog. |
| 3 | Limited experience with Neo4j/Cypher, graph algorithms and local LLM (Ollama) | High (slow development, poor recommendation quality) | Medium | Training in weeks 1–2 (Section 2.3); build proof-of-concept queries early; peer support between members. |
| 4 | Data inconsistency between PostgreSQL and Neo4j | High (wrong pathways, broken catalog) | Medium | One owner per data entity; versioned graph imports; integration tests with Testcontainers for cross-store flows. |
| 5 | Data leakage between organizations (multi-tenant) | High (privacy and reputation) | Low | Enforce organization scope on every API; two-organization negative tests; code review checklist for authorization. |
| 6 | payOS, SMTP or Ollama unavailable during development or demo | Medium (blocked flows) | Medium | Sandbox/test configuration and feature flags; Mailpit for local email; prepare demo data and fallback scenario. |
| 7 | Merge conflicts and integration problems between 4 members | Medium (delays) | Medium | Small feature branches, pull-request review, frequent merge to `main`, automated build on GitHub Actions. |
| 8 | Insufficient sample data (questions, modules, roles) for testing and research | Medium (weak evaluation) | Medium | Prepare Excel import templates and synthetic datasets for two organizations early; reuse them for RQ1–RQ3. |

*Table 3 - Project Risks*

## 2. Management Approach

### 2.1 Project Process

The team adopts the **Agile Scrum** process model with iterative and incremental development, using **1-week sprints** (Monday – Sunday).

![Figure 1 - Project Process](Report2_Project_Process.png)

*Figure 1 - Project Process*

**Process flow:**

1. **Requirements & Backlog Creation**
   - Collect requirements from the supervisor and the capstone registration.
   - Break them into Product Backlog items by feature and function (Table 1).
2. **Sprint Planning (Monday 20:00)**
   - Select high-priority backlog items and assign one owner per item.
   - Define the sprint goal and acceptance criteria.
3. **Sprint Execution**
   - Development of backend (Spring Boot, PostgreSQL, Neo4j) and frontend (React, TypeScript).
   - Team sync meetings every Monday, Wednesday and Friday at 20:00 to report progress and blockers.
4. **Code Review & Continuous Integration**
   - Every change is submitted as a GitHub pull request and reviewed by another member.
   - GitHub Actions builds the images and deploys from `main`.
5. **Testing & Validation**
   - Unit, integration and system tests are performed within the sprint.
6. **Sprint Review & Retrospective (Friday)**
   - Demonstrate the increment to the supervisor at the weekly meeting (Friday 13:00).
   - Collect feedback and improve the process for the next sprint.

**Sprint schedule:**

| Sprint | Duration | Main Goal |
| --- | --- | --- |
| Sprint 1 | 07/09 – 13/09 | Project setup, training, Report 1, architecture and repository setup |
| Sprint 2 | 14/09 – 20/09 | Requirement analysis, Report 2, identity and sign-in |
| Sprint 3 | 21/09 – 27/09 | Database design (PostgreSQL, Neo4j), organization registration, payOS payment |
| Sprint 4 | 28/09 – 04/10 | Workspace provisioning, organization and subscription plan management, Report 3 (SRS) |
| Sprint 5 | 05/10 – 11/10 | User/department/subscription management, job positions |
| Sprint 6 | 12/10 – 18/10 | Competency ontology, target roles and versions, Report 4 (SDD) |
| Sprint 7 | 19/10 – 25/10 | Learning modules, question bank, Expert approvals |
| Sprint 8 | 26/10 – 01/11 | Baseline assessment, RIASEC assessment and AI guidance, target-role selection |
| Sprint 9 | 02/11 – 08/11 | Pathway generation and Expert review |
| Sprint 10 | 09/11 – 15/11 | Learning and skill assessment, pathway recalculation, upskilling |
| Sprint 11 | 16/11 – 22/11 | Dashboards, email notifications, RQ1–RQ3 benchmarks |
| Sprint 12 | 23/11 – 29/11 | System testing, bug fixing, Report 5 |
| Closure | 30/11 – 04/12 | Production deployment, final report, demo and presentation |

*Table 4 - Sprint Schedule*

This project uses the Scrum model for the following reasons:

- Short sprints fit the 13-week timeline and give early, frequent feedback from the supervisor.
- Requirement changes can be absorbed at each sprint planning without disturbing finished work.
- Clear sprint goals and deliverable dates make progress easy to track.
- Regular team and supervisor meetings keep all members aligned on a common goal.
- Each sprint produces a working, demonstrable increment.

### 2.2 Quality Management

To ensure project quality, the team applies the following approaches:

- **Defect Prevention**
  - Follow a layered backend architecture (`apis` → `services` → `repository`/`entities`) enforced by ArchUnit tests.
  - Apply coding conventions, DTO validation, and a shared UI design system and components.
  - Clarify acceptance criteria for each function before implementation.
- **Reviewing**
  - Every pull request is reviewed by at least one other member before merging.
  - Reports and design documents are reviewed by the team leader before submission to the supervisor.
- **Unit Testing**
  - Developers write unit tests for new business logic (JUnit 5, Mockito, Vitest).
  - Coverage target: ≥ 70% of service/business logic.
- **Integration Testing**
  - API and persistence flows are tested with Spring Boot Test and Testcontainers (PostgreSQL, Neo4j, MinIO).
  - Each organization-scoped API includes a cross-organization access test.
- **System Testing**
  - End-to-end user flows are tested with Playwright on the Docker Compose environment before each sprint review.
  - Test cases and results are recorded per feature in the testing documents.

**Quality objectives:**

- Deliver a stable system with < 5% defect leakage to the sprint review.
- Ensure ≥ 95% of the main user flows pass system testing before the final release.
- No unresolved blocker or critical defect at project closure.

### 2.3 Training Plan

| Training Area | Participants | When, Duration | Waiver Criteria |
| --- | --- | --- | --- |
| Java Spring Boot, Spring Data JPA (Backend) | All members | Week 1–2 (3 sessions, 2h each) | Mandatory |
| Neo4j, Cypher and Spring Data Neo4j (Knowledge Graph) | All members | Week 1–2 (2 sessions, 2h each) | Mandatory |
| ReactJS, TypeScript, Vite and Tailwind CSS (Frontend) | All members | Week 1–2 (3 sessions, 2h each) | Mandatory |
| Adaptive learning, RIASEC model and graph-based recommendation | QuocTA, KhoiNA, AnNTV | Week 2 (2 sessions, 2h each) | Mandatory |
| payOS payment integration and SMTP email | HoangDM | Week 2 (1 session, 2h) | Optional (self-study) |
| Ollama local LLM integration | QuocTA | Week 7 (1 session, 2h) | Optional (self-study) |
| Testing: JUnit, Testcontainers and Playwright | All members | Week 2–3 (2 sessions, 2h each) | Mandatory |
| Docker, Docker Compose and GitHub Actions | HoangDM, KhoiNA | Week 2 (1 session, 2h) | Optional for members with prior experience |
| Git, GitHub (branching, pull requests) | All members | Week 1 (1 session, 1h) | Mandatory |

*Table 5 - Training Plan*

## 3. Project Deliverables

| # | Deliverable | Due Date | Notes |
| --- | --- | --- | --- |
| 1 | Report 1 – Project Introduction | 13/09/2026 | Background, existing systems, vision, major features and limitations. |
| 2 | Report 2 – Project Management Plan | 20/09/2026 | Scope and estimation, risks, process, responsibilities and configuration management. |
| 3 | Report 3 – Software Requirement Specification (SRS) | 04/10/2026 | Use cases, functional and non-functional requirements, business rules. |
| 4 | Increment 1 – Onboarding & Administration | 11/10/2026 | Registration, payOS payment, workspace provisioning, user/department/subscription management. |
| 5 | Report 4 – Software Design Description (SDD) | 18/10/2026 | Architecture, PostgreSQL and Neo4j schema, API and UI design. |
| 6 | Increment 2 – Catalog & Content | 25/10/2026 | Job positions, target roles, competency ontology, learning modules, question bank, approvals. |
| 7 | Increment 3 – Assessment & Adaptive Pathway | 15/11/2026 | Baseline/skill assessment, RIASEC guidance, pathway generation, review and recalculation. |
| 8 | Research benchmark results (RQ1–RQ3) | 22/11/2026 | Benchmark tools, datasets and result analysis. |
| 9 | Report 5 – Test Documentation | 29/11/2026 | Unit, integration and system test cases and results. |
| 10 | Deployed system and demo data | 02/12/2026 | Docker Compose deployment on VPS through GitHub Actions. |
| 11 | Final Report, source code and presentation | 04/12/2026 | Final package submitted for the capstone defense. |

*Table 6 - Project Deliverables*

## 4. Responsibility Assignments

D~Do; R~Review; S~Support; I~Informed; \<blank\>- Omitted

| Responsibility | HoangDM SE193626 | KhoiNA SE192491 | AnNTV SE184889 | QuocTA SE182280 |
| --- | --- | --- | --- | --- |
| Project Planning & Tracking | D | I | I | S |
| Prepare Report 1 – Project Introduction | D | S | S | R |
| Prepare Report 2 – Project Management Plan | D | I | R | S |
| Prepare Report 3 – SRS | D | S | S | S |
| Prepare Report 4 – SDD (architecture, database design) | D | S | S | S |
| Design PostgreSQL schema | D | | R | S |
| Design Neo4j knowledge-graph schema | R | D | S | |
| Architecture setup and backend layered refactoring | D | S | | R |
| Frontend structure and UI/UX design system | R | D | S | S |
| Organization onboarding (registration, payOS, provisioning) | D | | I | R |
| Platform & workspace administration (organizations, users, departments, subscriptions) | D | S | S | |
| Job position, target role management and versioning | R | D | | S |
| Competency ontology, prerequisites and graph visualization | S | D | R | |
| Learning module and content management | | R | D | S |
| Question bank management and approval | | | D | R |
| Baseline and skill assessment | R | | S | D |
| RIASEC assessment and local AI job-position guidance | R | | | D |
| Adaptive pathway generation, Expert review and recalculation | R | S | | D |
| Independent skill learning (upskilling) | | S | D | R |
| Employee development monitoring dashboard | D | S | | R |
| Research datasets (RQ1–RQ3) | S | S | D | R |
| RQ2 benchmark (Neo4j query latency) | I | D | S | |
| RQ1 / RQ3 benchmarks (recommendation, adaptive simulation) | I | | S | D |
| Unit and integration testing | D | D | D | D |
| System testing and Report 5 | D | S | S | S |
| Code Review | D | R | R | R |
| Deployment (Docker Compose, VPS, GitHub Actions) | D | S | | |
| Demo scenario and final presentation | D | S | S | S |

*Table 7 - Responsibility Assignments*

## 5. Project Communications

| Communication Item | Who/ Target | Purpose | When, Frequency | Type, Tool, Method(s) |
| --- | --- | --- | --- | --- |
| Team meeting | Project team | Sprint planning (Monday), progress update, blockers, task assignment, sprint retrospective (Friday) | 3 times a week: Monday, Wednesday and Friday at 20:00 | Online meeting, Google Meet |
| Supervisor meeting | Project team, Supervisor (Ms. Hoàng Thu Hà) | Sprint review and demo, confirm requirements, review reports and receive feedback | Weekly, Friday at 13:00 | Meeting with the lecturer (on-site / Google Meet) |
| Task & progress tracking | Project team | Manage backlog, assign tasks, track progress and defects | Daily, continuous update | GitHub Projects / Issues |
| Messaging | Project team | Daily discussion, urgent issues, short updates | Daily, on demand | Messenger / Zalo group chat |
| Code review | Author and reviewer | Review code quality and correctness before merging | Every pull request | GitHub Pull Requests |
| Document sharing | Project team, Supervisor | Share and review reports and meeting minutes | When a document is created or updated | Google Drive |

*Table 8 - Project Communications*

## 6. Configuration Management

### 6.1 Document Management

- All project documents (reports, requirements, design, test plans, meeting minutes, research datasets and results) are stored in a shared, centralized **Google Drive** folder for the team.
- **Folder structure:** One folder per report (Report 1 – Report 5, Final Report), plus folders for meeting minutes, diagrams, test documents and research data.
- **Versioning:** Google Docs version history keeps every change. Each report also keeps a Record of Changes table, and submitted versions are exported to `.docx`/`.pdf` with a version suffix (e.g., `Report2_v1.0`).
- **Access control:** Team members have edit rights; the supervisor has comment/view access.
- **Backup:** Google Drive provides automatic cloud backup and recovery of previous versions.

### 6.2 Source Code Management

- Source code is managed using **Git** and **GitHub** (organization repository `SEP490-Fall-2026-GFA26SE64/SEP490`).
- **Branching strategy:**
  - `main` branch for stable, integrated and deployable code.
  - Feature branches for new functionalities, named by feature or requirement (e.g., `REQ-002-Baseline-Knowledge-Assessment`, `Generate-Initial-Adaptive-Pathway`, `RQ2-benchmark`).
- **Code reviews:** All changes are merged into `main` through pull requests reviewed by at least one other member.
- **Continuous Integration / Continuous Deployment:** GitHub Actions builds the backend and frontend Docker images, pushes them to Docker Hub, and deploys to the VPS on every push to `main`.
- **Database changes:** PostgreSQL schema changes use Flyway forward migrations; Neo4j catalog data is loaded through versioned import scripts.
- **Secrets:** Credentials (payOS, SMTP, database passwords) are stored in GitHub Secrets and server `.env` files, never committed to the repository.
- **Access control:** Only team members have write access to the repository.

### 6.3 Tools & Infrastructures

| Category | Tools / Infrastructure |
| --- | --- |
| **Technology** | Java 21, Spring Boot (Backend); ReactJS, TypeScript, Vite, Tailwind CSS (Frontend) |
| **Database** | PostgreSQL 17 (relational data), Neo4j 5 (knowledge graph), MinIO (learning-content file storage) |
| **Third-party / AI** | payOS (payment), SMTP email (Mailpit for local testing), Ollama (local LLM for job-position guidance) |
| **IDEs/Editors** | Visual Studio Code, IntelliJ IDEA |
| **Diagramming** | draw.io, Mermaid |
| **Documentation** | Google Docs, Microsoft Word |
| **Testing** | JUnit 5, Mockito, Testcontainers, ArchUnit, Vitest, Playwright |
| **Version Control** | GitHub (Source Codes), Google Drive (Documents) |
| **CI/CD** | GitHub Actions, Docker Hub |
| **Deployment server** | VPS with Docker Compose |
| **Project management** | GitHub Projects (tasks, defects), Google Sheets (schedule) |

*Table 9 - Tools & Infrastructures*

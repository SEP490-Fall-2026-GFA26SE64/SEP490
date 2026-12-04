**CAPSTONE PROJECT REPORT**

**Report 6 – Software User Guides**

**Knowledge Graph-Based Adaptive Learning and Competency Intelligence Platform (Adapt-Learn-Graph)**

– Hanoi, December 2026 –

---

**Table of Contents**

- [I. Record of Changes](#i-record-of-changes)
- [II. Release Package & User Guides](#ii-release-package--user-guides)
  - [1. Deliverable Package](#1-deliverable-package)
  - [2. Installation Guides](#2-installation-guides)
    - [2.1 System Requirements](#21-system-requirements)
    - [2.2 Installation Instruction](#22-installation-instruction)
  - [3. User Manual](#3-user-manual)
    - [3.1 Overview](#31-overview)
    - [3.2 WF-01 – Organization Onboarding](#32-wf-01--organization-onboarding)
    - [3.3 WF-02 – Role Publication Management](#33-wf-02--role-publication-management)
    - [3.4 WF-03 – Module & Certificate Publication Management](#34-wf-03--module--certificate-publication-management)
    - [3.5 WF-04 – Question Bank Publication & Assessment Setup](#35-wf-04--question-bank-publication--assessment-setup)
    - [3.6 WF-05 – Adaptive Learning Pathway](#36-wf-05--adaptive-learning-pathway)

---

# I. Record of Changes

| Date | A\*<br>M, D | In charge | Change Description |
| --- | --- | --- | --- |
| 16/11/26 | A | Hoang, An, Khoi, Quoc | Add the report structure and split the user manual into five main workflows (WF-01 ? WF-05) with one owner per workflow. |
| 17/11/26 | A | Hoang | Add the missing parts in 1. Deliverable Package and 2. Installation Guides (System Requirements, Installation Instruction). |
| 18/11/26 | A | Hoang | Add 3.1 Overview and 3.2 WF-01 Organization Onboarding with step-by-step guides. |
| 20/11/26 | A | Khoi | Add 3.3 WF-02 Role Publication Management with step-by-step guides. |
| 21/11/26 | A | An | Add 3.4 WF-03 Module & Certificate Publication Management and 3.5 WF-04 Question Bank Publication & Assessment Setup. |
| 23/11/26 | A | Quoc | Add 3.6 WF-05 Adaptive Learning Pathway with step-by-step guides. |
| 26/11/26 | M | Quoc | Update WF-05 text to current rule-based assessment, pathway recalculation and certificate evidence review. |
| 27/11/26 | M | Khoi | Update WF-02 to current role configuration, validation and publication screens. |
| 28/11/26 | M | An | Update WF-03 and WF-04 approval steps to batch review and "Mark this version reviewed". |
| 29/11/26 | M | Hoang | Replace workflow figures with horizontal swimlane diagrams and add annotated screenshots for all steps. |
| 03/12/26 | M | Hoang, An, Khoi, Quoc | Update and review a stable version before submitting the final package. |

\*A - Added M - Modified D - Deleted

---

# II. Release Package & User Guides

## 1. Deliverable Package

| No. | Deliverable Item | Description |
| --- | --- | --- |
| 1 | Project Schedule/Tracking | Sprint schedule (Report 2, Sprint 1 – Sprint 12 and closure, 07/09/2026 – 04/12/2026) and task tracking on GitHub Projects. Stored on Google Drive. |
| 2 | Project Backlog | Product backlog and sprint backlogs as GitHub Issues, grouped by feature (onboarding, administration, catalog, content, assessment, pathway, reporting, research). |
| 3 | Source Codes | GitHub repository `SEP490-Fall-2026-GFA26SE64/SEP490`, branch `main`, release v1.0. `backend/` – Java 21, Spring Boot 3.5 REST API; `frontend/` – React 19, TypeScript, Vite web client; `deploy/` and `compose.*.yml` – Docker Compose deployment; `.github/workflows/deploy.yml` – CI/CD pipeline. |
| 4 | Database Script(s) | Flyway migrations for PostgreSQL in `backend/src/main/resources/db/migration`, `db/workspace-migration` and `db/module-migration`; Neo4j catalog (Cypher) scripts in `db/neo4j`; seed data in `db/seed`; Excel demo/import templates in `Demo/`. |
| 5 | Final Report Document | Final capstone report combining Report 1 – Report 6 (Project Introduction, Project Management Plan, SRS, SDD, Test Documentation, Software User Guides). |
| 6 | Test Cases Document | Report 5 – Test Documentation: unit tests (JUnit 5, Mockito, Vitest), integration tests (Testcontainers) and system tests (Playwright) with results. |
| 7 | Defects List | Defects recorded as GitHub Issues with the `bug` label, including severity, status and fixing commit. |
| 8 | Issues List | Project issues and risks tracked in GitHub Issues and the weekly meeting minutes on Google Drive. |
| 9 | Slide | Final presentation slides and demo script for the capstone defense. |
| 10 | Deployed System | Live demo environment at `https://adaptlearn.id.vn`, deployed with Docker Compose through GitHub Actions. |

*Table 1 - Deliverable Package*

## 2. Installation Guides

### 2.1 System Requirements

**Client (end users)**

| Item | Requirement |
| --- | --- |
| Device | Desktop or laptop computer (recommended screen width ≥ 1280 px); tablets are supported by the responsive layout |
| Web browser | Latest version of Google Chrome, Microsoft Edge or Mozilla Firefox, with JavaScript and cookies enabled |
| Network | Stable Internet connection; HTTPS access to `adaptlearn.id.vn` |
| Email | A valid mailbox to receive verification, activation and password-reset emails |
| Authenticator app | Google Authenticator, Microsoft Authenticator or a compatible TOTP app (Organization Administrator only) |
| Payment | A banking app that can scan VietQR / payOS codes (Guest and Organization Administrator, for subscription payments) |

*Table 2 - Client Requirements*

**Server (installation and deployment)**

| Item | Requirement |
| --- | --- |
| Operating system | Ubuntu / Debian Linux (production server); Windows 10/11, macOS or Linux with Docker Desktop (local installation) |
| Hardware | ≥ 4 vCPU, ≥ 8 GB RAM and ≥ 30 GB free disk. The RIASEC AI service needs an additional ~5 GB RAM and 2 CPUs by default |
| Container runtime | Docker Engine with Docker Compose v2.24 or later |
| Other software | Git; Nginx and Certbot (production server, for HTTPS) |
| Network ports | Inbound TCP 80/443 (production); outbound 443 (Docker Hub, AI model registry, payOS) and 587 (SMTP) |
| External services | SMTP mail account (e.g., Gmail with an App Password), payOS merchant account (Client ID, API Key, Checksum Key), domain name with DNS `A` records |

*Table 3 - Server Requirements*

**Software components (provided as Docker images, installed automatically)**

| Component | Version | Purpose |
| --- | --- | --- |
| Backend API | Java 21, Spring Boot 3.5 | REST API, business logic, security, background workers |
| Web client | React 19, TypeScript 6, Vite 8, Tailwind CSS | User interface (English / Vietnamese) |
| PostgreSQL | 17.6 | Accounts, organizations, subscriptions, assessments, pathways (Flyway migrations) |
| Neo4j | 5.26 Community | Knowledge graph: job positions, roles, competencies, micro-skills, prerequisites, modules |
| MinIO | RELEASE.2025-04-22 | Private object storage for learning materials and certificate evidence |
| Ollama | Pinned image, model `qwen3:4b-instruct-2507-q4_K_M` | Local AI for RIASEC job-position guidance |
| Nginx / Caddy | – | HTTPS reverse proxy (server) and static web hosting (web container) |

*Table 4 - Software Components*

### 2.2 Installation Instruction

The system can be installed in two ways: **(A) local installation** for development and demonstration on one computer, or **(B) server deployment** through the CI/CD pipeline. All secrets (passwords, keys) are kept only in the private `.env` file and must never be committed to Git.

**A. Local installation with Docker Compose**

1. Install **Git** and **Docker Desktop** (Compose v2.24+). Start Docker Desktop and allocate at least 8 GB RAM to it.
2. Clone the source code:

   `git clone https://github.com/SEP490-Fall-2026-GFA26SE64/SEP490.git`

   `cd SEP490`
3. Create the configuration file by copying `.env.example` to `.env`, then fill in the values:
   - `DB_PASSWORD`, `NEO4J_PASSWORD`: database passwords (blank values use development-only defaults).
   - `REGISTRATION_ENCRYPTION_KEY`, `REGISTRATION_HMAC_KEY`: two different random keys, each generated with `openssl rand -base64 32`. Registration is disabled if they are missing.
   - `SMTP_HOST`, `SMTP_PORT=587`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`: mail account used to send verification and activation emails.
   - `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`: payOS merchant keys. For local work without real payments, set `PAYOS_ENABLED=false`; subscriptions are then provisioned without charging.
   - `PLATFORM_ADMIN_SEED_EMAIL`, `PLATFORM_ADMIN_SEED_PASSWORD` (12–128 characters): the Platform Administrator account.
   - `WORKSPACE_DEVELOPMENT_PASSWORD`: password of the demo workspace accounts.
4. (Optional, for RIASEC AI guidance) Download the local AI model once:

   `docker compose -f compose.dev.yml --profile riasec-setup run --rm riasec-model-pull`
5. Build and start the whole stack:

   `docker compose -f compose.dev.yml up --build -d`

   On the first start, the database migrations and seed jobs (catalog, question bank, demo workspace) run automatically; this takes about 5–10 minutes.
6. Create the Platform Administrator account:

   `docker compose -f compose.dev.yml run --rm --no-deps platform-seed`
7. Check that all services are running with `docker compose -f compose.dev.yml ps -a` (seed jobs show `Exited (0)`, other services are `running`/`healthy`).
8. Open the application at **http://127.0.0.1:8088**. The direct API is available at http://127.0.0.1:18080 and the Neo4j Browser at http://127.0.0.1:7474.
9. Sign in with the demo accounts `ld@workspace.dev.invalid` (L&D Manager), `expert@workspace.dev.invalid` (Expert) and `employee@workspace.dev.invalid` (Employee) using the `WORKSPACE_DEVELOPMENT_PASSWORD` value, or register a new organization from the landing page.
10. To stop the system, run `docker compose -f compose.dev.yml stop`. Do not use `down -v`, because it deletes all data volumes.

**B. Server deployment (CI/CD)**

1. Prepare an Ubuntu/Debian server that meets Table 3. Install Docker Engine, Nginx and Certbot, and create a `deploy` user that belongs to the `docker` group.
2. Point the DNS `A` records of `adaptlearn.id.vn` and `www.adaptlearn.id.vn` to the server, then issue the TLS certificate with Certbot.
3. Create `/opt/adapt-learn-graph/.env` from `deploy/.env.example`, fill in every value (database, SMTP, payOS, registration keys, `PUBLIC_URL=https://adaptlearn.id.vn`) and run `chmod 600 .env`.
4. In GitHub **Settings → Secrets and variables → Actions**, add `DOCKERHUB_USERNAME`, `DOCKERHUB_PASSWORD`, `SSH_PRIVATE_KEY`, `VPS_HOST` and `VPS_USER` (optional `VPS_PORT`, `VPS_APP_DIR`).
5. Push to the `main` branch (or run the **Deploy** workflow manually). GitHub Actions then:
   - builds the backend, frontend and MinIO images and pushes them to Docker Hub;
   - copies the Compose bundle, Neo4j scripts, seed data and Nginx site to the server over SSH;
   - runs `deploy/scripts/remote-deploy.sh`: validates `.env` and SMTP, pulls images, prepares the AI model, runs migrations and seed jobs, starts the API and web containers, reloads Nginx and registers the payOS webhook;
   - checks that `https://adaptlearn.id.vn` responds.
6. Verify the deployment with `docker compose -f compose.deploy.yml --env-file .env --env-file .env.release ps -a` and open `https://adaptlearn.id.vn`.
7. **Rollback:** re-run the workflow for an earlier commit, or on the server copy `.env.release.previous` to `.env.release` and run `docker compose ... up -d`.
8. **Backup:** back up the PostgreSQL, Neo4j, learning-asset and catalog-state Docker volumes together with the `.env` file.

## 3. User Manual

### 3.1 Overview

Adapt-Learn-Graph is a multi-tenant web platform that helps an organization develop its employees' competencies for target roles. Each organization registers and pays for its own workspace. Inside the workspace, job positions, target roles, competencies, micro-skills, prerequisites and learning modules are connected in a knowledge graph. Employees are assessed against a target role, receive an Expert-approved learning pathway, and the pathway is recalculated automatically as new assessment results arrive.

**Actors and main screens**

| Actor | Description | Main menu (sidebar) |
| --- | --- | --- |
| Guest | Visitor without an account who wants to register an organization | Landing page, Register, Sign in |
| System Administrator (Organization Administrator) | Administrator of one organization workspace | Dashboard, Departments, User Accounts, Subscription, Knowledge Graph |
| L&D Manager | Learning & Development manager of the organization | Dashboard, Employees, Job Positions, Roles, Baseline Config, Assessment Bank, Modules, Certificates |
| Domain Expert | Subject-matter expert who defines skills, content and questions | Roles, Pathway Review, Ontology, Modules, Certificates, Assessment Bank, Skill Assessment |
| Employee | Learner who develops toward a target role | Overview, Upskilling, Adaptive Pathway, My Skills |
| Platform Administrator | Operator of the whole platform (organizations, subscription plans, research benchmarks) | Organizations, Subscriptions, RQ1 · Relevance, RQ2 · Graph Latency, RQ3 · Pathway Efficiency |

*Table 5 - Actors and Main Screens*

Every signed-in user also has a header with the language switch (EN / VI), notifications, the user menu (Profile, Sign out) and a collapsible sidebar.

**Activate an account and sign in**

Users invited by the System Administrator receive an activation email. They open the link, set a password **(1)** and click **Activate account (2)**.

![Activate account](Report6_images/shots/COMMON-activate.png)

*Figure 1 - Activate an Invited Account*

To sign in, open `/login`, enter the **Email (1)** and **Password (2)**, then click **Sign in (3)**. A forgotten password can be reset with **Forgot password?**.

![Sign in](Report6_images/shots/COMMON-login.png)

*Figure 2 - Sign In*

The System Administrator account is protected by MFA: after the password, enter the six-digit **Authenticator code (1)** and click **Verify (2)**.

![Sign in with MFA](Report6_images/shots/COMMON-login-mfa.png)

*Figure 3 - Authenticator Code for the System Administrator*

**Overall workflow**

Figure 4 shows how the actors work together, from registering an organization to completing a learning pathway.

![Overall workflow](Report6_images/Report6_WF0_Overview.png)

*Figure 4 - Overall Workflow of Adapt-Learn-Graph*

**Main workflows**

The user manual is organized into five main workflows. WF-01 prepares the workspace; WF-02, WF-03 and WF-04 prepare the published roles, learning content and assessments; WF-05 uses them to deliver an adaptive learning pathway to each Employee. The screenshots use the demo organization *Brightpath Technologies Inc.* with Michael Carter (System Administrator), Sarah Mitchell (L&D Manager), David Thompson (Domain Expert) and James Wilson (Employee). Each workflow starts with a horizontal swimlane diagram: one lane per actor, steps numbered as in the guide, diamonds for decisions and return arrows for rejections. In each screenshot, the red numbered boxes show the order of the actions.

| Workflow | Name | Actor(s) | Workflow Owner |
| --- | --- | --- | --- |
| WF-01 | Organization Onboarding | Guest, System Administrator | Đặng Minh Hoàng |
| WF-02 | Role Publication Management | L&D Manager, Domain Expert | Nguyễn Anh Khôi |
| WF-03 | Module & Certificate Publication Management | Domain Expert, L&D Manager | Nguyễn Trần Việt An |
| WF-04 | Question Bank Publication & Assessment Setup | Domain Expert, L&D Manager | Nguyễn Trần Việt An |
| WF-05 | Adaptive Learning Pathway | Employee, Domain Expert | Trần An Quốc |

*Table 6 - Main Workflows*

### 3.2 WF-01 – Organization Onboarding

**Purpose:** A Guest registers a new organization, creates and secures the administrator account, chooses and pays for a subscription and opens the provisioned workspace. The System Administrator then creates the user accounts of the organization.

**Actors:** Guest, System Administrator. **Workflow owner:** Đặng Minh Hoàng.

![WF-01 Organization Onboarding](Report6_images/WF-01_Swimlane.png){landscape}

*Figure 5 - WF-01 Organization Onboarding*

**Step 01 – Enter business details (Guest)**

On the landing page, click **Register your organization (1)**.

![Landing page](Report6_images/shots/WF01-00-landing.png)

*Figure 6 - Landing Page*

In **Let's set up your business**, fill in the **Business details (1)** (business name is required; country, industry and workspace address are optional). Optionally click **Import structure** to import departments, job positions, roles and levels from the Excel template; the imported structure is summarized in **Organization structure (2)**. Click **Continue to account (3)**.

![Business details](Report6_images/shots/WF01-01-business.png)

*Figure 7 - Enter Business Details*

In the import dialog, upload the workbook with **Replace file / Upload workbook (1)**, check the counts of departments, job positions, roles and levels **(2)** and the **Structure graph (3)**, then click **Apply structure (4)**.

![Import organization structure](Report6_images/shots/WF01-01b-import-structure.png)

*Figure 8 - Import Organization Structure from Excel*

**Step 02 – Create admin account (Guest)**

Enter the **System Administrator account (1)**: full name, login email, phone number and a password of 12–128 characters, then tick the Terms of Use checkbox. Click **Create account (2)**.

![Create administrator account](Report6_images/shots/WF01-02-admin.png)

*Figure 9 - Create Administrator Account*

**Step 03 – Verify email (Guest)**

Open the mailbox, copy the six-digit code into **Email verification code (1)** and click **Verify email (2)**. Use **Send new email code** if the email has not arrived.

![Verify email](Report6_images/shots/WF01-03-verify.png)

*Figure 10 - Verify Email*

**Step 04 – Set up MFA (Guest)**

Click **Set up authenticator (1)**.

![Set up authenticator](Report6_images/shots/WF01-04a-mfa.png)

*Figure 11 - Start Authenticator Setup*

Scan the **QR code (1)** with an authenticator app (e.g., Google Authenticator), enter the generated six-digit **Authenticator code (2)** and click **Confirm authenticator (3)**.

![Confirm authenticator](Report6_images/shots/WF01-04b-mfa.png)

*Figure 12 - Scan QR Code and Confirm Authenticator*

Save the ten **recovery codes (1)** in a safe place (they are blurred in this guide) and click **I have saved my recovery codes (2)**. Then click **Continue to subscription plans**.

![Recovery codes](Report6_images/shots/WF01-04c-recovery.png)

*Figure 13 - Save Recovery Codes*

**Step 05 – Choose the subscription plan (Guest)**

Compare the plans (price, duration, number of Employee seats), choose a plan **(1)** and click **Select Starter / Growth / Enterprise (2)**.

![Choose plan](Report6_images/shots/WF01-05-plan.png)

*Figure 14 - Choose the Subscription Plan*

**Step 06 – Complete checkout (Guest)**

Review the order **(1)** and click **Create payment order (2)**. The payOS checkout opens; scan the QR code with a banking app and pay. In the local demo environment payOS is disabled, so the order is confirmed automatically ("Development bypass").

![Create payment order](Report6_images/shots/WF01-06a-order.png)

*Figure 15 - Confirm Purchase and Create Payment Order*

**Step 07 – Open the workspace (System Administrator)**

After payment, **Payment details (1)** shows the paid plan and **What happens next (2)** shows the workspace provisioning progress. When the workspace is ready, click **Enter workspace (3)**.

![Enter workspace](Report6_images/shots/WF01-07-workspace.png)

*Figure 16 - Payment Status and Enter Workspace*

**Step 08 – Create user accounts (System Administrator)**

Open **User Accounts (1)**. Click **Import Excel (2)** to add many users at once, or **Create User (3)** to add one user. The directory **(4)** lists all members and their status.

![User accounts](Report6_images/shots/WF01-08a-users.png)

*Figure 17 - User Accounts*

In **Import users from Excel**, click **Download template (.xlsx) (1)**, fill in the Users sheet, and upload it with **Choose file (2)**.

![Import users](Report6_images/shots/WF01-08b-import-users.png)

*Figure 18 - Import Users from Excel*

Check the validation summary **(1)** and the **Import preview (2)**: valid rows are imported and rows with errors are skipped (download the error report to fix them). Click **Import N valid user(s) (3)**; each user receives an activation email.

![Import preview](Report6_images/shots/WF01-08c-import-preview.png)

*Figure 19 - Validate and Import Users*

To create a single Employee, fill in the name, email and role, then assign the **Department (1)**, **Job Position (2)** and **Current Role & Level (3)**, and click **Send activation link (4)**. Employee activation uses one subscription seat.

![Create user](Report6_images/shots/WF01-08d-create-user.png)

*Figure 20 - Create a Single User*

### 3.3 WF-02 – Role Publication Management

**Purpose:** The L&D Manager chooses the target roles to develop and assigns an Expert. The Domain Expert configures the competencies, micro-skills and role requirements, then submits the role. The L&D Manager reviews it and either publishes it for Employees or returns it with a reason.

**Actors:** L&D Manager, Domain Expert. **Workflow owner:** Nguyễn Anh Khôi.

![WF-02 Role Publication Management](Report6_images/WF-02_Swimlane.png){landscape}

*Figure 21 - WF-02 Role Publication Management*

**Step 01 – Choose roles (L&D Manager)**

Open **Roles (1)**, find the target role in the catalog **(2)** (roles imported during onboarding are *Staged*; new roles can be added with **Create**) and click **Edit Role Details (3)**.

![Choose role](Report6_images/shots/WF02-01-choose-role.png)

*Figure 22 - Choose a Target Role*

**Step 02 – Assign an Expert (L&D Manager)**

In **Assigned Subject Matter Expert**, open the list **(1)** and select the Expert **(2)**.

![Assign expert](Report6_images/shots/WF02-02a-assign-expert.png)

*Figure 23 - Select the Domain Expert*

Check the selected Expert **(3)** and click **Save & Send to Expert (4)**. The role status becomes *Sent*.

![Send to expert](Report6_images/shots/WF02-02b-save.png)

*Figure 24 - Save and Send to Expert*

**Step 03 – Configure competency and micro-skill (Domain Expert)**

Open **Ontology (1)** and the **Competencies (2)** tab. Click **Import (3)** to import competencies from Excel, or **Create** to add one manually.

![Ontology](Report6_images/shots/WF02-03a-ontology.png)

*Figure 25 - Ontology – Competencies*

In the **Micro-skills** tab, import the micro-skill workbook: the preview shows the counts of micro-skills, skill mappings and prerequisites **(1)** and the provision mode of each knowledge level **(2)**. Click **Confirm & Import (3)**.

![Import micro-skills](Report6_images/shots/WF02-03b-import-microskills.png)

*Figure 26 - Import Micro-skills, Mappings and Prerequisites*

Open **Explore Graph (1)** and load the full catalog to check the competencies, micro-skills and prerequisite edges on the **canvas (2)**.

![Ontology graph](Report6_images/shots/WF02-03d-graph.png)

*Figure 27 - Explore the Ontology Graph*

**Step 04 – Configure roles (Domain Expert)**

Open **Roles (1)**, find the assigned role **(2)** and click **Edit Micro-skills (3)**.

![Expert roles](Report6_images/shots/WF02-04a-expert-roles.png)

*Figure 28 - Assigned Roles of the Expert*

Select a **role level (1)**, add the **Required Competencies (2)** and, in **Add Micro-skill Target (3)**, choose the micro-skills and their required knowledge level (Foundation, Intermediate or Advanced) and click **Assign Skill**. Repeat for every level. A configuration can also be imported in the **Import from Excel** tab.

![Configure role](Report6_images/shots/WF02-04b-configure.png)

*Figure 29 - Configure Competencies and Micro-skills per Level*

**Step 05 – Submit roles (Domain Expert)**

Open **Publication Readiness & Validation (1)** to check the coverage of levels, modules and questions, then click **Submit to L&D Manager (2)**.

![Validation and submit](Report6_images/shots/WF02-05a-validation.png)

*Figure 30 - Publication Readiness and Submit*

The role **(1)** now shows the status **Submitted (2)**.

![Submitted role](Report6_images/shots/WF02-05b-submitted.png)

*Figure 31 - Submitted Role*

**Step 06 – Review and publish/reject roles (L&D Manager)**

Open the submitted role with **View Details**. Review the **Architecture Specifications (1)** and **Publication Readiness & Validation (2)** tabs, then click **Approve & Publish (4)**, or **Return for Revision (3)** to send it back to the Expert.

![Review role](Report6_images/shots/WF02-06a-review-role.png)

*Figure 32 - Review the Submitted Role*

When returning a role, enter the **Revision Notes & Feedback (1)** and click **Confirm Return (2)**. The Expert revises the role from Step 04 and submits it again.

![Return role](Report6_images/shots/WF02-06b-return.png)

*Figure 33 - Return for Revision with a Reason*

After approval, the role **(1)** is **Published** and becomes available to Employees.

![Published role](Report6_images/shots/WF02-06c-published.png)

*Figure 34 - Published Role*

### 3.4 WF-03 – Module & Certificate Publication Management

**Purpose:** The Domain Expert creates learning modules and accepted certificates, reviews them and submits them for approval. The L&D Manager reviews the submission and either publishes it or rejects it with a reason so the Expert can revise and resubmit.

**Actors:** Domain Expert, L&D Manager. **Workflow owner:** Nguyễn Trần Việt An.

![WF-03 Module & Certificate Publication Management](Report6_images/WF-03_Swimlane.png){landscape}

*Figure 35 - WF-03 Module & Certificate Publication Management*

**Step 01 – Create module & certificate (Domain Expert)**

Open **Modules (1)**. Click **Import modules (2)** to import many modules from a ZIP package, or **Create module (3)** to write one module with its lessons.

![Modules](Report6_images/shots/WF03-01a-modules.png)

*Figure 36 - Learning Modules*

In the import dialog, download the ZIP template and bilingual instructions **(1)**, fill in `module.xlsx` and the lesson files, then upload the ZIP with **Browse files (2)**.

![Upload modules](Report6_images/shots/WF03-01b-import-upload.png)

*Figure 37 - Upload the Module Package*

For certificate-mode skills, open **Certificates (1)** → **Certificate catalog (2)** and click **Import certificates (3)** or **Create certificate (4)**.

![Certificates](Report6_images/shots/WF03-01d-certificates.png)

*Figure 38 - Certificate Catalog*

After uploading the certificate workbook and clicking **Check file**, the result **(1)** lists each certificate **(2)** with its skill, level and reference URL. Click **Review N certificates (3)**.

![Check certificates](Report6_images/shots/WF03-01e-certificate-check.png)

*Figure 39 - Check the Certificate Import*

**Step 02 – Review module & certificate (Domain Expert)**

Review the import summary **(1)** (new, existing, duplicates, invalid), open **View as learner (2)** to preview a module, then click **Continue import (3)**.

![Review modules](Report6_images/shots/WF03-02-review.png)

*Figure 40 - Review the Module Import*

**Step 03 – Submit module & certificate (Domain Expert)**

Confirm the batch **(1)** and click **Confirm & submit for review (2)**. The modules are created and sent to the L&D Manager.

![Submit modules](Report6_images/shots/WF03-03-submit.png)

*Figure 41 - Confirm and Submit Modules for Review*

For certificates, tick the review confirmation **(1)** and click **Confirm & Submit (2)**.

![Submit certificates](Report6_images/shots/WF03-03b-certificate-submit.png)

*Figure 42 - Submit Certificates for Review*

**Step 04 – Review module & certificate (L&D Manager)**

Open **Modules (1)**. Submitted modules **(2)** have the status *Submitted*. Click **View module (3)** to review a module, or **Batch approve (4)** to review many modules at once.

![L&D modules](Report6_images/shots/WF03-04a-ld-modules.png)

*Figure 43 - Submitted Modules (L&D Manager)*

The module view shows the **Module information (1)**, a **View as learner (2)** preview and the **Learning content (3)**.

![Review module](Report6_images/shots/WF03-04b-review-module.png)

*Figure 44 - Review a Module*

Submitted certificates are reviewed in **Certificates (1)** → **Batch review (2)**.

![L&D certificates](Report6_images/shots/WF03-04c-ld-certificates.png)

*Figure 45 - Submitted Certificates (L&D Manager)*

**Step 05 – Approve / Reject (L&D Manager)**

In the batch review dialog, open **View details (1)** to check an item, tick **I have reviewed… (2)** and click **Approve all listed (3)**. Items that are not acceptable are returned to the Expert with a reason instead.

![Batch approve](Report6_images/shots/WF03-05-batch-approve.png)

*Figure 46 - Batch Review and Approve*

**Step 06 – Publish module & certificate (L&D Manager)**

Approved items are published: **Pending review (1)** returns to 0 and the modules **(2)** become available for pathways.

![Published modules](Report6_images/shots/WF03-06-published.png)

*Figure 47 - Published Modules*

**Step 07 – Revise from feedback (Domain Expert)**

If an item is rejected, the Expert opens it from **Modules** or **Certificates**, reads the reason, updates the content and submits it again (back to Step 03).

### 3.5 WF-04 – Question Bank Publication & Assessment Setup

**Purpose:** The Domain Expert builds the question bank and submits it for review. The L&D Manager approves and publishes the questions and configures the baseline assessment rules; the Domain Expert configures the skill assessment rules. Rejected questions are revised and resubmitted.

**Actors:** Domain Expert, L&D Manager. **Workflow owner:** Nguyễn Trần Việt An.

![WF-04 Question Bank Publication & Assessment Setup](Report6_images/WF-04_Swimlane.png){landscape}

*Figure 48 - WF-04 Question Bank Publication & Assessment Setup*

**Step 01 – Create question bank (Domain Expert)**

Open **Assessment Bank (1)**. Click **Import questions (2)** to import from Excel, or **Create question (3)** to write a question manually.

![Assessment bank](Report6_images/shots/WF04-01a-bank.png)

*Figure 49 - Assessment Bank*

Download the **Excel template (1)** (bilingual, with built-in instructions and the skill catalog), fill in the Questions sheet and upload it with **Browse files (2)**.

![Upload questions](Report6_images/shots/WF04-01b-import-upload.png)

*Figure 50 - Upload the Question Workbook*

**Step 02 – Validate & preview questions (Domain Expert)**

Check the validation summary **(1)** (new, existing, duplicates, invalid) and the question list **(2)**; use **View as test taker (3)** to preview a question. Click **Continue to confirmation (4)**.

![Validate questions](Report6_images/shots/WF04-02-validate.png)

*Figure 51 - Validate and Preview Questions*

**Step 03 – Submit for review (Domain Expert)**

Click **Confirm & submit for review (2)** (or **Confirm import (1)** to keep the questions as drafts).

![Submit questions](Report6_images/shots/WF04-03-submit.png)

*Figure 52 - Submit Questions for Review*

**Step 04 – Approve / Reject questions (L&D Manager)**

Open **Assessment Bank (1)**. Click a submitted question **(2)** to review it, or **Batch review (3)** to review many questions.

![L&D question bank](Report6_images/shots/WF04-04a-ld-bank.png)

*Figure 53 - Submitted Questions (L&D Manager)*

In **Question details**, check the **Question content (1)** (options, correct answer, explanation), click **Mark this version reviewed (2)** and then **Approve & publish (3)**, or **Return with reason (4)** to reject it.

![Question review](Report6_images/shots/WF04-04b-question-review.png)

*Figure 54 - Review a Single Question*

**Step 05 – Publish questions (L&D Manager)**

In **Batch review & approve**, filter by skill, expert or level **(1)**, check the selection **(2)**, use **Preview (3)** when needed and click **Confirm reviewed & approve (4)**.

![Batch approve questions](Report6_images/shots/WF04-05-batch-approve.png)

*Figure 55 - Batch Review and Approve Questions*

The approved questions are published **(1)** and listed with the *Published* status **(2)**.

![Published questions](Report6_images/shots/WF04-05b-published.png)

*Figure 56 - Published Questions*

**Step 06 – Configure Baseline rules (L&D Manager)**

Open **Baseline Config (1)**, find the role **(2)** and click **Configure (3)**.

![Baseline list](Report6_images/shots/WF04-06a-baseline-list.png)

*Figure 57 - Baseline Configurations*

In **Questions**, set the number of questions per skill and the number of correct answers to pass for each knowledge level **(1)** and click **Next (2)**.

![Baseline questions](Report6_images/shots/WF04-06b-baseline-questions.png)

*Figure 58 - Baseline – Questions per Knowledge Level*

In **Time & retakes**, set the seconds per question, retake wait and maximum attempts **(1)** and click **Next (2)**.

![Baseline time](Report6_images/shots/WF04-06c-baseline-time.png)

*Figure 59 - Baseline – Time and Retakes*

In **Review (1)**, check the configuration and click **Save & Activate (2)**. Employees can now take the baseline for this role.

![Baseline activate](Report6_images/shots/WF04-06d-baseline-activate.png)

*Figure 60 - Baseline – Review and Activate*

**Step 07 – Configure Skill Assessment (Domain Expert)**

Open **Skill Assessment (1)** and click **Create configuration (2)**.

![Skill assessment](Report6_images/shots/WF04-07a-skill-assessment.png)

*Figure 61 - Skill Assessment Configurations*

Enter the **configuration name (1)** and, for each knowledge level and for prerequisites **(2)**, the questions per skill, correct answers to pass and mandatory questions. Click **Continue (3)**.

![Skill assessment questions](Report6_images/shots/WF04-07b-skill-questions.png)

*Figure 62 - Skill Assessment – Questions*

Set the **time and retake rules (1)** and click **Continue (2)**.

![Skill assessment time](Report6_images/shots/WF04-07c-skill-time.png)

*Figure 63 - Skill Assessment – Time and Retakes*

In **Review (1)**, click **Save & activate (2)**. The configuration applies to all skills.

![Skill assessment activate](Report6_images/shots/WF04-07d-skill-activate.png)

*Figure 64 - Skill Assessment – Review and Activate*

**Step 08 – Revise from feedback (Domain Expert)**

Questions returned with a reason appear in the Expert's **Assessment Bank** with the reviewer's feedback. The Expert edits them and submits them again (back to Step 03).

### 3.6 WF-05 – Adaptive Learning Pathway

**Purpose:** The Employee chooses a target role, takes the baseline assessment and requests a pathway. The Domain Expert reviews and approves it. The Employee then completes modules or obtains certificates, takes skill assessments or submits certificates, and the pathway is recalculated until it is completed.

**Actors:** Employee, Domain Expert. **Workflow owner:** Trần An Quốc.

![WF-05 Adaptive Learning Pathway](Report6_images/WF-05_Swimlane.png){landscape}

*Figure 65 - WF-05 Adaptive Learning Pathway*

**Step 01 – Choose a target role (Employee)**

Open **Upskilling (1)** → **Roles (2)**, find the published role **(3)** and click **Choose Role (4)**. (Employees can first take the RIASEC interest assessment in **Overview → RIASEC** to get AI suggestions for suitable job positions.)

![Choose role](Report6_images/shots/WF05-01a-roles.png)

*Figure 66 - Published Roles*

Select the **role level (1)** to develop toward and click **Confirm (2)**.

![Choose level](Report6_images/shots/WF05-01b-choose-level.png)

*Figure 67 - Choose the Target Role Level*

**Step 02 – Take the baseline assessment (Employee)**

The **Target Role (1)** is now set. Click **Take required baseline (2)**.

![Target role selected](Report6_images/shots/WF05-02a-target-role.png)

*Figure 68 - Target Role Selected*

Answer each **question (1)**, move between questions with the **Quiz navigation (2)** while watching the **Time remaining (3)**, then click **Submit assessment (4)**.

![Baseline assessment](Report6_images/shots/WF05-02b-baseline.png)

*Figure 69 - Baseline Assessment*

Click **Confirm submission (1)**. Answers cannot be changed after submission.

![Confirm submission](Report6_images/shots/WF05-02c-submit-confirm.png)

*Figure 70 - Confirm Submission*

The result **(1)** shows, for each skill and required knowledge level **(2)**, whether it is passed. Click **Request pathway (3)**.

![Baseline result](Report6_images/shots/WF05-02d-result.png)

*Figure 71 - Baseline Result*

**Step 03 – Send a pathway request (Employee)**

Review the **required learning (1)** (skills and levels not yet met) and click **Send request (2)**.

![Request pathway](Report6_images/shots/WF05-03-request.png)

*Figure 72 - Send a Pathway Request*

**Step 04 – Review and approve or disapprove the pathway (Domain Expert)**

Open **Pathway Review (1)**, find the request **(2)** and click **Review (3)**.

![Pathway review queue](Report6_images/shots/WF05-04a-queue.png)

*Figure 73 - Pathway Review Queue*

In the **Pathway graph (1)**, include or exclude modules and reorder skills; **Related modules (2)** lists other eligible modules. Click **Check (3)** to validate, then **Approve (5)**, or **Reject pathway (4)**.

![Review pathway](Report6_images/shots/WF05-04b-review.png)

*Figure 74 - Review the Initial Pathway*

To reject, enter the **reason (1)** and click **Reject pathway (2)**; the Employee sees the reason and can send a new request (back to Step 03).

![Reject pathway](Report6_images/shots/WF05-04c-reject.png)

*Figure 75 - Reject the Pathway with a Reason*

To approve, check the **learning plan (1)** and click **Approve (2)**. The pathway becomes available to the Employee.

![Approve pathway](Report6_images/shots/WF05-04d-approve.png)

*Figure 76 - Approve the Pathway*

**Step 05 – Complete a module or obtain a certificate (Employee)**

Open **Adaptive Pathway**. The **Adaptive Timeline (1)** lists all requirements and their status; select a **skill requirement (2)** and click its **module (3)**.

![Adaptive pathway](Report6_images/shots/WF05-05a-pathway.png)

*Figure 77 - Adaptive Pathway*

The module details show the related requirement; click **Open module (2)**.

![Module details](Report6_images/shots/WF05-05b-module-details.png)

*Figure 78 - Module Details*

In the reader, choose a lesson in **Course content (1)**, read the **lesson (2)** and follow the **progress (3)**.

![Module reader](Report6_images/shots/WF05-05c-reader.png)

*Figure 79 - Learning Module Reader*

At the end of each lesson click **Mark as completed (4)** and **Next lesson (5)** until all lessons are completed.

![Complete lesson](Report6_images/shots/WF05-05d-reader-complete.png)

*Figure 80 - Complete Lessons*

**Step 06 – Take a skill assessment or submit a certificate (Employee)**

When **learning is completed (1)**, click **Take Skill Assessment (2)** in the module details.

![Take skill assessment](Report6_images/shots/WF05-06a-take-skill.png)

*Figure 81 - Start the Skill Assessment*

Answer the **questions (1)** (questions marked * are mandatory), use the **Quiz navigation (2)** and click **Submit assessment (3)**.

![Skill assessment](Report6_images/shots/WF05-06b-skill-assessment.png)

*Figure 82 - Skill Assessment*

The result shows each skill and knowledge level **(2)**. If the required level is passed, the requirement is met; click **Back to pathway (3)**.

![Skill assessment result](Report6_images/shots/WF05-06c-skill-result.png)

*Figure 83 - Skill Assessment Result*

If the assessment reveals missing foundations, the system **recalculates the pathway**: new requirements are added to the **Adaptive Timeline (1)**, for example a **certificate requirement (2)**, while requirements already met **(3)** are kept.

![Recalculated pathway](Report6_images/shots/WF05-05e-recalculated.png)

*Figure 84 - Recalculated Pathway*

For a certificate requirement, open it, choose **File (1)** (or Link), attach the **evidence (2)** and click **Submit evidence (3)**. The submission then waits for the Expert's review (*Pending review*).

![Submit certificate](Report6_images/shots/WF05-06d-certificate-submit.png)

*Figure 85 - Submit Certificate Evidence*

**Step 07 – Review and approve the certificate (Domain Expert)**

Open **Certificates (1)** → **Evidence review (2)**, find the submission **(3)** and click **Review (4)**.

![Evidence review list](Report6_images/shots/WF05-07a-evidence-list.png)

*Figure 86 - Pending Certificate Evidence*

Download and check the **evidence (1)**. Click **Approve evidence (4)**, or enter a **reason (2)** and click **Reject evidence (3)** so the Employee can submit new evidence.

![Review evidence](Report6_images/shots/WF05-07b-review-evidence.png)

*Figure 87 - Review Certificate Evidence*

**Step 08 – Complete the pathway (Employee)**

After every passed assessment or approved certificate, the system updates the Employee's mastery and recalculates the remaining pathway. When all requirements are met, the pathway is **Completed (1)** and the **Adaptive Timeline (2)** shows all requirements met.

![Pathway completed](Report6_images/shots/WF05-08a-completed.png)

*Figure 88 - Completed Pathway*

The Employee can see the achieved skills and levels **(2)** in **My Skills (1)**. The L&D Manager can follow the same progress in **Dashboard** and **Employees**.

![My skills](Report6_images/shots/WF05-08b-my-skills.png)

*Figure 89 - My Skills*

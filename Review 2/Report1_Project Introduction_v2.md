**CAPSTONE PROJECT REPORT**

**Report 1 – Project Introduction**

**Knowledge Graph-Based Adaptive Learning and Competency Intelligence Platform (Adapt-Learn-Graph)**

– November 2026 –

---

**Table of Contents**

- [I. Record of Changes](#i-record-of-changes)
- [II. Project Introduction](#ii-project-introduction)
  - [1. Overview](#1-overview)
    - [1.1 Project Information](#11-project-information)
    - [1.2 Project Team](#12-project-team)
  - [2. Product Background](#2-product-background)
  - [3. Existing Systems](#3-existing-systems)
    - [3.1 Degreed](#31-degreed)
    - [3.2 Docebo](#32-docebo)
  - [4. Business Opportunity](#4-business-opportunity)
  - [5. Software Product Vision](#5-software-product-vision)
  - [6. Project Scope \& Limitations](#6-project-scope--limitations)
    - [6.1 Major Features](#61-major-features)
      - [6.1.1 Guest (Unauthenticated User)](#611-guest-unauthenticated-user)
      - [6.1.2 Platform Administrator](#612-platform-administrator)
      - [6.1.3 Organization Administrator](#613-organization-administrator)
      - [6.1.4 L\&D Manager](#614-ld-manager)
      - [6.1.5 Expert](#615-expert)
      - [6.1.6 Employee](#616-employee)
      - [6.1.7 Common Functions (All Authenticated Users)](#617-common-functions-all-authenticated-users)
    - [6.2 Limitations \& Exclusions](#62-limitations--exclusions)

---

# I. Record of Changes

| Date | A\*M, D | In charge | Change Description |
| --- | --- | --- | --- |
| 01/11/2026 | A | Đặng Minh Hoàng | Created the first English version of Report 1 based on the capstone project registration (Version 2). |
| 19/11/2026 | M | Đặng Minh Hoàng | Aligned the knowledge-graph description and major features with the current Neo4j catalog model and the RIASEC guidance flow. |
| 29/11/2026 | M | Đặng Minh Hoàng | Restructured the report to follow the Report 1 template: concise background, existing-system comparison, business opportunity, vision statement, and per-actor major features (FE) and limitations (LI). |

\*A - Added, M - Modified, D - Deleted

---

# II. Project Introduction

## 1. Overview

### 1.1 Project Information

- **Project name:** Knowledge Graph-Based Adaptive Learning and Competency Intelligence Platform
- **Vietnamese name:** Nền tảng học tập thích ứng và phát triển năng lực cá nhân dựa trên biểu đồ tri thức
- **Project code:** FA26SE267 (product abbreviation: Adapt-Learn-Graph)
- **Group name:** GFA26SE64
- **Software type:** Web application (subscription-based, multi-tenant SaaS)

### 1.2 Project Team

| Full Name | Role | Email | Mobile |
| --- | --- | --- | --- |
| Hoàng Thu Hà | Lecturer (Supervisor) | haht43@fpt.edu.vn | N/A |
| Đặng Minh Hoàng | Leader | Hoangsusp@gmail.com | 0979091813 |
| Nguyễn Trần Việt An | Member | AnNTVSE184889@fpt.edu.vn | 0774477767 |
| Nguyễn Anh Khôi | Member | khoinguyenanh205@gmail.com | 0909642416 |
| Trần An Quốc | Member | QuocTASE182280@fpt.edu.vn | 0357557029 |

*Table 1 - Project Team*

## 2. Product Background

Technology, tools and job responsibilities change quickly, especially in software engineering. Organizations therefore need to keep developing their employees toward the roles they will hold next, not only the roles they hold today. Most companies handle this through their Learning and Development (L&D) team, which buys or builds courses and assigns them to employees.

In practice, corporate training is often organized as a fixed course sequence that is the same for everyone in a role. This creates several problems:

**For employees:**

- Two employees preparing for the same role receive the same training, even if one already knows half of the topics and the other lacks basic foundations.
- Employees repeat material they already know, while the topics they actually struggle with receive too little attention.
- Employees cannot clearly see what a target role requires, what they have already demonstrated, and what they should learn next.
- Advanced material may be recommended before the prerequisite knowledge is in place, which makes learning harder to follow.

**For L&D Managers and Experts:**

- Assessment results and learning decisions are disconnected: a test can reveal a weakness, but someone must still manually decide which course addresses it.
- Role requirements, skills, learning materials and questions are kept in separate spreadsheets and documents, so they are hard to keep consistent and up to date.
- Course attendance and completion records do not explain real progress toward a role, so managers lack a consolidated development picture and a basis for discussing training investment (ROI).

**For organizations adopting a training platform:**

- Enterprise learning platforms are broad and complex to configure, while smaller organizations need a focused, affordable workspace they can set up by themselves.

The project idea was proposed by the capstone team under the supervision of lecturer Hoàng Thu Hà and registered as topic FA26SE267. The target customers are organizations that develop their workforce internally (initially software engineering teams); the day-to-day users are organization administrators, L&D Managers, subject-matter Experts and Employees. Adapt-Learn-Graph responds to the problems above by modeling each organization's roles, competencies, micro-skills, prerequisites and learning modules as a knowledge graph, assessing what each employee can already demonstrate, and generating a personalized learning pathway that is reviewed by an Expert and updated as new assessment results arrive.

## 3. Existing Systems

### 3.1 Degreed

**Link:** https://degreed.com

**Actors:** Learner (Employee), L&D Administrator, Manager, Skills/Content Administrator

**Features:**

- Learning experience platform that aggregates formal and informal learning content
- Personalized learning recommendations based on role, skills, interests and history
- Skill plans and learning pathways for onboarding, upskilling and reskilling
- Skills+ framework: customizable skill definitions and proficiency levels
- Skill and learning analytics dashboards
- Integrations with HR, LMS and content providers

**Pros:**

- Strong skills-based approach instead of pure course completion
- Large content ecosystem and many enterprise integrations
- Organizations can customize their own skill framework and proficiency descriptions

**Cons:**

- Enterprise-oriented pricing and setup effort, not suitable for small or mid-size organizations
- Recommendation logic is a "black box"; prerequisite order between skills is not explicitly visible to learners
- No built-in, Expert-reviewed pathway that is automatically recalculated after each assessment
- Relies heavily on external content rather than organization-owned modules and question banks

### 3.2 Docebo

**Link:** https://www.docebo.com

**Actors:** Learner, Learning Administrator, Manager, Content Creator, External Partner/Customer

**Features:**

- Learning Management System (LMS) with courses, learning plans and certifications
- Skills intelligence and skill-gap analysis
- Assessments, quizzes and compliance tracking
- AI-assisted recommendations, learner assistant and content creation
- Analytics linking learning activity with business metrics
- Multi-audience learning (employees, partners, customers)

**Pros:**

- Mature, feature-rich LMS with strong administration and reporting
- Connects learning data with business outcomes
- Supports large organizations and many audiences

**Cons:**

- Broad and complex; much of the feature set exceeds the needs of a focused internal development program
- High subscription cost for smaller organizations
- Learning plans are mainly configured manually; pathways are not driven by a graph of skill prerequisites and per-employee evidence
- Career-interest guidance (e.g., RIASEC) is not part of the core development workflow

## 4. Business Opportunity

Demand for continuous upskilling is growing as digital transformation changes the skills required in almost every role. Platforms such as Degreed and Docebo show that skills-based and personalized learning already has a market, but they mainly target large enterprises with high cost, long configuration time and broad, generic feature sets.

**Market gap analysis:**

- **Fixed learning paths:** Many organizations still assign the same course list to everyone in a role, wasting time on known topics and missing real gaps.
- **Weak link between assessment and learning:** Test results rarely drive the next learning step automatically; the decision remains manual.
- **No explicit prerequisite structure:** Existing tools rarely model "skill A must be learned before skill B" at a specific knowledge level, so learning order is unclear.
- **Lack of human control over AI recommendations:** Organizations want subject-matter Experts to review recommended pathways before employees follow them.
- **High barrier to adoption:** Smaller organizations need a self-service way to register, pay for a subscription, and set up their workspace, roles and content quickly (for example from Excel templates).
- **Limited development visibility:** L&D Managers lack a single view of employee competency gaps, progress and training cost/benefit by department and job position.

**Opportunity:** Adapt-Learn-Graph targets this gap with a focused, affordable, self-service web platform that makes one development cycle visible and manageable:

**Define target role → assess current competencies → identify gaps → generate pathway → Expert review → learn and assess → recalculate remaining pathway.**

By representing each organization's catalog (Department, Job Position, Target Role, Level, Competency, Micro-skill, Learning Module, Certificate) as a Neo4j knowledge graph, the platform enables organizations to:

- Personalize training to each employee's real competency gaps instead of fixed course lists
- Avoid re-learning content already demonstrated and follow the correct prerequisite order
- Keep Experts and L&D Managers in control of role definitions, content quality and initial pathways
- Help employees explore suitable job positions through RIASEC interest assessment and local AI guidance
- Onboard quickly through self-registration, payOS subscription payment and Excel-based data import
- Monitor employee and department development and training ROI from one dashboard

## 5. Software Product Vision

For organizations that need to develop their employees toward clearly defined roles, **Adapt-Learn-Graph** is a subscription-based web platform that connects role requirements, assessment evidence and learning content in a private organizational workspace built on a competency knowledge graph. It shows each employee what a target role requires, what they can already demonstrate, and what they should learn next, then generates a personalized, prerequisite-aware learning pathway that an Expert reviews and the system adapts as new assessment results arrive.

Unlike traditional learning platforms such as Degreed or Docebo, which are broad, costly and rely mainly on fixed or manually configured learning plans, Adapt-Learn-Graph delivers a focused, self-service and affordable solution in which every learning recommendation is traceable to an organization-defined role, an assessed skill gap and an explicit prerequisite relationship.

**Key differentiators:**

- **Knowledge-graph catalog:** Roles, levels, competencies, micro-skills, prerequisites, modules and certificates are linked in one organization-scoped graph (Neo4j).
- **Adaptive, explainable pathways:** Pathways are generated from baseline results and recalculated after each skill assessment, while preserving completed work and history.
- **Human in the loop:** Experts review initial pathways and content; L&D Managers approve role publication and learning offerings.
- **Career-interest guidance:** A 60-item RIASEC assessment with local AI (Ollama) suggests suitable job positions without deciding on the employee's behalf.
- **Self-service SaaS onboarding:** Organization registration, payOS payment, automatic workspace provisioning and Employee-seat control.
- **Bilingual interface:** English and Vietnamese user interface.

## 6. Project Scope & Limitations

### 6.1 Major Features

Adapt-Learn-Graph is a web application serving six human actors: **Guest**, **Platform Administrator**, **Organization Administrator** (System Administrator of a workspace), **L&D Manager**, **Expert** and **Employee**. Automated system services (authentication, payment processing, workspace provisioning, assessment scoring, pathway generation, email notification and activity logging) support these actors. The initial demonstration domain is Software Engineering (Java Backend).

#### 6.1.1 Guest (Unauthenticated User)

**FE-01: Public Information Access**

- View the landing page and product introduction
- View available subscription plans, pricing and Employee-seat limits

**FE-02: Organization Registration**

- Register a new organization and its administrator account
- Verify the administrator email address
- Import the initial organization structure (departments, job positions, target roles, levels) from an Excel template
- Resume an incomplete registration

**FE-03: Subscription Purchase**

- Select a subscription plan
- Pay online through payOS checkout
- View the payment result and retry an unsuccessful payment

**FE-04: Onboarding Tracking**

- Track payment and workspace provisioning status
- Enter the provisioned organization workspace

**FE-05: Account Access**

- Sign in to an existing account
- Activate an invited member account through the email link
- Request a password reset and set a new password

#### 6.1.2 Platform Administrator

**FE-01: Organization Management**

- View all registered organizations and their workspace status
- View organization details, subscription and seat usage
- Suspend or reactivate an organization workspace

**FE-02: Subscription Plan Configuration**

- View existing subscription plans
- Update plan information (price, duration, Employee-seat limit, status)

**FE-03: Learning Upload Settings**

- Configure platform-wide limits for learning-material uploads (file types and sizes)

**FE-04: Platform Activity Monitoring**

- View platform activity records (registrations, payments, workspace events)
- Search and filter activity by organization, type and time

**FE-05: Research Benchmark Tools**

- Run the RQ1 benchmark: compare Graph-Traversal and Content-Based Filtering recommendations (Hit Rate@5, Precision@5, Recall@5, nDCG@5) against Expert-labeled profiles
- Run the RQ2 benchmark: measure Neo4j multi-hop path-query latency as the ontology grows
- Run the RQ3 benchmark: compare adaptive and static pathways using simulated learners
- Export benchmark results

#### 6.1.3 Organization Administrator

**FE-01: Administration Dashboard**

- View workspace overview: users by role, active Employee seats, subscription status

**FE-02: User Account Management**

- Create and invite user accounts (L&D Manager, Expert, Employee)
- Assign one effective role per account and change it
- Activate or deactivate memberships (last administrator is protected)
- Bulk import users from an Excel template and download an error report
- Search and filter users

**FE-03: Department Management**

- Create, view and update departments
- Activate or deactivate departments

**FE-04: Organization Settings**

- View and update the organization profile and contact details
- Configure workspace settings

**FE-05: Organization Subscription Management**

- View the current plan, paid period and payment history
- View allocated and used Employee seats
- Renew the subscription or purchase additional Employee seats through payOS

**FE-06: Knowledge Graph View**

- Visualize the organization's competency knowledge graph (departments, job positions, roles, levels, competencies, micro-skills, modules, certificates)

**FE-07: Workspace Activity Monitoring**

- View administrative and security-relevant activity within the organization

#### 6.1.4 L&D Manager

**FE-01: Development Dashboard**

- View key development indicators (employees in pathways, gaps, completion, assessment outcomes)
- View training ROI summaries based on recorded training costs and monetary benefits
- Filter by department, job position and reporting period

**FE-02: Job Position Management**

- Create and update job positions within departments
- Define the RIASEC interest profile (six scores 0–40) of each job position
- Assign Experts responsible for job positions and their content

**FE-03: Target Role Management**

- Create target roles with levels for a job position
- Manage role versions (v1.0, v1.1, …) and stage roles for staffing
- Assign Experts to configure role competency requirements
- Review submitted role configurations; publish, unpublish, or return them for revision with feedback

**FE-04: Baseline Assessment Configuration**

- Configure baseline assessment coverage, question rules, timing and retake policy per Target Role and Level
- Activate or deactivate baseline configurations

**FE-05: Learning Offering Approval**

- Review learning modules and content packages submitted by Experts
- Review certificate definitions and the question bank
- Approve or return submissions for revision with feedback

**FE-06: Employee Development Monitoring**

- View the list of employees with their target role, level and pathway status
- View an employee's competency profile, skill gaps, assessment results and learning progress

#### 6.1.5 Expert

**FE-01: Assigned Role Configuration**

- View target roles assigned to the Expert
- Configure competencies and micro-skills required for each level with required knowledge levels (Foundation, Intermediate, Advanced)
- Import a role configuration from an Excel template
- Submit the completed role configuration to the L&D Manager

**FE-02: Competency Ontology Management**

- Create, update and deactivate competencies and micro-skills
- Set the provision mode of each micro-skill knowledge level (learning module only or certificate only)
- Define directed prerequisites between micro-skill knowledge levels
- View the ontology as a graph

**FE-03: Learning Module & Content Management**

- Create learning modules, each teaching one micro-skill at one knowledge level and skill version
- Upload and order learning materials (documents, text, files)
- Preview module content as a learner
- Submit modules and content for L&D Manager approval

**FE-04: Certificate Management**

- Define accepted certificates for certificate-only skills
- Review certificate evidence submitted by Employees

**FE-05: Assessment Bank Management**

- Create and edit questions by micro-skill and knowledge level
- Import questions from an Excel template with preview, duplicate detection and validation
- Submit questions for review

**FE-06: Skill Assessment Configuration**

- Configure skill assessment rules per micro-skill and knowledge level (question count, timing, pass rule, retake wait), shared across equivalent modules

**FE-07: Learning Pathway Review**

- View pathways waiting for review for assigned roles
- Include, exclude or reorder suggested modules
- Approve the initial pathway for the Employee

#### 6.1.6 Employee

**FE-01: Employee Overview**

- View the current competency profile and skill gaps against the selected target role
- View pathway status and recent learning activity

**FE-02: RIASEC Interest Assessment**

- Complete the 60-item RIASEC assessment with autosave and resume
- View the six interest scores (0–40) and assessment history
- Remove, recover or permanently delete past results

**FE-03: Target Role Guidance & Selection**

- View up to three AI-suggested job positions with explanations based on RIASEC scores
- Browse published target roles and their levels
- Select a target role and level for development

**FE-04: Baseline Assessment**

- Take the timed baseline assessment for the selected role and level
- View baseline results by skill

**FE-05: Adaptive Learning Pathway**

- View the Expert-approved pathway grouped by skill requirements
- Choose among equivalent module alternatives
- See the pathway automatically recalculated after new assessment results

**FE-06: Learning & Skill Assessment**

- Read learning module materials and track module progress
- Take skill assessments after learning
- Submit certificate evidence for certificate-only skills

**FE-07: Independent Skill Learning (Upskilling)**

- Browse the skills catalog
- Learn an individual skill outside the pathway

**FE-08: Progress Tracking**

- View my skills and achieved mastery
- View completed modules, assessment history and pathway progress

**FE-09: Profile Management**

- View and update personal profile information
- Change password

#### 6.1.7 Common Functions (All Authenticated Users)

**FE-01: Notifications**

- Receive email notifications (account activation, verification, payment, workflow submissions and approvals)

**FE-02: Language & Session**

- Switch the interface between English and Vietnamese
- Sign out

### 6.2 Limitations & Exclusions

- **LI-01: Limited payment gateway:** Subscription payment only supports payOS; refunds and subscription cancellation are not supported.
- **LI-02: Limited demonstration domain:** The platform is demonstrated with Software Engineering (Java Backend) competencies and sample organizations; it does not provide ready-made catalogs for other industries.
- **LI-03: Sample content only:** Learning modules, materials and questions are representative demo data, not a complete production course library.
- **LI-04: No video streaming or SCORM:** The system does not provide dedicated video-streaming infrastructure or SCORM/xAPI interoperability with other LMSs.
- **LI-05: No AI content generation:** AI is used only for RIASEC job-position guidance; generating courses, materials or questions with generative AI is out of scope. Local AI (Ollama) explanations are generated in English, and their quality is not formally validated.
- **LI-06: Assessment is not certification:** Competency profiles are estimates based on configured assessments and evidence; they are not professional certifications or proof of on-the-job performance. RIASEC results describe interests, not ability, and do not make employment or promotion decisions.
- **LI-07: Recommendation quality depends on the organization's data:** Pathways can only use the roles, skills, prerequisites and modules that the organization has defined; incomplete or poor-quality catalogs reduce pathway usefulness.
- **LI-08: ROI depends on entered data:** ROI reports use training costs and monetary benefits recorded by users; the system does not prove that training caused a business improvement.
- **LI-09: Evaluation uses synthetic data:** Research evaluation (RQ1–RQ3) uses curated/synthetic data, Expert-labeled profiles and simulated learners, not real long-term learner outcomes.
- **LI-10: No external integrations:** Integration with external HR systems, commercial content catalogs or other learning platforms is not included.
- **LI-11: Web only:** The product is delivered as a responsive web application; native mobile applications are not included.
- **LI-12: Demonstration, not production:** The system is deployed for capstone demonstration with Docker; large-scale production operation, high availability and formal security certification are out of scope.

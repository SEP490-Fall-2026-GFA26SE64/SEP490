---
title: "Evaluating a Knowledge Graph-Based Adaptive Learning Pathway System for Workforce Competency Development: Recommendation Agreement, Query Latency and Simulated Adaptation"
short-title: "KG-Based Adaptive Learning Pathways for Workforce Development"
authors: "[Author 1], [Author 2], [Author 3], [Author 4] — [Supervisor]"
affiliation: "FPT University, Vietnam"
project: "SEP490 · FA26SE267 · Adapt-Learn-Graph"
status: "Draft v0.1 · 12 December 2026 · pilot results, independent expert review pending"
paper-type: "Applied system paper with empirical evaluation (design science, artifact evaluation)"
target-template: "TBD — Springer LNCS / IEEE conference / ACM sigconf / CEUR (see Appendix B)"
---

# Evaluating a Knowledge Graph-Based Adaptive Learning Pathway System for Workforce Competency Development

**[Author 1]¹, [Author 2]¹, [Author 3]¹, [Author 4]¹, [Supervisor]¹**

¹ FPT University, Vietnam · `{author1, ...}@fpt.edu.vn`

> **Draft status.** All three experiments are pilot runs. The 72-module catalog, the RQ1 reference shortlist, the prerequisite relations and the RQ3 learner simulator have not yet been reviewed by an independent domain expert. Numbers in this draft are taken from the evidence folders [evidence-rq1](evidence-rq1/README.md), [evidence-rq2](evidence-rq2/README.md) and [evidence-rq3](evidence-rq3/README.md).

## Abstract

Workforce learning platforms must pick modules that close an employee's gaps against a target role and revise the plan when assessments reveal missing prerequisites. We evaluate Adapt-Learn-Graph, an implemented system that encodes role requirements, skills, modules and prerequisites in a Neo4j competency graph and recalculates pathways from rule-based assessment evidence. Three experiments use synthetic Application Developer data. On 50 held-out profiles, structured graph matching placed a module from a two-expert consensus shortlist in its top five for 96% of profiles, versus 82% for a TF–IDF baseline (paired +14 points, 95% CI [+6, +24]). On the 8-layer, 9-relationship competency ontology (1,000 balanced 3–5-hop queries per scale after 50 warm-ups), Neo4j 5.26.34 achieved mean / P50 / P95 latencies of 4.74 / 4.65 / 6.42 ms at 1,000 nodes (6,100 relationships) and 6.10 / 6.14 / 9.32 ms at 10,000 nodes (511,000 relationships), outperforming an indexed PostgreSQL 17.6 `WITH RECURSIVE` baseline (20.18 / 19.57 / 25.61 ms at 1k; 42.13 / 38.15 / 71.67 ms at 10k) by 4.26x and 6.91x, respectively (complementing earlier Nov 24–26 `MicroSkill`-only pilot runs at 6–20 ms P50). In a simulation of 100 learners × 30 replicates under a 40-unit budget, executed through the production transition code, evidence-driven recalculation reduced the remaining distance to the target role more than a fixed static pathway (0.570 vs. 0.613; paired gain 0.043, 95% CI [0.034, 0.052]). The gain arose only for learners with unachieved prerequisites and held across ten sensitivity settings, yet a static curriculum that front-loads all prerequisites did slightly better still (0.557). Adaptation therefore pays off when prerequisite gaps exist and a plan would otherwise ignore them; it is not, by itself, the most budget-efficient strategy. We release all synthetic data, run outputs and checksums.

**Keywords:** knowledge graph · learning path recommendation · adaptive learning · workforce development · competency model · Neo4j · simulation-based evaluation

## 1 Introduction

Employees who target the same role often start from different competency profiles. A training catalog organized only by course titles makes it hard to connect an individual's gaps to the specific skill and knowledge level a module teaches, and a fixed curriculum cannot react when an assessment reveals that a prerequisite is missing. Knowledge graphs (KGs) are a natural representation for this problem: role requirements, skills, levels, modules and prerequisite dependencies are explicit, typed relationships that can be traversed and audited.

KG-based educational recommendation is an established research direction [2, 3, 4], and recent work has applied skill and occupation graphs to reskilling and career-path recommendation [8, 9, 10, 11]. Much of this literature proposes new learned models and evaluates them on public course datasets or learner logs. Less attention has been given to evaluating an *already implemented*, rule-based workforce system end to end, where the questions of interest are practical: Does structured matching agree with expert priorities better than a simple text baseline? Is the graph query cost acceptable as the ontology grows? Does recalculating the pathway from assessment evidence actually move learners closer to the target role than a static plan?

Our central finding answers the last question with a qualification. Evidence-driven recalculation does beat a static pathway that ignores missing prerequisites, but only for learners who have such gaps, and a static curriculum that front-loads every unachieved prerequisite beats both. The value of adaptation thus lies less in being the best plan than in *discovering* gaps a fixed plan would miss, at the cost of the failed assessment that reveals them. The other two experiments show that this adaptive behavior rests on a matching step that agrees well with expert priorities and on graph queries whose cost is negligible at the tested scale.

This paper evaluates Adapt-Learn-Graph, a multi-tenant learning platform developed in our capstone project, against three research questions registered before the experiments were run:

- **RQ1 (recommendation relevance).** How does the recommendation relevance (Hit Rate@5) of the graph-traversal approach compare to a content-based filtering baseline for matching learning modules to skill gaps?
- **RQ2 (query latency).** What is the query latency of deep pathfinding operations in Neo4j (3- to 5-hop depth) as the competency ontology scales from 1,000 to 10,000 nodes?
- **RQ3 (adaptive pathway efficiency).** Does dynamic pathway recalculation result in a shorter distance to the target role profile than a static predefined pathway?

The registered wording of RQ3 uses the term "Knowledge Tracing". The evaluated system does not estimate latent mastery probabilities as Bayesian Knowledge Tracing does [5]; it recalculates pathways with deterministic, evidence-driven rules. We keep the registered question but describe and evaluate the actual mechanism, which we call *evidence-driven recalculation*. Table 1 states how each registered term is operationalized in this study, so that the conclusions are read against what was actually measured.

| RQ | Registered term | What is actually measured | What the result does **not** show |
|---|---|---|---|
| RQ1 | "Recommendation relevance (Hit Rate@5)" | Exact-ID *agreement* of the top five with the intersection of two experts' priority lists | Graded relevance over the whole catalog; credit for equivalent alternative modules |
| RQ1 | "Graph-traversal algorithm" | G0: exact match of the module's TEACHES binding to an unmet *(skill, level, version)* requirement | Multi-hop traversal or a benefit of prerequisite topology at the initial snapshot |
| RQ1 | "Content-based filtering" | C0: TF–IDF cosine similarity between need text and module text | Stronger text or embedding baselines |
| RQ2 | "Deep pathfinding operations" | Driver/API-side latency of 3–5-hop shortest-path queries on the 8-layer ontology (Dec 2026) and on `HAS_SKILL_PREREQUISITE` (Nov 2026) | End-to-end pathway planning time or multi-user concurrent load |
| RQ2 | "Nodes/edges scale 1,000 to 10,000" | 1,000-query Neo4j 5.26.34 vs. PostgreSQL 17.6 `WITH RECURSIVE` benchmark at 1k (6,100 rels) and 10k (511,000 rels), plus Nov 1k/5k/10k pilots | Asymptotic complexity beyond 10k nodes |
| RQ3 | "Dynamic pathway recalculation (Knowledge Tracing)" | A0: rule-based, evidence-driven supplementation of prerequisite steps | Bayesian Knowledge Tracing or any latent-mastery estimate |
| RQ3 | "Mathematically shorter distance to the Target Role" | D(u, b): share of target requirements without official evidence, in simulation | Faster learning by real employees |

Table: Table 1. Operationalization of the registered research questions.

**Contributions.**

1. A formal problem statement and description of a workforce-oriented competency graph and pathway engine that separates diagnostic baseline evidence from official achievement evidence and recalculates prerequisites only when assessment evidence reveals a gap (Section 3, Algorithms 1–2).
2. A reproducible three-part evaluation protocol covering recommendation agreement, graph query cost and simulated adaptation under equal activity budgets, in which the simulation calls the production transition code rather than a reimplementation (Section 4).
3. Pilot results with paired uncertainty estimates, significance tests and effect sizes, stratified analyses, sensitivity analyses and an explicit threats-to-validity discussion, together with released synthetic data, run manifests and SHA-256 checksums (Sections 5–7).

## 2 Related Work

**Methodology.** We follow design science research, in which artifact construction and artifact evaluation are distinct activities [1]. Here the artifact already exists; the contribution lies in evaluating it under controlled conditions and stating the boundaries of the evidence.

**KG-based educational recommendation.** Frej et al. recommend MOOC content through explainable paths in a knowledge graph and evaluate them from the learner's perspective [2]. Afreen et al. examine whether path-based explainable recommenders from other domains generalize to education and argue that evaluation must go beyond accuracy [3]. Cheng et al. combine prerequisite and similarity structures with a learned path recommender and evaluate it with a simulator [4]. Surveys of KG construction and use in education [12] and of personalized learning more broadly [13] show that most systems in this line are evaluated on academic course data. Our setting differs in three ways: the target is a workforce role–level profile rather than a course, recommendations are produced by explicit rules rather than a trained model, and achievement requires official evidence rather than content completion.

**Skills, occupations and reskilling.** Several works build KGs from occupational taxonomies, job postings or training providers to recommend upskilling options or career transitions [8, 9, 10, 11]. They typically measure the gap between required and possessed skills, which corresponds to our target-distance outcome in RQ3. To our knowledge they do not evaluate the effect of evidence-triggered pathway revision under a fixed activity budget.

**Simulation-based evaluation of learning paths.** Because logged data cannot reveal how a learner would have responded to a different path, learning-path recommenders are commonly evaluated with learner simulators [4, 14, 15]. Recent benchmarks combine prerequisite graphs, learner personas and adaptation [16]. Simulation results depend on the modeled dynamics; we therefore run sensitivity analyses and an equal-knowledge control, and do not interpret simulated gains as real learning outcomes.

**Evaluation methodology.** Sampled or partial relevance judgments can change the relative ranking of recommenders [6]; both of our RQ1 methods therefore rank the full common catalog, and modules outside the reference are treated as unjudged rather than irrelevant. Performance measurements vary across runs and must be repeated and reported with their environment [7]; for RQ2 we report both the 9 December 2026 1,000-query Neo4j vs. PostgreSQL benchmark (mean, P50, P95, min, max, StdDev) and ranges across rotated Nov 2026 pilot rounds on different days rather than a single small run. Bayesian Knowledge Tracing [5] is related work for RQ3 but is outside the implemented comparison.

## 3 Problem Formulation and System Design

### 3.1 Problem formulation

**Catalog.** Let $\mathcal{S}$ be the set of skills of an organization and $\mathcal{L} = \langle \text{Foundation} < \text{Intermediate} < \text{Advanced} \rangle$ the ordered knowledge levels. A *requirement* is a triple $r = (s, \ell, v)$ with skill $s \in \mathcal{S}$, level $\ell \in \mathcal{L}$ and skill version $v$; $\mathcal{R}$ denotes all requirements. Each role level $\rho$ defines a target set $T(\rho) \subseteq \mathcal{R}$. A directed prerequisite relation $P \subseteq \mathcal{S} \times \mathcal{S}$ contains $(s, s')$ when skill $s$ depends on skill $s'$. Each module $m \in \mathcal{M}$ teaches exactly one primary requirement, $\tau(m) \in \mathcal{R}$; the option set of a requirement is $O(r) = \{m \in \mathcal{M} : \tau(m) = r\}$, whose members are interchangeable.

**Learner state.** A learner $u$ targets role level $\rho(u)$, with $T(u) = T(\rho(u))$. At budget $b$, $E(u, b) \subseteq \mathcal{R}$ is the set of requirements for which $u$ holds *official* achievement evidence compatible with the required version. The baseline assessment yields a diagnostic outcome $\beta(u, r) \in \{\text{pass}, \text{fail}, \text{unobserved}\}$, which never enters $E$. The *initial learning needs* are the unmet target requirements not exempted at baseline,

$$N(u) = \{\, r \in T(u) : r \notin E(u, 0) \wedge \beta(u, r) \neq \text{pass} \,\},$$

and the *exempt* set is $X(u) = \{\, r \in T(u) : r \notin E(u, 0) \wedge \beta(u, r) = \text{pass} \,\}$.

**Task 1: initial recommendation (RQ1).** Given $u$, rank all modules in $\mathcal{M}$ and return a top-$k$ list $L_k(u)$, $k = 5$, that addresses $N(u)$.

**Task 2: multi-hop ontology pathfinding (RQ2).** Let $G = (V_G, E_G)$ be the directed multi-layer competency ontology with 8 node layers and 9 typed relationship sets $\Sigma = \{\text{HAS\_JOB\_POSITION}, \text{HAS\_ROLE}, \text{HAS\_LEVEL}, \text{HAS\_COMPETENCY}, \text{HAS\_SKILL}, \text{REQUIRES\_SKILL}, \text{TEACHES}, \text{HAS\_SKILL\_PREREQUISITE}, \text{REQUIRES\_CERTIFICATE}\}$. Given a source–target pair $(x, y) \in V_G \times V_G$ whose shortest directed path length satisfies $d_G(x, y) \in \{3, 4, 5\}$, retrieve the minimum-length directed path(s) of length $h = d_G(x, y) \le 5$ from $x$ to $y$. We evaluate the query latency $\text{lat}_M(x, y)$ under storage engine $M \in \{\text{Neo4j}, \text{PostgreSQL}\}$ as $|V_G|$ scales from $1{,}000$ ($|E_G| = 6{,}100$) to $10{,}000$ ($|E_G| = 511{,}000$).

**Task 3: pathway adaptation (RQ3).** A pathway is a plan $\pi = (V, A)$: steps $V$, each addressing one requirement $r$ with options $O(r)$, and dependency arcs $A$ (a prerequisite step precedes its dependent step). After each skill assessment, a transition function $\delta(\pi, o) \to \pi'$ maps the plan and the assessment outcome $o$ to a revised plan. A policy is a choice of $\delta$; S0 and S1 use the identity on structure, while A0 uses the supplementation transition of Algorithm 2.

**Target distance.** The quantity a pathway should reduce is

$$D(u, b) = \frac{|\, T(u) \setminus E(u, b) \,|}{|\, T(u) \,|} \in [0, 1],$$

and the initial-gap distance is $D_{\text{gap}}(u, b) = |N(u) \setminus E(u, b)| \,/\, |N(u)|$. Because $X(u) \cap E(u, b)$ is empty unless an exempt requirement is later studied and assessed, $D(u, b) \geq |X(u)| / |T(u)|$ whenever no exempt requirement is studied and assessed; this is why no simulated run reached $D = 0$ (Section 5.3).

### 3.2 Architecture

Adapt-Learn-Graph is a web platform with a React front end and a Spring Boot back end. Data ownership is split by store:

- **Neo4j** holds the organization-scoped competency ontology: target roles and their levels, competencies, MicroSkills, learning modules, certificate definitions, explicit required knowledge levels and exact prerequisite pairs. It holds no private learner data.
- **PostgreSQL** holds organizations, accounts, assessments, results, official evidence, review records, learner requirement snapshots and pathway steps.
- **MinIO** holds private module content, accessed only through backend authorization.

> **Figure 1 (to be drawn).** Architecture: React client → Spring Boot (assessment, pathway planning and recalculation services) → Neo4j (catalog and topology) / PostgreSQL (evidence and pathway history) / MinIO (content).

### 3.3 Competency graph

The core graph schema is:

```
(:TargetRole)-[:HAS_LEVEL]->(:Level)-[...]->(:Competency)
(:Level)-[:REQUIRES_SKILL {knowledgeLevel}]->(:MicroSkill)
(:MicroSkill)-[:HAS_SKILL_PREREQUISITE]->(:MicroSkill)
(:LearningModule)-[:TEACHES {teachingFocus: 'PRIMARY', knowledgeLevel, version}]->(:MicroSkill)
```

A requirement is identified by the triple *(skill, knowledge level, skill version)*. Each module teaches exactly one primary skill at one knowledge level; several modules may be interchangeable alternatives for the same requirement. Prerequisite edges run from a dependent skill to its prerequisite.

> **Figure 2 (to be drawn).** Graph schema with an Application Developer example: Junior level → REQUIRES_SKILL → *REST API Design (Intermediate)* → HAS_SKILL_PREREQUISITE → *HTTP Fundamentals*; two modules TEACH the same requirement.

### 3.4 Evidence model and pathway engine

The engine distinguishes two kinds of evidence:

- **Diagnostic baseline evidence.** A baseline assessment per role identifies initial learning needs. Passing a baseline item *exempts* the learner from an initial learning task but does **not** grant official achievement.
- **Official achievement evidence.** Granted only by passing a skill assessment under the configured rules. Only official evidence counts towards the target role.

The initial pathway contains one step per unmet requirement, each offering the compatible module alternatives. After each skill assessment, a rule engine (`RuleAssessment.score`, `RuleAssessmentDecision.decide`) scores the main and prerequisite question groups. When a prerequisite group fails and the learner has no prior official achievement for that prerequisite, the recalculation transition (`RequirementPathwayRecalculationService.supplement`) adds or reuses a prerequisite step and blocks the dependent step until official prerequisite evidence is earned. A resolved pathway step is never counted as official target achievement. Algorithm 2 summarizes the transition; it is a pure function of the plan and the failed groups and awards no evidence.

```text
Algorithm 2  Evidence-driven supplementation  δ_A0(π, p, a, F)
Input:  plan π = (V, A); assessed parent step p; assessment attempt a;
        F = failed PREREQUISITE groups of a that were not already official at finalization
Output: revised plan π'
 1: if state(p) = NEEDS_SUPPLEMENTATION then state(p) ← IN_PROGRESS
 2: for each failed group f ∈ F do
 3:     r ← requirement(f)
 4:     if ∃ q ∈ V with kind(q) = kind(p) and key(q) = key(r) then
 5:         if proofKey(q) ≠ proofKey(r) then fail SUPPLEMENT_SCOPE_CONFLICT
 6:         sources(q) ← sources(q) ∪ {(a, f, p)}               ▷ reuse, keep state
 7:     else
 8:         q ← new step for r with sources {(a, f, p)}, awaiting options
 9:         V ← V ∪ {q}
10:     if q = p then fail SUPPLEMENT_DEPENDENCY_CYCLE
11:     if kind(p) = REQUIRED and (q → p) ∉ A then A ← A ∪ {(q → p)}   ▷ block dependent
12: order failed cross-skill prerequisites before failed lower levels of the main skill
13: π' ← refresh(V, A)                    ▷ shared per-step transition: options, states
14: return π'                             ▷ no step resolution enters E(u, b)
```

> **Figure 3 (to be drawn).** Pathway lifecycle: baseline → initial pathway → learn → skill assessment → (pass: official evidence) / (prerequisite fail: supplement prerequisite step, block dependent step) → retake.

## 4 Evaluation Methodology

All three experiments use synthetic data for one role family, Application Developer, at three levels (Junior, Middle, Senior). Table 2 summarizes the design.

| | RQ1 | RQ2 | RQ3 |
|---|---|---|---|
| Question | Agreement with expert priorities | Directed query cost vs. graph size | Distance to target under adaptation |
| Data | 50 held-out profiles, 72-module catalog | 8-layer ontology at 1k (6.1k rels) & 10k (511k rels) + Nov 1k/5k/10k pilots | 100 profiles × 30 seeded replicates |
| Compared | G0 graph matching vs. C0 TF–IDF | Neo4j 5.26.34 vs. PostgreSQL 17.6 (`WITH RECURSIVE`) across 1k & 10k | S0 static vs. A0 adaptive vs. S1 front-loaded static |
| Primary metric | Hit Rate@5 vs. consensus shortlist | Mean, P50, P95 latency (ms) & speedup | D(u, 40) target distance |
| Uncertainty | Paired bootstrap over profiles | StdDev across 1,000 queries; range across Nov pilot rounds | Paired bootstrap over profiles |

Table: Table 2. Overview of the three experiments.

### 4.1 Data

**Catalog.** The research catalog contains 20 skills, 60 skill–knowledge-level pairs and 72 synthetic module specifications across Foundation, Intermediate and Advanced levels, with 31 directed prerequisite edges. Junior, Middle and Senior require 18, 37 and 49 requirement groups, respectively. Module specifications contain learning outcomes and skill mappings, not complete lesson content.

**Profiles.** A synthetic profile set of 500 profiles was generated and split into 450 development profiles and 50 held-out profiles (Gold50) used only for RQ1 evaluation. Each profile specifies a target role level, compatible prior evidence and baseline pass/fail observations by skill and knowledge level. RQ3 uses a separate cohort of 100 development profiles (34 Junior, 33 Middle, 33 Senior) disjoint from Gold50.

### 4.2 RQ1: Recommendation agreement

**Methods.** Both methods rank the same 72 candidates and return five suggestions.

- **G0 (structured graph matching)** assigns score 1 to a module whose TEACHES binding $\tau(m)$ is in $N(u)$ and 0 otherwise. Because the planner provides no relevance score, ties are broken by a seeded hash of the profile and module identifiers. When fewer than five modules match, the remaining slots are filled with non-matching modules in hash order; these fill-ins stay visible and count against agreement (Algorithm 1).
- **C0 (content-based filtering)** ranks modules by cosine similarity between an L2-normalized query vector and each module's TF–IDF vector. The query is the normalized sum of one TF–IDF vector per need, built from the skill name, definition, research focus and knowledge level. Identifiers, review labels and boilerplate are excluded from the text features. C0 uses the same seeded hash for ties.

```text
Algorithm 1  G0 structured graph matching
Input:  learner u with initial needs N(u); catalog M with bindings τ; seed σ; k = 5
Output: ranked list L_k(u)
1: for each module m ∈ M do
2:     score(m) ← 1 if τ(m) ∈ N(u) else 0          ▷ exact (skill, level, version) match
3:     h(m) ← hash(σ, id(u), id(m))                ▷ deterministic tie-break
4: sort M by (score descending, h ascending)
5: return the first k modules                     ▷ non-matching fill-ins if |matches| < k
```

**Reference.** Two expert reviewers (EX-9, EX-10) independently submitted a top-five priority list for each Gold50 profile. The reference is the exact-ID intersection of the two lists. The lists were identical for 23 profiles and differed for 27; for the latter only common selections entered the reference. Alternative module IDs were recorded for 12 profiles but did not contribute to scores.

**Reference reliability.** The two reviewers' lists coincided exactly for 23 of 50 profiles (46% exact agreement). The resulting reference contains between one and five modules per profile (mean 2.78; 11 profiles with one module, 12 with two, 9 with three, 13 with four and 5 with five). Because the repository keeps only the intersection, not each reviewer's full list, set-overlap agreement statistics (e.g., mean Jaccard of the two top-five lists) cannot yet be reported. *[TODO: recover the EX-9 and EX-10 submissions and report mean Jaccard and overlap@5.]*

**Metrics.** For each profile, the match count is the number of module IDs shared by the method's top five and the reference. We report Hit Rate@5 (share of profiles with at least one match), mean match count, Precision@5 and shortlist recall (matches divided by reference size). Paired G0 − C0 differences use a 10,000-resample percentile bootstrap over profiles (seed 20261125). Modules outside the reference are unjudged, so we do not report catalog-wide recall or nDCG.

### 4.3 RQ2: Directed prerequisite query latency

**Latest 8-Layer Neo4j vs. PostgreSQL Benchmark (9 December 2026).** To evaluate deep pathfinding on the full domain schema and compare against a relational baseline, `PlatformGraphBenchmarkService` and `Rq2BenchmarkSeedBootstrap` benchmarked two synthetic multi-layer graphs seeded into both **Neo4j 5.26.34** and **PostgreSQL 17.6** (indexed `WITH RECURSIVE` adjacency table):

- **1k scale:** `1,000` nodes and `6,100` relationships across 8 node layers (`Department`, `JobPosition`, `TargetRole`, `Level`, `Competency`, `MicroSkill`, `LearningModule`, `Certificate`) and 9 relationship types (`HAS_JOB_POSITION`, `HAS_ROLE`, `HAS_LEVEL`, `HAS_COMPETENCY`, `HAS_SKILL`, `REQUIRES_SKILL`, `TEACHES`, `HAS_SKILL_PREREQUISITE`, `REQUIRES_CERTIFICATE`).
- **10k scale:** `10,000` nodes and `511,000` relationships across the same 8 layers and 9 relationship types.

**Workload.** At each scale, 50 warm-up queries and **1,000 measured 3–5-hop queries** (balanced: 334 three-hop, 333 four-hop, 333 five-hop) were executed sequentially against identical node-pair workloads on both engines, verifying path length before timing. Full input datasets and node pairs are archived in `../data/rq2/`, and run results in `../results/rq2/20261209-neo4j-vs-postgresql/`.

**Earlier `MicroSkill`-Only Pilot Runs (24–26 November 2026).** Prior to the 8-layer SQL comparison, three isolated synthetic graphs of `MicroSkill` nodes with 1.8 directed `HAS_SKILL_PREREQUISITE` edges per node (`1,000/1,800`, `5,000/9,000`, `10,000/18,000`) were run in Neo4j Community 5.26.33 (256 MB heap, 64 MB page cache, 1.5 CPUs) with 50 warm-up and 100 measured queries per run (one run per scale on 24 Nov; three rotated rounds per scale on 25 Nov and 26 Nov).

### 4.4 RQ3: Adaptive pathway efficiency

**Policies.** All policies start from the same learner state, official evidence and paired random streams.

- **S0 (static)** keeps the baseline-derived curriculum fixed, with retries under the shared assessment policy.
- **A0 (adaptive)** applies the production supplementation transition after each skill assessment (Section 3.4, Algorithm 2).
- **S1 (front-loaded static)** expands all unachieved prerequisites up front in topological order and then keeps the plan fixed.

Every policy refreshes its plan through the same production per-step transitions (`RequirementPathwayGenerationService.step`, `RequirementPathwayPlanningService.refreshedStep`) and uses one shared selection rule (round-robin over current plan order). A research adapter replaces the database and graph stores with isolated catalog and evidence snapshots.

**Learner model.** Each requirement *r* has a hidden knowledge value *z*. A learning action on a module teaching *r* updates

$$z' = z + \eta\,(1 - z).$$

The probability of answering an item correctly is

$$P(\text{correct}) = \operatorname{clip}\big(g + (1-g-s)\, z\, ((1-\lambda) + \lambda q),\ 0.01,\ 0.99\big),$$

where *q* is the mean hidden knowledge over the item group's declared prerequisites (*q* = 1 when none exist), *g* is a guess rate, *s* a slip rate and λ the strength of prerequisite coupling. Primary parameters: η = 0.2, g = 0.2, s = 0.1, λ = 0.5. Sampled item outcomes are passed to the production scoring rules, which decide group pass/fail and official evidence. Random draws are keyed by seed, learner, requirement, module, attempt, item and event type, so corresponding opportunities share random values across policies.

**Budget.** Each learning action and each assessment attempt costs one unit, including failures and retakes; each retake requires a review action first. The budget is 40 units per learner and policy, with checkpoints at 0, 10, 20, 30 and 40.

**Outcomes.** The primary outcome is the target distance $D(u, b)$ and the secondary outcome the initial-gap distance $D_{\text{gap}}(u, b)$, both defined in Section 3.1. Baseline exemptions and resolved steps without official evidence do not reduce either distance. The primary effect is the mean paired difference ΔD = D<sub>S0</sub>(u, 40) − D<sub>A0</sub>(u, 40), averaged over 30 replicates per learner, with a 10,000-resample percentile bootstrap over the 100 learners (the independent units). Learners who finish early carry their last distance forward. Cost to gap closure is right-censored at the budget and summarized as restricted mean cost.

**Sensitivity.** We vary η ∈ {0.1, 0.3}, λ ∈ {0, 1}, assessment cost ∈ {0.5, 2}, budget ∈ {20, 80} and run an equal-initial-knowledge control, one factor at a time.

### 4.5 Statistical analysis

The independent units are profiles: 50 for RQ1 and 100 for RQ3, where each RQ3 value is a learner's mean over 30 replicates. Primary estimates are paired mean differences with 10,000-resample percentile bootstrap 95% confidence intervals over profiles. As a complementary test, we apply an exact McNemar test to paired Hit@5 outcomes and a two-sided Wilcoxon signed-rank test (zero differences dropped) to paired match counts and to paired final distances. Effect size is the matched-pairs rank-biserial correlation $r_{rb} = (W^{+} - W^{-}) / (W^{+} + W^{-})$, which ranges from −1 to 1. Holm's correction is applied across the four primary tests (RQ1 Hit@5, RQ1 matches, RQ3 S0 vs. A0, RQ3 A0 vs. S1). For RQ2, the 9 Dec 2026 benchmark reports descriptive latency distributions (mean, P50, P95, min, max, StdDev) across 1,000 balanced queries per scale and engine together with PG/Neo4j speedup ratios, while the Nov 2026 pilot rounds report medians and ranges descriptively. Table 3 lists the software and hardware used.

| Component | RQ1 | RQ2 | RQ3 |
|---|---|---|---|
| Runner | `run_rq1_shortlist_agreement.mjs` (benchmark engine of the platform) | `PlatformGraphBenchmarkService` + `Rq2BenchmarkSeedBootstrap` (Dec 2026); `run-rq2-standalone.sh` + `Rq2Standalone.java` (Nov 2026 pilots) | `Rq3SimulationRunner` (Java, production services) |
| Runtime | Node.js 22.16.0 | Neo4j 5.26.34 & PostgreSQL 17.6 (Dec 2026); JDK 24.0.1 & Neo4j 5.26.33 (Nov 2026) | JDK 24.0.1 |
| Code version | commit `eaa9d705` | `PlatformGraphBenchmarkService` + `Rq2BenchmarkSeedBootstrap` (Dec 2026); `Rq2Standalone.java` unchanged since 24 Nov with pinned Neo4j digest (Nov 2026) | commit `07bf64b9` + SHA-256 of 8 engine sources |
| Seeds | tie-break and bootstrap seed 20261125 | balanced 334/333/333 3–5-hop workload on 8-layer ontology (Dec 2026); rotated scale order & random session password (Nov 2026) | base seed 20261125, 30 replicates |
| Run time | — | 50 warm-up + 1,000 measured queries/engine/scale (Dec 2026); ≈ 150 queries/run (Nov 2026) | 254 s for the primary configuration |
| Host | Apple M1, 8 GB RAM, macOS 26.5 | Docker Compose (`compose.dev.yml`) on Windows host (Dec 2026); Apple M1, 8 GB RAM, macOS 26.5 (Nov 2026) | Apple M1, 8 GB RAM, macOS 26.5 |
| Analysis | Python 3.13.0, NumPy 2.1.2, SciPy 1.14.1, Matplotlib 3.9.2 (`analysis/compute_stats.py`, `analysis/make_figure5.py`; bootstrap seed 20261212) | | |

Table: Table 3. Experimental environment and versions.

## 5 Results

### 5.1 RQ1: Agreement with the consensus shortlist

| Method | Hit Rate@5 | Mean matches (of 5) | Precision@5 | Shortlist recall |
|---|---:|---:|---:|---:|
| G0 structured graph matching | 0.96 (48/50) | 2.30 | 0.460 | 0.836 |
| C0 content-based TF–IDF | 0.82 (41/50) | 1.28 | 0.256 | 0.548 |
| G0 − C0, paired [95% CI] | +0.14 [+0.06, +0.24] | +1.02 [+0.72, +1.32] | — | +0.288 [+0.210, +0.369] |

Table: Table 4. RQ1 agreement of top-five recommendations with the consensus shortlist (50 held-out profiles).

G0 had more matches than C0 on 29 profiles, tied on 21 and had fewer on none. By level, Hit Rate@5 for G0 vs. C0 was 1.00 vs. 0.82 for Junior (n = 17), 0.88 vs. 0.82 for Middle (n = 17) and 1.00 vs. 0.81 for Senior (n = 16). Both G0 misses were Middle profiles with nine unmet requirements: all five G0 suggestions addressed a real gap, but the single consensus pick fell outside the five slots. For 24 profiles the graph contained fewer than five exact candidates, so the remaining slots were non-matching hash-order fill-ins (Algorithm 1); this caps G0's Precision@5 for those profiles.

### 5.2 RQ2: Query latency across graph sizes and Neo4j vs. PostgreSQL

Table 5a reports the 9 December 2026 8-layer, 9-relationship benchmark comparing Neo4j 5.26.34 against indexed PostgreSQL 17.6 (`WITH RECURSIVE`) across 1,000 balanced 3–5-hop queries per scale.

| Scale (Nodes / Rels) | Engine | Total (ms) | Mean (ms) | P50 (ms) | P95 (ms) | Min (ms) | Max (ms) | StdDev (ms) | Speedup (PG / Neo4j) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **1k** (1,000 / 6,100) | Neo4j 5.26.34 | 4,742.15 | **4.74** | **4.65** | **6.42** | 2.87 | 16.71 | 1.08 | **4.26x** |
| **1k** (1,000 / 6,100) | PostgreSQL 17.6 | 20,184.93 | 20.18 | 19.57 | 25.61 | 15.50 | 36.34 | 2.63 | 1.00x |
| **10k** (10,000 / 511,000) | Neo4j 5.26.34 | 6,096.65 | **6.10** | **6.14** | **9.32** | 2.65 | 18.91 | 2.01 | **6.91x** |
| **10k** (10,000 / 511,000) | PostgreSQL 17.6 | 42,129.95 | 42.13 | 38.15 | 71.67 | 19.23 | 106.03 | 15.90 | 1.00x |

Table: Table 5a. RQ2 8-layer ontology latency (ms) across 1,000 balanced 3–5-hop queries (50 warm-up + 1,000 measured per engine and scale, 9 Dec 2026).

Scaling the ontology 10× in nodes (1,000 → 10,000) and ~84× in relationships (6,100 → 511,000) increased Neo4j mean latency by only +1.36 ms (4.74 → 6.10 ms; P95 6.42 → 9.32 ms) due to index-free adjacency, whereas PostgreSQL `WITH RECURSIVE` more than doubled in mean latency (20.18 → 42.13 ms) and nearly tripled at the tail (P95 25.61 → 71.67 ms; max 106.03 ms), widening Neo4j's speedup from **4.26x** at 1k to **6.91x** at 10k.

For completeness, Table 5b summarizes the earlier 24–26 November 2026 `MicroSkill`-only Neo4j 5.26.33 pilot runs (1.8 edges/node, 100 measured queries per run).

| Nodes / edges | 24 Nov (1 run) P50 / P95 / Mean | 25 Nov (3 rounds) P50 median [range] | 26 Nov (3 rounds) P50 median [range] | 25 Nov P95 / Mean (median) | 26 Nov P95 / Mean (median) |
|---:|---:|---:|---:|---:|---:|
| 1,000 / 1,800 | 9.24 / 37.16 / 13.51 | 12.77 [11.10–16.25] | 8.23 [8.02–9.26] | 45.29 / 16.90 | 27.61 / 10.08 |
| 5,000 / 9,000 | 6.01 / 17.25 / 7.65 | 17.79 [15.79–20.27] | 10.52 [9.45–11.45] | 58.67 / 24.83 | 27.32 / 13.16 |
| 10,000 / 18,000 | 12.13 / 51.82 / 18.73 | 16.34 [15.39–16.54] | 10.13 [10.00–12.84] | 53.11 / 21.50 | 18.35 / 12.25 |

Table: Table 5b. Earlier Nov 2026 `MicroSkill`-only pilot latency (ms) of directed 3–5-hop prerequisite shortest-path queries (50 warm-up + 100 measured queries per run).

Across all seven Nov pilot runs per scale, per-run P50 latency stayed between 6.01 and 20.27 ms and did not increase monotonically with graph size; host state (active development stack on 25 Nov vs. isolated runs on 24/26 Nov) affected absolute values more than graph size.

> **Figure 4 (to be drawn).** Neo4j vs. PostgreSQL latency distributions (mean, P50, P95) at 1k (6.1k rels) and 10k (511k rels).

### 5.3 RQ3: Adaptive pathway outcomes

| Budget | D S0 | D A0 | D S1 | ΔD (S0 − A0) | D<sub>gap</sub> S0 | D<sub>gap</sub> A0 | ΔD<sub>gap</sub> (S0 − A0) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.7067 | 0.7067 | 0.7067 | +0.0000 | 1.0000 | 1.0000 | +0.0000 |
| 10 | 0.6792 | 0.6748 | 0.6605 | +0.0044 | 0.7153 | 0.7244 | −0.0091 |
| 20 | 0.6541 | 0.6363 | 0.6186 | +0.0178 | 0.5109 | 0.4995 | +0.0114 |
| 30 | 0.6322 | 0.5995 | 0.5834 | +0.0327 | 0.3707 | 0.3134 | +0.0573 |
| 40 | 0.6128 | 0.5701 | 0.5565 | +0.0427 | 0.2616 | 0.1921 | +0.0695 |

Table: Table 6. RQ3 mean target distance D and initial gap distance D<sub>gap</sub> by budget checkpoint (100 profiles × 30 replicates).

At budget 40, A0 had a lower target distance than S0 for 72 of 100 profiles, tied for 27 and was higher for 1. The paired gain was ΔD(40) = +0.0427 (95% CI [+0.0342, +0.0520], SE 0.0046), and the initial gap gain was ΔD<sub>gap</sub>(40) = +0.0695 (95% CI [+0.0495, +0.0912]). S1 was lower than A0 by 0.0136 (95% CI [0.0098, 0.0177]). Initial gaps were fully closed in 49.40%, 61.83% and 64.40% of the 3,000 learner–replicate runs under S0, A0 and S1; restricted mean cost to closure was 29.88, 28.17 and 27.59 units. A0 supplemented on average 1.26 prerequisite requirements per run. No run reached D = 0, because baseline-exempt target requirements never receive official evidence. At checkpoint 10, A0 had a slightly higher gap distance than S0 (0.7244 vs. 0.7153) because early budget went to supplemented prerequisites; from checkpoint 20 onward A0 was lower.

| Stratum | n | D(0) | D S0 | D A0 | D S1 | ΔD (S0 − A0) | Gap closed S0 / A0 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Has unachieved prerequisites | 75 | 0.7699 | 0.6720 | 0.6151 | 0.5970 | +0.0569 | 34.09% / 50.67% |
| All prerequisites already achieved | 25 | 0.5169 | 0.4351 | 0.4351 | 0.4351 | +0.0000 | 95.33% / 95.33% |
| Junior | 34 | 0.7418 | 0.5969 | 0.5283 | 0.5059 | +0.0686 | 48.92% / 61.76% |
| Middle | 33 | 0.6863 | 0.6078 | 0.5779 | 0.5680 | +0.0299 | 52.93% / 64.34% |
| Senior | 33 | 0.6908 | 0.6341 | 0.6054 | 0.5972 | +0.0287 | 46.36% / 59.39% |

Table: Table 7. RQ3 final distances (budget 40) by stratum.

For the 25 profiles whose prerequisites were all officially achieved at baseline, the three policies produced identical outcomes, which serves as a built-in control: the adaptive gain is confined to learners with unachieved prerequisites.

| Setting | D S0 | D A0 | D S1 | ΔD (S0 − A0) [95% CI] | D S1 − D A0 |
|---|---:|---:|---:|---:|---:|
| Primary (η = 0.2, λ = 0.5, cost 1, budget 40) | 0.6128 | 0.5701 | 0.5565 | +0.0427 [+0.0342, +0.0520] | −0.0136 |
| Slower learning (η = 0.1) | 0.6297 | 0.5912 | 0.5786 | +0.0385 [+0.0309, +0.0466] | −0.0126 |
| Faster learning (η = 0.3) | 0.6001 | 0.5544 | 0.5415 | +0.0456 [+0.0364, +0.0558] | −0.0129 |
| No prerequisite coupling (λ = 0) | 0.6024 | 0.5629 | 0.5497 | +0.0395 [+0.0316, +0.0481] | −0.0131 |
| Full prerequisite coupling (λ = 1) | 0.6225 | 0.5776 | 0.5645 | +0.0448 [+0.0359, +0.0544] | −0.0131 |
| Cheaper assessment (cost 0.5) | 0.5939 | 0.5442 | 0.5346 | +0.0497 [+0.0397, +0.0607] | −0.0096 |
| Costlier assessment (cost 2) | 0.6408 | 0.6136 | 0.5962 | +0.0272 [+0.0213, +0.0335] | −0.0174 |
| Short horizon (budget 20) | 0.6541 | 0.6363 | 0.6186 | +0.0177 [+0.0133, +0.0225] | −0.0177 |
| Long horizon (budget 80) | 0.5730 | 0.5206 | 0.5168 | +0.0524 [+0.0408, +0.0653] | −0.0038 |
| Equal initial knowledge | 0.6178 | 0.5712 | 0.5584 | +0.0466 [+0.0370, +0.0570] | −0.0128 |

Table: Table 8. RQ3 sensitivity analysis (final values at each setting's budget).

ΔD remained positive with confidence intervals above zero in all ten settings, and S1 remained below A0 in all of them. The gain persisted with no item-level prerequisite coupling (λ = 0), which indicates that the advantage comes mainly from the evaluator withholding achievement while a prerequisite group fails — a condition S0 can satisfy only by chance — rather than from the simulator's coupling assumption. The S1–A0 gap narrowed as the budget grew (−0.0177 at 20, −0.0038 at 80).

![Figure 5. RQ3 target distance by budget checkpoint. (a) Mean D(b) for S0, A0 and S1 over 100 profiles. (b) Paired differences S0 − A0 and S1 − A0 with 95% paired bootstrap bands; values above zero mean A0 is closer to the target. Between-profile variation is large, so uncertainty is shown on the paired differences rather than on the means.](figures/figure5_rq3_trajectories.png)

Figure 5 shows that the S0 − A0 gap opens steadily after checkpoint 10 and that S1 stays ahead of A0 throughout, with the largest S1 advantage around checkpoint 20, when S1 has already studied prerequisites that A0 has not yet discovered.

### 5.4 Statistical tests

| Comparison | Positive / zero / negative pairs | Test | p (Holm) | Effect size r<sub>rb</sub> |
|---|---:|---|---:|---:|
| RQ1 Hit@5, G0 vs. C0 | 7 / 43 / 0 (discordant: G0 only 7, C0 only 0) | Exact McNemar | 0.016 (0.016) | — |
| RQ1 exact matches, G0 − C0 | 29 / 21 / 0 | Wilcoxon signed-rank | 1.7 × 10⁻⁶ (3.5 × 10⁻⁶) | 1.00 |
| RQ3 D(40), S0 − A0 | 72 / 27 / 1 | Wilcoxon signed-rank | 1.2 × 10⁻¹³ (4.9 × 10⁻¹³) | 1.00 |
| RQ3 D(40), A0 − S1 | 69 / 31 / 0 | Wilcoxon signed-rank | 5.2 × 10⁻¹³ (1.6 × 10⁻¹²) | 1.00 |
| *Secondary:* RQ1 shortlist recall, G0 − C0 | 29 / 21 / 0 | Wilcoxon signed-rank | 2.3 × 10⁻⁶ | 1.00 |
| *Secondary:* RQ3 D(40), S0 − A0, 75 profiles with unachieved prerequisites | 72 / 2 / 1 | Wilcoxon signed-rank | 1.2 × 10⁻¹³ | 1.00 |

Table: Table 9. Paired significance tests and effect sizes (units: profiles). Values from `analysis/stats.json`.

All four primary differences remain significant after Holm correction. The rank-biserial correlations of about 1.00 reflect that, among non-tied profiles, the difference almost always has the same sign: G0 never had fewer matches than C0, A0 was worse than S0 for one profile, and S1 was never worse than A0. These effect sizes describe consistency of direction, not magnitude; the magnitudes are the paired mean differences in Tables 4, 6 and 8 (e.g., ΔD = +0.0427 on a 0–1 scale). The p-values are small partly because the RQ3 simulator removes most noise through paired random streams, and they inherit every assumption of that simulator. The bootstrap intervals recomputed by the analysis script with a different seed (e.g., ΔD [+0.0340, +0.0517]) agree with the intervals in the run reports to within 0.0003 for the RQ3 distances and 0.02 for the RQ1 match counts.

## 6 Discussion

### 6.1 RQ1

Structured matching reproduced more of the shared expert priorities than the text baseline on every level. The result is unsurprising in one sense — G0 matches on exactly the requirement identifiers that define the learner's gaps — but it quantifies how much is lost when the same catalog is searched by description text alone: on average one fewer agreed module in the top five. The two G0 misses show a limit of exact matching: when a learner has many unmet requirements, all five slots can be valid yet still miss the experts' single priority. Prioritization among valid gaps, rather than retrieval, becomes the open problem for higher levels.

### 6.2 RQ2

On the 8-layer, 9-relationship ontology, Neo4j 5.26.34 sustained sub-10 ms P95 latency up to 10,000 nodes and 511,000 relationships (mean 4.74 → 6.10 ms; P95 6.42 → 9.32 ms), outperforming indexed PostgreSQL 17.6 `WITH RECURSIVE` by **4.26x** at 1k (20.18 ms) and **6.91x** at 10k (42.13 ms, P95 71.67 ms). Because Neo4j traverses pre-linked pointers via index-free adjacency rather than repeating B-tree joins per hop, tail latency remains tightly bounded even as edge count grows ~84×. For an interactive pathway planner issuing multi-hop prerequisite queries per request, native graph traversal avoids relational recursive-CTE tail spikes. An earlier diagnostic audit of a legacy benchmark service (22 Nov) found mislabeled scales and adjusted timings; both the Nov 24–26 standalone runner and the Dec 9 `PlatformGraphBenchmarkService` runner replace that legacy audit.

### 6.3 RQ3

Evidence-driven recalculation reduced the remaining distance to the target role relative to a fixed static pathway, but only for learners with missing prerequisites, and by a modest amount (about 0.04 on a 0–1 scale at budget 40, or 0.057 within the affected stratum). Front-loading all unachieved prerequisites (S1) did slightly better still. This ordering is a direct consequence of the evidence model: A0 adds a prerequisite only after an assessment failure reveals the gap, spending budget on that failed attempt, while S1 pays for all prerequisites up front. A0's advantage over S1 would lie in learners for whom some unachieved prerequisites are not actually needed, which the current simulator does not differentiate strongly. With longer budgets the S1–A0 gap almost disappeared. A practical reading is that a hybrid — front-loading prerequisites diagnosed as weak at baseline and supplementing the rest on evidence — is worth testing.

### 6.4 Implications

Taken together, the three experiments suggest that (i) explicit role–skill–module mappings provide a strong, interpretable baseline for gap-based recommendation in workforce settings, (ii) graph query cost is not a limiting factor at the tested scale, and (iii) the value of adaptation depends on how often prerequisite gaps exist and on how assessment cost compares with learning cost.

## 7 Threats to Validity

**Construct validity.** RQ1 measures exact-ID agreement with the intersection of two reviewers' priority lists, not graded relevance across the catalog; equivalent alternative modules receive no credit. RQ2 measures driver-side latency for one structural query, not pathway planning or end-to-end response time. RQ3 measures distance to official target attainment in a simulator, not human learning.

**Internal validity.** In RQ1, the same role definitions generate both the catalog bindings G0 uses and the learning needs shown to reviewers, which favors G0. In RQ2, the 9 Dec benchmark executes 1,000 balanced queries per scale and engine on a single synthetic 8-layer seed per scale sequentially (without concurrent multi-user load), while the earlier Nov pilot exports keep only 30 raw timings per 100-query run and varied with host state. In RQ3, all policies share learner states, random streams, costs and production scoring and recalculation code; the learner model and its parameters remain assumptions, which ten sensitivity settings and an equal-knowledge control limit but do not remove.

**External validity.** All results concern one role family, one synthetic 72-module catalog, synthetic profiles, synthetic ontologies (up to 10k nodes / 511k rels) and an uncalibrated learner model. They do not transfer directly to other roles, real employees or concurrent production load.

**Conclusion validity.** RQ1 rests on 50 profiles, so one profile changes Hit Rate@5 by two percentage points. In RQ3, replicates quantify simulation noise; the 100 profiles are the independent units of the bootstrap. In RQ2, the 9 Dec benchmark reports descriptive latency distributions (mean, P50, P95, StdDev) across 1,000 balanced queries per scale and engine and speedup ratios, while the Nov pilot reports ranges across rounds and days; neither makes a formal hypothesis-test claim.

**Review status.** The catalog, prerequisite relations, RQ1 reference and RQ3 simulator have not yet been reviewed by an independent expert. All results are pilot results.

## 8 Conclusion and Future Work

We evaluated an implemented knowledge graph-based adaptive learning system for workforce development through three reproducible experiments. Structured graph matching agreed with a two-expert consensus shortlist more often than a TF–IDF baseline (Hit Rate@5 0.96 vs. 0.82). Across 1,000 balanced 3–5-hop queries on the 8-layer, 9-relationship ontology, Neo4j 5.26.34 maintained 4.74 ms mean latency at 1,000 nodes (6,100 relationships) and 6.10 ms at 10,000 nodes (511,000 relationships), achieving **4.26x** and **6.91x** speedup over indexed PostgreSQL 17.6 `WITH RECURSIVE` (20.18 ms and 42.13 ms). In simulation, evidence-driven recalculation reduced the remaining target distance more than a fixed static pathway (ΔD = +0.043), entirely within learners who had unachieved prerequisites, and slightly less than a static curriculum that front-loads all prerequisites.

Future work includes: complete 0/1/2 expert relevance labels over the full catalog to enable recall and nDCG; independent expert review of the catalog and simulator; multi-user concurrent load testing beyond 10,000 nodes for RQ2; calibrating the learner model with real assessment logs; testing a hybrid front-load/supplement policy; and a field study with employees.

## Ethics Statement

This study involved no human participants as learners and used no employee data. All learner profiles, assessment outcomes and learning trajectories are synthetic; the RQ3 learner model is a simulation and its results are not presented as evidence about real people. Two domain experts (EX-9, EX-10) acted only as reviewers who submitted module priority lists for synthetic profiles; no personal data about them is reported beyond these pseudonymous identifiers. *[TODO: confirm with the supervisor whether the institution requires a formal ethics review or reviewer consent record for this design.]*

## Data and Code Availability

All data are synthetic; no employee data were used. The catalog, profiles, consensus workbook, run outputs, run manifests with SHA-256 hashes and rerun commands are in the project repository under `documents/research/`. Evidence for this paper is collected in [evidence-rq1/](evidence-rq1/README.md), [evidence-rq2/](evidence-rq2/README.md) and [evidence-rq3/](evidence-rq3/README.md).

## Acknowledgments

[To be completed: supervisor, expert reviewers EX-9 and EX-10, FPT University.]

## References

> Entries [1]–[7] were verified against publisher or author records on 22–25 November 2026. Entries [8]–[16] were identified by web search on 11 December 2026; **author lists, pages and venues must be checked against the full text before submission**, and the final style must follow the chosen template.

1. Peffers, K., Tuunanen, T., Rothenberger, M.A., Chatterjee, S.: A design science research methodology for information systems research. Journal of Management Information Systems 24(3), 45–77 (2007). https://doi.org/10.2753/MIS0742-1222240302
2. Frej, J., Shah, N., Knežević, M., Nazaretsky, T., Käser, T.: Finding paths for explainable MOOC recommendation: a learner perspective. In: Proc. LAK '24. ACM (2024). https://doi.org/10.1145/3636555.3636898
3. Afreen, N., Balloccu, G., Boratto, L., Fenu, G., Malloci, F.M., Marras, M., Martis, A.G.: Can path-based explainable recommendation methods based on knowledge graphs generalize for personalized education? In: Proc. UMAP '25, pp. 273–278. ACM (2025). https://doi.org/10.1145/3699682.3728323
4. Cheng, X., Zhang, Z., Wang, J., Fang, L., He, C., Guan, Q., Pan, S., Luo, W.: GraphRAG-induced dual knowledge structure graphs for personalized learning path recommendation. arXiv:2506.22303v2 (2025). Preprint.
5. Corbett, A.T., Anderson, J.R.: Knowledge tracing: modeling the acquisition of procedural knowledge. User Modeling and User-Adapted Interaction 4, 253–278 (1994). https://doi.org/10.1007/BF01099821
6. Krichene, W., Rendle, S.: On sampled metrics for item recommendation. In: Proc. KDD '20, pp. 1748–1757. ACM (2020). https://doi.org/10.1145/3394486.3403226
7. Kalibera, T., Jones, R.: Rigorous benchmarking in reasonable time. In: Proc. ISMM '13, pp. 63–74. ACM (2013). https://doi.org/10.1145/2464157.2464160
8. [Authors TBD]: Building knowledge graphs and recommender systems for suggesting reskilling and upskilling options from the web. Information 13(11), 510 (2022). https://www.mdpi.com/2078-2489/13/11/510
9. [Authors TBD]: Skills and occupation knowledge graph for job matching. arXiv:2109.02554 (2021). [Title to verify.] https://arxiv.org/abs/2109.02554
10. [Authors TBD]: [Title TBD — task–skill graph completion for career-path recommendation, SkillsFuture Singapore]. In: RecSysHR 2025, CEUR-WS Vol. 4046, paper 7 (2025). https://ceur-ws.org/Vol-4046/RecSysHR2025-paper_7.pdf
11. [Authors TBD]: JobEdKG: [full title TBD]. In: Proc. EACL 2026 Industry Track, paper 60 (2026). https://aclanthology.org/2026.eacl-industry.60.pdf
12. [Authors TBD]: A systematic literature review of knowledge graph construction and application in education. Heliyon 10(3), e25383 (2024). https://doi.org/10.1016/j.heliyon.2024.e25383
13. [Authors TBD]: [Survey of personalized learning]. arXiv:2402.01666v2. [Title to verify.]
14. [Authors TBD]: Set-to-sequence ranking-based concept-aware learning path recommendation. arXiv:2306.04234 (2023).
15. [Authors TBD]: Dynamic knowledge graph learning neural network [full title TBD]. International Journal of Advanced Computer Science and Applications 17(10), paper 30. https://thesai.org/Downloads/Volume17No10/Paper_30-Dynamic_Knowledge_Graph_Learning_Neural_Network.pdf
16. [Authors TBD]: PersonaPath: [full title TBD]. In: Proc. AACL 2026 (long papers), paper 154 (2026). https://aclanthology.org/2026.aacl-long.154.pdf

---

## Appendix A. Mapping of paper claims to evidence

| Claim in paper | Section / table | Evidence file |
|---|---|---|
| G0 HR@5 0.96, C0 0.82, paired +0.14 [+0.06, +0.24] | 5.1, Table 4 | [evidence-rq1/results/20261125-rerun/report.json](evidence-rq1/results/20261125-rerun/report.json) |
| Reference reliability: 23/50 identical lists, reference size 1–5 (mean 2.78), 12 profiles with alternatives | 4.2 | [evidence-rq1/inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx](evidence-rq1/inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx), columns *Số module*, *Phương án tương đương*, *Kết quả đối chiếu* |
| G0 and C0 ranking rules (Algorithm 1) | 4.2 | `frontend/src/features/platform-admin/rq1BenchmarkEngine.ts`, `runStep1PathwayAndRanking` |
| Supplementation transition (Algorithm 2) | 3.4 | `backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayRecalculationService.java`, `supplement` |
| RQ1 rerun reproduces identical numbers | 5.1 | [evidence-rq1/results/20261126-rerun/report.json](evidence-rq1/results/20261126-rerun/report.json) |
| RQ1 by-level results, 24 profiles with < 5 exact candidates | 5.1 | same report, `byRoleLevel`, `profilesWithFewerThan5ExactGraphCandidates` |
| RQ2 9 Dec 8-layer Neo4j vs. PostgreSQL (1k & 10k, 1,000 queries) | 5.2, Table 5a | [../data/rq2/rq2-defense-data.json](../data/rq2/rq2-defense-data.json), [../results/rq2/20261209-neo4j-vs-postgresql/result-1k.json](../results/rq2/20261209-neo4j-vs-postgresql/result-1k.json), [../results/rq2/20261209-neo4j-vs-postgresql/result-10k.json](../results/rq2/20261209-neo4j-vs-postgresql/result-10k.json), [evidence-rq2/results/20261209-neo4j-vs-postgresql/README.md](evidence-rq2/results/20261209-neo4j-vs-postgresql/README.md) |
| RQ2 24 Nov single runs (pilot) | 5.2, Table 5b | [evidence-rq2/results/20261124-standalone/](evidence-rq2/README.md) |
| RQ2 25 Nov three rounds (pilot) | 5.2, Table 5b | [evidence-rq2/results/20261125-rerun/summary.json](evidence-rq2/results/20261125-rerun/summary.json) |
| RQ2 26 Nov three rounds (pilot) | 5.2, Table 5b | [evidence-rq2/results/20261126-rerun/summary.json](evidence-rq2/results/20261126-rerun/summary.json) |
| Legacy service audit invalid for scaling | 6.2 | [evidence-rq2/results/20261122-current-service-audit/RESULTS.md](evidence-rq2/results/20261122-current-service-audit/RESULTS.md) |
| RQ3 trajectories, ΔD, strata, sensitivity | 5.3, Tables 6–8 | [evidence-rq3/results/20261125-r2-runtime-parity/report.json](evidence-rq3/results/20261125-r2-runtime-parity/report.json) |
| RQ3 rerun byte-identical | 5.3 | [evidence-rq3/results/20261126-rerun-verify/](evidence-rq3/README.md) |
| Significance tests and effect sizes | 5.4, Table 9 | [analysis/stats.json](analysis/stats.json), generated by [analysis/compute_stats.py](analysis/compute_stats.py) |
| Figure 5 trajectories and paired differences | 5.3, Figure 5 | [figures/figure5_rq3_trajectories.csv](figures/figure5_rq3_trajectories.csv), generated by [analysis/make_figure5.py](analysis/make_figure5.py) |

## Appendix B. Converting this draft

- **Target template.** Choose after selecting the venue: Springer LNCS (single column, usually 12–16 pages), IEEE conference (two columns, usually 6–8 pages), ACM `acmart` sigconf (two columns) or CEUR `ceurart` (single column, workshops). Always check the exact page limit in the call for papers.
- **Pandoc.** Word: `pandoc paper.md -o paper.docx --reference-doc=<template.docx>`. LaTeX/PDF: `pandoc paper.md -o paper.tex` and paste the body into the venue's LaTeX template; tables marked `Table: ...` become captions.
- **Before submission.** Draw Figures 1–4 (Figure 5 is generated by `analysis/make_figure5.py`); complete authors and affiliations; verify references [8]–[16]; resolve the two `[TODO]` notes (reviewer Jaccard agreement in 4.2, ethics confirmation); decide whether RQ2 stays a full section or becomes a short feasibility subsection if the page limit is tight; remove the draft status note and this appendix.

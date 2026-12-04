# Experiment 1 Recommendation relevance

Protocol version 0.4.1, 4 December 2026. Version 0.4 (revised to 0.4.1 the same day, before any official grading) is a new experiment registered before any v0.4 grading. The v0.3 run and its results stay as they are and are reported as the previous experiment. The v0.2 text below is kept as history.

## Protocol 0.4.1 (current, registered 2026-12-04; provisional result from one AI-assisted form)

**Why v0.4, and why 0.4.1**
1. In v0.3 the panel graded the methods' own cards against a need list the graph had computed. The form showed derived states, the needs `N1…` and each module's level. The second reviewer graded 2 on all 247 binding-matched cards: the panel may have matched levels to the list instead of judging content.
2. In the gold set, 118 of the 214 gaps (55%, in 32 of 50 profiles) are level gaps: the learner holds the skill at another level.
3. v0.4 lets the panel choose modules itself, from the whole catalog, without seeing any module level.
4. **0.4.1 (user decision, 2026-12-04, before any official grading) makes the comparison fair on four points:**
   - **Information.** Every method receives the gaps with their level, so withholding the level from the content method would make it a straw man. C+ (content with level) is added; G − C+ is the primary comparison. C (no level) is kept to measure the value of the level: C+ − C.
   - **Budget.** Every method recommends exactly five modules. G takes modules in step order; in v0.3 one G step could hold two alternatives and count once.
   - **Reference.** For each gap the panel writes every suitable module, with no limit, so a valid alternative is never counted as wrong. A separate, secondary "five to learn first" list measures prioritisation.
   - **Independence.** The form asks for a written commitment (no algorithm output, `rankings.json`, catalog bindings, AI or scripts) and start and end times. The page flags a form whose choices are nearly identical to the catalog bindings.
   - A pilot form for 0.4 (one reviewer, run `20261204-v04`) matched the catalog bindings on all 214 gaps. It is kept as a pilot and is not part of the results.

**What each party receives**

| | Learner gaps | Module levels | Other inputs |
|---|---|---|---|
| G | Skill × level | Yes (TEACHES bindings) | Prerequisite edges |
| C+ | Skill × level | No: module text is title, description and outcomes | none |
| C | Lacking skills only, no level | No | none |
| Panel | Skill × level, with the target outcomes of that level | **No**: random codes M01–M72 with title, description and outcomes; no level, skill or binding | Career goal (Application Developer and its level, with the level scope) and the level's requirements across Foundation / Intermediate / Advanced, marked met or missing |

- The gaps are the role-level requirements without official evidence or a passed baseline, derived from the raw facts; the engine checks that they equal the dataset gaps.
- Module text was scanned for level words before registration: two benign uses ("intermediate values", "expert users"), no text changed.

**Methods (five modules each)**

| Id | Recommendation |
|---|---|
| G | Gaps in prerequisite order; each step lists every module that TEACHES the gap; the first five modules in step order. |
| C+ | One TF-IDF query per gap (skill name, definition, outcomes of that level) against module text without the level; score = maximum cosine. No bindings or edges. |
| C | One query per lacking skill (name, definition, outcomes of all levels); otherwise as C+. |
| G0 | Exact-binding ablation on the gaps (reference). |
| R | Seeded random (sanity check). |

Seed `rq1-v04-20261204` (unchanged, so the codes M01… are the same as in 0.4). Engine: `frontend/src/features/platform-admin/rq1PanelEngineV4.ts`, shared by the page and `tools/rq1_v04.mjs`. Run `20261204-v041`: 50 profiles, 214 gaps (118 level gaps in 32 profiles).

**Reference: internal panel**
- One form, `RQ1_v041_Phieu_Chon_Module.xlsx`, the same for every reviewer: `Huong_dan`, `Tong_quan`, `Catalog_module`, `HS01`–`HS50`, `Nguoi_cham`.
- Part ②: for each gap `L01…`, the codes of every module that fills it at that level, or "Không". A blank cell is refused.
- Part ③: "if the learner can take only five modules", one code per row T1–T5 in learning order; fewer than five allowed, at least one required, no duplicates.
- `Nguoi_cham`: alias, date, catalog involvement, independence commitment (Có/Không), start and end time, transparency note.
- Two reviewers work independently. Agreement: identical gaps, mean Jaccard per gap, Cohen's κ over every gap × module decision; for part ③, identical ordered lists and mean Jaccard.
- A third member adjudicates every gap and every Top 5 where the two answers differ. The final form keeps the agreed answers.

**Metrics (against the adjudicated form)**
- **Gap coverage@5 (registered primary):** share of a profile's gaps that have at least one panel-chosen module in the method's five. Gaps marked "Không" are left out.
- Coverage / ceiling: covered gaps divided by min(5, gaps), the same ceiling for every method. Level-gap coverage@5.
- HR@5, P@5, recall of the chosen modules, nDCG@5 (binary).
- Against part ③ (secondary, descriptive): Top-5 overlap and order agreement (graded nDCG, gain 6 − panel rank). G's prerequisite order gives it an advantage here; this is reported, not tested.
- G by steps (v0.3 unit, alternatives included): reference only.
- **Paired analysis:** G − C+ (primary), C+ − C, G − C, G − G0, G − R; 10,000 seeded bootstrap resamples of profiles, 95% percentile interval; wins/ties/losses on gap coverage.
- **Strata:** level gaps yes/no (32/18), pathway ≤5 vs >5 steps, Junior/Middle/Senior.
- **Diagnostics (catalog bindings, secondary):**
  - Panel vs catalog: of the chosen modules, how many are bound to the gap's skill at its level, the same skill at another level, or another skill; and how many gaps match the catalog set exactly.
  - Top-5 level match before grading: G 184/184 at the right level (some profiles have fewer than five modules); C+ 127/250, 50 same skill other level, 73 other skill; C 78/250, 141, 31; G0 184/250; R 15/250.

**Hypotheses**
- H1 (primary): G − C+ gap coverage@5 > 0 (the 95% interval excludes 0).
- H2: C+ − C gap coverage@5 > 0: knowing the level helps even without the graph.
- H3: the G − C+ difference is larger in profiles with level gaps.
- H4 (descriptive): most panel choices are bound to the gap's skill at the gap's level.

**Known limitations to report**
- The panel is internal, not independent experts; one role and one synthetic cohort.
- The gaps are given, not judged by the panel; v0.4.1 tests recommendation, not gap detection.
- Module titles and outcomes may still hint at depth; the task is level-blind only on labels.
- The independence commitment is self-reported.
- C and C+ are one content-based design; another text representation could do better.

**Commands**
```sh
node documents/research/tools/rq1_v04.mjs form 20261204-v041                                  # already run
node documents/research/tools/rq1_v04.mjs adjudicate 20261204-v041 <form-A.xlsx> <form-B.xlsx>
node documents/research/tools/rq1_v04.mjs score 20261204-v041 <form-A.xlsx> [<form-B.xlsx> [<adjudication.xlsx>]]
```

### Provisional results (run 20261204-v041, one AI-assisted form, accepted 2026-12-04)

**Status.** One form (alias UE-01) scored with `rq1_v04.mjs score 20261204-v041 inputs/RQ1_v041_UE-01.xlsx`. The form states its role as "AI-assisted reference assessment; not an independent expert" and leaves the independence commitment, start/end times and catalog involvement blank. The user accepted these figures as the provisional result on 2026-12-04. They are **not** the registered panel result: there is one reviewer, no adjudication, and the form is not independent. Input SHA-256 prefix `5a2879dbeb98`; `report.json` has `preliminary: true`.

**Naming.** The primary metric is presented as **Gap Hit Rate@5 (GHR@5)**: the share of a learner's gaps for which the five recommended modules include a module chosen for that gap ("tỷ lệ trúng Top 5 theo lỗ hổng"). It is the registered gap coverage@5 under a clearer name. Standard HR@5 (per learner) is still computed and reported in the appendix: it saturates (G, C+ and G0 all reach 100%).

| Method | GHR@5 | GHR@5 / ceiling | GHR@5 on level gaps | HR@5 (standard) | Top-5 overlap |
|---|---|---|---|---|---|
| G | **84.2%** | 93.1% | 84.7% | 100% | 70.5% |
| C+ | 69.2% | 76.8% | 71.4% | 100% | 54.0% |
| C | 47.9% | 52.3% | 44.3% | 92% | 40.0% |
| G0 | 86.3% | 96.0% | 85.9% | 100% | 77.1% |
| R | 5.5% | 7.0% | 4.2% | 26% | 5.0% |

| Paired difference (GHR@5, pp, 95% bootstrap CI) | All gaps | Level gaps | W / T / L |
|---|---|---|---|
| **G − C+ (H1)** | **+15.0 [9.9; 20.4]** | +13.3 [6.1; 21.5] | 24 / 25 / 1 |
| C+ − C (H2) | +21.3 [14.8; 28.5] | +27.1 [16.7; 38.2] | 29 / 21 / 0 |
| G − C | +36.3 [28.9; 44.0] | +40.4 [28.4; 52.7] | 39 / 11 / 0 |
| G − G0 | −2.1 [−4.1; −0.3] | −1.2 [−4.9; 2.8] | 1 / 41 / 8 |
| G − R | +78.7 [71.1; 85.8] | +80.5 [71.0; 89.4] | 50 / 0 / 0 |

- H1 and H2 are supported on this form. H3 is not: G − C+ is +10.4 pp in the 32 profiles with level gaps (84.1% vs 73.7%) and +23.1 pp in the 18 without (84.4% vs 61.3%).
- G − G0 is slightly negative: with five modules, G spends slots on alternative modules of the same gap. Scored by steps (v0.3 unit), G reaches 89.5%.
- Pathway length: >5 steps (n=15) G 54.3%, C+ 45.4%, C 29.3%; ≤5 steps (n=35) G 97.0%, C+ 79.4%, C 55.9%.
- Panel vs catalog (H4): 251/280 chosen modules at the gap's skill and level, 22 same skill other level, 7 other skill; 172/214 gaps equal the catalog set.
- Reading: knowing the level helps most (C+ ≫ C), the graph's bindings add to it (G > C+), and the prerequisite order adds nothing to coverage under a five-module budget.

## Protocol 0.3 (previous)

**Status:** scored on 2026-12-03 from one reviewer's form (`results/rq1/20261203-v03/report.json`). Preliminary until the open items under "Results" are closed.

**Why v0.2 changed**
1. G0 was not a traversal. It scored exact bindings 1/0 and broke ties by hash. It also padded short lists with random modules. The product pathway recommends ordered steps instead.
2. The reference was circular. The v0.2 shortlist reviewers saw the learning needs as `SKILL|LEVEL` codes, which are the same keys G0 matched.
3. In catalog v0.1, module outcomes copied the skill outcome sentences, which made text matching a copy test.

**Fixed inputs**
- The 50 held-out profiles (`gold50-profiles.jsonl`).
- Catalog v0.2 ([application-developer-v0.2](data/rq1/application-developer-v0.2/README.md)). It keeps the same ids and bindings, rewrites the module text in independent wording, and adds a traceability matrix.
- All methods receive the same learning needs. These are derived once, deterministically, from role requirements minus official evidence and baseline exemptions.

**Methods**

| Id | Method | Top 5 unit |
|---|---|---|
| G | Product pathway. Needs are ordered by the prerequisite/topological order; each step is one skill–knowledge pair with every TEACHES module as interchangeable alternatives. | First five steps. A shorter pathway is not padded. |
| G0 | Exact-binding ablation (v0.2 G0) | Five modules |
| C | TF-IDF content-based filtering. One query per need (skill name, definition, target outcomes, level); module score is the maximum cosine over the needs. It uses no bindings, edges or labels. | Five modules |
| R | Seeded random order (sanity check) | Five modules |

Seed `rq1-v03-20261203`. Engine: `frontend/src/features/platform-admin/rq1PanelEngine.ts`, shared by the page tab "RQ1 v0.3" and `tools/rq1_v03.mjs`.

**Reference: internal evaluation panel (blind pooled judging)**
- Each profile's pool is the union of the four methods' Top 5 modules (10–17 cards; 645 in total). Cards are shuffled with a seed and coded `P01…` per profile.
- The panel sees the role level, counts of achieved and exempt requirements, and the needs `N1…`, given as skill names, levels and outcome text without codes.
- The panel does not see module ids, skill codes, bindings, method names, ranks or scores.
- Rubric:
  - 2 = directly serves a current need.
  - 1 = supporting.
  - 0 = not suitable.
- Grade 2 must name the need code(s) it serves. Cards outside the pool are unjudged, not 0.
- The panel is made of project members. Members who built the catalog or the algorithm should not grade. If they do, this is disclosed. A second reviewer is used for linear-weighted κ, and a third member adjudicates disagreements. The final form records the adjudicated grades.

**Metrics** (per profile, then mean)
- **HR@5** (registered primary): 1 if at least one Top 5 unit is relevant.
- **Unit relevance for G steps:**
  - Lenient: at least one alternative is grade 2.
  - Strict: every alternative is grade 2.
  - Each is reported separately.
- **P@5:** relevant units / 5. Missing units count as non-relevant.
- **Need coverage@5:** share of the profile's needs that are covered by a grade-2 card in the Top 5 tagged with that need.
- **nDCG@5:** linear gain. For a G step the gain is the maximum grade among its alternatives. The ideal ranking comes from the judged pool. Not applicable when the ideal DCG is 0.
- **Paired analysis:** G−C, G−G0 and G−R; 10,000 seeded bootstrap resamples of profiles, 95% percentile interval; wins/ties/losses on need coverage.
- **Strata:** pathway ≤5 vs >5 steps (15/50 have >5), and Junior/Middle/Senior.

**Known limitations to report**
- HR@5 for G is expected to saturate: the catalog is mostly one module per skill–knowledge pair and G recommends all alternatives. Precision, strict hits, need coverage and the >5-step stratum carry the comparison.
- The panel is internal, not independent experts.
- There is one role.
- The catalog was not independently reviewed before the run.
- The v0.2 shortlist-agreement result (48/50 vs 41/50) is exploratory only.

**Commands**
```sh
node documents/research/tools/rq1_v03.mjs form 20261203-v03                       # already run
node documents/research/tools/rq1_v03.mjs score 20261203-v03 <final.xlsx> [reviewer2.xlsx]
```

---

### Results (run 20261203-v03, one reviewer, preliminary)

**Inputs.** 645/645 pool cards graded by reviewer `UE-01`:
- grades: 472 × 0, 159 × 1, 14 × 2;
- grade-2 cards occur in 12/50 profiles;
- there is no second form, so κ was not computed;
- open items:
  - the reviewer's involvement in building the catalog or algorithm is recorded as "Không xác định" (unknown);
  - the recorded grading date, 2026-12-02, is earlier than the form's issue date of 2026-12-03 and needs correcting by the reviewer.

**Registered analysis** (a unit is relevant when it has grade 2; `report.json`):

| Method | HR@5 | P@5 | Need coverage@5 | nDCG@5 (12 profiles with a grade-2 card) |
|---|---|---|---|---|
| G (pathway steps) | 0.22 | 0.044 | 0.049 | 0.740 |
| G0 (exact match) | 0.18 | 0.040 | 0.047 | 0.659 |
| C (TF-IDF) | 0.24 | 0.056 | 0.057 | 0.893 |
| R (random) | 0.04 | 0.008 | 0.013 | 0.106 |

For G, the strict step hit equals the lenient one on this run. 39 of the 171 G steps in Top 5 offer alternatives, but none of them made the difference between a hit and a miss.

| Paired difference (bootstrap 95% CI) | HR@5 | Need coverage@5 | Wins / ties / losses |
|---|---|---|---|
| G − C | −0.02 [−0.06, 0.00] | −0.009 [−0.020, 0.000] | 0 / 47 / 3 |
| G − G0 | +0.04 [0.00, 0.10] | +0.002 [−0.006, 0.010] | 2 / 47 / 1 |
| G − R | +0.18 [0.08, 0.30] | +0.036 [0.013, 0.064] | 9 / 41 / 0 |

**Answer to RQ1 on this run.**
- The graph pathway did not show higher Hit Rate@5 than content-based filtering: G − C = −0.02, CI [−0.06, 0.00].
- Both methods beat random.
- The results are limited by a ceiling: only 12 profiles had any grade-2 card, so no method could exceed HR@5 = 0.24.
- Strata (`report.json`): G = C in the ≤5-step stratum (0.11 each); C is higher in the >5-step stratum (0.53 vs 0.47, n = 15).

**Exploratory, decided after seeing the grades** (`posthoc.json`, `tools/rq1_v03_posthoc.mjs`):
- With grade ≥ 1 counted as relevant, HR@5 is G 0.84, G0 0.86, C 0.88 and R 0.30.
- P@5 is G 0.48 and C 0.52, with G − C = −0.044 [−0.080, −0.008].
- Grades against the catalog bindings:
  - Cards that TEACH a current need (same skill and level): 99 × 0, 134 × 1, 14 × 2.
  - Cards for a need's skill at another level: 50 × 0, 24 × 1, 0 × 2.
  - Unrelated cards: 323 × 0, 1 × 1, 0 × 2.
- The reviewer rejected nearly all unrelated cards. However, they gave grade 2 to only 6% of cards that teach a current need. This points to a strict reading of "directly meets" and is the main reason the registered metric is near its floor.

**Second reviewer (`second-reviewer.json`, `tools/rq1_v03_second.mjs`).**
- Reviewer `UE-02` graded 645/645 cards: 184 × 0, 208 × 1, 253 × 2. The grading date and catalog-involvement fields are blank.
- Agreement with `UE-01`: exact 0.34, linear-weighted κ = 0.18 (slight); 433 cards differ.
- `UE-02` graded all 247 cards that TEACH a current need as 2, and in 247/253 grade-2 cards the need code equals the catalog binding. They also gave grade 1 to 136 unrelated cards.
- `UE-02` alone:
  - HR@5 = 1.00 for G, G0 and C, and 0.34 for R.
  - G − C precision is +0.16 [0.10, 0.22] and need coverage is +0.13 [0.07, 0.18].
  - Because these grades coincide with the bindings that G is built from, this comparison measures agreement with the catalog more than an independent judgment. It is valid only if `UE-02` did not build or know the bindings, which is not yet disclosed.
- The two reviewers lead to opposite secondary conclusions. No final RQ1 result is claimed until a third person adjudicates the 433 disagreements (`adjudication/RQ1_v03_Phan_Xu.xlsx`).

**Before reporting as final:** a second independent form for κ and adjudication; the reviewer's correct grading date and catalog-involvement disclosure.

## Protocol 0.2 (history)

## Registered question

> How does the Recommendation Relevance (Hit Rate@5) of the Graph-Traversal algorithm compare to a baseline Content-Based Filtering approach for matching learning modules to skill gaps?

Source: [Version 3 research extracts](sources/version-3/research-scope-extract.md). Wording is unchanged. This protocol operationalizes initial module relevance, not actual learning gain.

## Study population and common inputs

One case: Application Developer, Junior/Middle/Senior. Create 500 distinct synthetic profiles: 450 development profiles and 50 held-out expert-labelled profiles. Select 5–10 pilot profiles from the 450, never from the final 50. Two or more real reviewers independently label the pilot and final profiles. Availability is reported by the project owner; no labels or expert approvals have yet been collected in this package.

Snapshot each profile after baseline and before Expert pathway review. Record synthetic organization/profile identity, selected Role/Level, exact Skill–knowledge–version requirements, compatible official evidence and baseline group outcomes. Derive initial learning needs through the current owner; a baseline pass is diagnostic, not official achievement. Do not expand unassessed prerequisite closure or consume Expert selections as model input. Primary module evaluation uses profiles with module-based needs; no-gap, missing-provision and certificate-only cases are retained in a separate coverage/robustness report.

Freeze a common candidate catalog of all benchmark-eligible same-organization synthetic module specifications with coherent versions. A later application adapter must also verify actual release and access conditions; benchmark eligibility never fabricates application publication. Do not prefilter this universe by exact profile gaps for the primary comparison. A module's revision/content version is pinned; repeated revisions are not duplicate recommendations. Existing catalog lookup filters by requested Skill and therefore needs a research export adapter, not blind reuse as the common candidate universe.

Stratify by Level, gap count and evidence history; freeze actual stratum counts after the catalog audit. Detect duplicate/near-duplicate requirement-and-evidence vectors before splitting. Do not count copied organization catalogs as independent domains. The observed development seed contains 270 documents, 237 Skill–knowledge pairs and 79 Skills, with 204 pairs having one module and 33 having two; these are seed observations, not final candidate counts. Those broader seed counts are historical context, not Application Developer counts. The rebuilt [catalog](data/rq1/application-developer-v0.1/README.md) has 20 skills and 72 specifications. Review specification suitability before freeze; complete lessons are outside scope.

## Proposed reproducible algorithms

The following are explicit v0.1 design proposals to pilot and freeze, not descriptions of an already implemented top-five model.

**G0 structured graph matching.** Traverse selected Role/Level requirements and verified module teaching mappings. Score a candidate 1 if its exact Skill–knowledge–version binding matches an established unmet initial requirement; otherwise score 0. Rank by score descending, then by a seeded hash of profile ID and module ID ascending. Seed and hash definition must be identical across reruns and shared for score ties in CBF. Return five distinct candidates when at least five exist. Nonmatching fill-ins remain visible and count against relevance; never fabricate additional valid modules. Keep traceable mapping reasons.

G0 is intentionally simple: it exposes the value of structured matching without inventing weights for centrality, time, price or mastery. It does not optimize a curriculum or prove a contribution from deep prerequisite traversal. Initial generation continues to retain all eligible alternatives in the application.

**C0 content-based filtering.** Fit TF-IDF on the frozen module corpus only. Proposed settings: English text, lowercase, word unigrams/bigrams, L2 normalization, no label-trained weights. Use module title, learning outcomes, scenario description and an explicit knowledge-level label. Build each gap vector from its skill name/description and level; average gap vectors with equal weight and normalize. Rank by cosine similarity and the same seeded tie rule. Document zero-vector cases; use the tie rule rather than invented scores. Audit language and text completeness before selecting final preprocessing. [T2](RELATED_WORK.md) describes the underlying library.

Remove machine IDs, embedded relation IDs and repeated seed/status boilerplate with one documented preprocessing rule. Keep genuine skill names and meaningful specification text: similarity on natural names is not itself leakage. Do not use graph edges, hidden labels or expert preferred ranks in C0. Fit neither preprocessing choices nor ranking parameters on gold50.

**Secondary control.** Apply the same exact-match filter to both G0 and C0, then compare their ordering within valid candidates. Report separately, including lists shorter than five. This distinguishes structured mapping effects from within-valid-set ranking. A seeded random catalog ranking may be added as a clearly labelled sanity check; no additional neural baseline is claimed.

## Human judgment and leakage controls

Use [EXPERT_ANNOTATION_GUIDE.md](EXPERT_ANNOTATION_GUIDE.md). Ratings: 0 irrelevant, 1 supporting, 2 directly suitable; grade 2 defines the relevant set. Up to five preferred modules are recorded separately, with equivalent acceptable modules allowed. Expert judgments inspect module descriptions, outcomes and scope, not an algorithm's output or a prefilled TEACHES answer key. Keep each independent rating and adjudication history.

**Open gate A1:** use the pilot to measure annotation effort, then choose complete-catalog judgments or a documented coverage strategy before official evaluation. Ranking candidates must remain the full common catalog even if judgments are pooled. No unjudged item becomes grade 0. If using a blind pool, include outputs from all compared methods and a documented control sample, label every returned top-five item, disclose pooling bias, and do not report full-catalog Recall/nDCG without sufficient judgments. Confirm at least one suitable candidate independently for each primary positive-query profile; no-gold-positive profiles are reported separately, not silently dropped after seeing scores. A revised judgment protocol is versioned before scoring the final run.

Pilot labels may refine instructions. Lock the algorithm and rubric before final labels are exposed to developers; record separate expert-label and algorithm-freeze timestamps. If changes are made after test exposure, mark results exploratory and obtain a fresh test set for any confirmatory claim.

## Metrics and analysis

Let P(u) be the returned top-five set and G(u) all grade-2 candidates under the final coverage protocol.

- HR@5 = mean over eligible profiles of `1[intersection(P(u),G(u)) is nonempty]`.
- Precision@5 = mean `number of grade-2 items in top five / 5` for the primary catalog with at least five candidates; missing recommendation slots score zero.
- Recall@5 = mean `hits / size(G(u))`, only where the relevant set is sufficiently judged and nonempty.
- Graded nDCG@5 uses **linear gain** `grade/log2(rank+1)`, divided by ideal DCG from the same judged candidate universe. Grade 1 contributes to graded gain, although it is not relevant for HR. IDCG=0 is reported as not applicable. Do not silently substitute exponential gain or average-tie library behavior for the deterministic ranking.

Example: gold A/B/C/D/E and prediction A/X/Y/Z/W produce a hit of 1, Precision 0.2 and Recall 0.2. This is a metric check, not a research result. HR can saturate in an easy catalog; report complementary metrics and candidate counts rather than selecting only the most favorable metric.

Compute paired G0–C0 differences on the same profiles. Proposed analysis: 10,000 seeded profile bootstrap resamples and 95% percentile intervals, plus win/tie/loss and Level-specific descriptive results. If profiles share a generating template, resample template clusters or disclose dependence. Fifty gold profiles are not 500 accuracy observations; one hit changes HR by two percentage points. Secondary metrics/controls are exploratory unless preregistered. Report no effect or worse performance without changing the success criterion.

## Artifacts and verification gates

Store versions under `data/rq1/<dataset-version>/` and runs under `results/rq1/<run-id>/`. The first run directory is `results/rq1/20261125-rerun/`. Required artifacts: catalog/profiles JSONL, split IDs, catalog review, preprocessing manifest, independent/adjudicated labels, full rankings or scores, per-profile metrics, paired analysis and exclusions. Use [DATA_AND_REPRODUCIBILITY.md](DATA_AND_REPRODUCIBILITY.md).

Before a final run require: exact identity/version/tenant checks; 500 distinct profiles and 450/50 split; pilot/test disjointness; real annotations with no fabricated metadata; metric hand cases; duplicate/zero-vector/tie/no-candidate behavior; full-catalog candidate parity; no label leakage; deterministic ranking rerun. Pilot source and real-adapter mapping must agree. Final readiness is blocked by unresolved A1, module-specification validation or missing labels, not passed by an attractive chart.

## Result boundary and observed shortlist agreement (rerun 25 November 2026)

Reference: for each of the 50 held-out profiles ([RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx](RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx)), the exact-ID intersection of the two reviewer priority lists (EX-9 and EX-10) in [RQ1_Golden_Set_50_Dong_Thuan.xlsx](RQ1_Golden_Set_50_Dong_Thuan.xlsx). The lists were identical for 23 profiles and differed for 27. The 12 profiles with recorded equivalent alternatives are not credited for those alternatives.

Rerun: `node documents/research/tools/run_rq1_shortlist_agreement.mjs`. It loads the benchmark page's engine (`rq1BenchmarkEngine.ts`, `rq1Top5Reference.ts`), reads both workbooks, and writes [report.json](results/rq1/20261125-rerun/report.json) (per-profile top-5 lists, matches and paired bootstrap) and [run-manifest.json](results/rq1/20261125-rerun/run-manifest.json) (SHA-256 of workbooks, catalog fixtures and engine sources). The engine's own summary and the script's recomputation agree.

| Method | Profiles with at least one match | Hit Rate@5 | Mean exact matches | Precision@5 vs shortlist | Shortlist recall |
|---|---:|---:|---:|---:|---:|
| G0 structured graph matching | 48/50 | 96% | 2.30 | 0.460 | 0.836 |
| C0 content-based TF–IDF | 41/50 | 82% | 1.28 | 0.256 | 0.548 |
| G0 − C0 (paired, 95% bootstrap CI, 10,000 resamples) | +7 | +14 pp [+6, +24] | +1.02 [+0.72, +1.32] | — | +0.288 [+0.210, +0.369] |

- **Per profile:** G0 had more matches on 29 profiles, tied on 21, and had fewer on 0.
- **By level:**

  | Level | G0 Hit Rate@5 | C0 Hit Rate@5 |
  |---|---:|---:|
  | Junior | 17/17 | 14/17 |
  | Middle | 15/17 | 14/17 |
  | Senior | 16/16 | 13/16 |

- **G0 misses:** both are Middle profiles with 9 gaps (SYN-58C4FAE37081, SYN-58D3453003CF). All five G0 suggestions in each are exact gap modules, but the single consensus pick fell outside the five slots. 24 profiles have fewer than five exact-gap modules, so G0 fills the remaining slots by the deterministic tie rule.
- **Interpretation:** precision and recall here are relative to the consensus shortlist only. They are not the protocol's full-catalog Precision@5, Recall@5 or nDCG@5, which require complete 0/1/2 labels (open gate A1).

These figures operationalize agreement with the consensus shortlist (`RESEARCH_MANUSCRIPT.md`, Section 4.1) and do not estimate full-catalog recall across unjudged alternatives. The same role definitions build the catalog bindings that G0 matches on and the needs the reviewers saw, which favors G0. Expert relevance is not learning effectiveness; one Role cannot establish generalization to AI, IoT or all workforce occupations. References and positioning: [RELATED_WORK.md](RELATED_WORK.md).

## Catalog preparation update on 23 November 2026

The Application Developer web full-stack draft is structurally checked but not expert-approved or frozen. Module metadata separates synthetic benchmark availability from application release status; 500 draft profiles are available, with no human gold labels. CBF fields are title, description, learningOutcomes and knowledgeLevel, with the existing preprocessing rules. Exclude IDs, bindings, source/review metadata and excludedScope from CBF features. The documented G0 top-five adapter remains proposed and requires comparison with actual engine outputs; no prerequisite expansion is introduced to make the graph method appear stronger.

## Profile preparation update

[profiles-v0.1](data/rq1/profiles-v0.1/README.md) contains 450 development and 50 held-out inputs sampled with seed 20261123, balanced across role levels and gap/evidence strata. Pilot10 uses development only. The user authorized draft generation before expert catalog freeze; inputs are versioned and pinned, not final approved data. Same-role gap-set Jaccard >=0.8 is rejected across the cohort; this does not establish semantic independence. All 500 cases have 1–9 module-based needs; robustness cases outside this positive-query cohort remain separate future work. Two blank reviewer templates provide all 72 candidate rows per gold profile without prescribing final judgment coverage. No rankings or relevance labels have been generated. Full runtime admission parity remains unverified.

#!/usr/bin/env python3
"""RQ1 part A: objective constraint metrics for the top-5 lists of G0, C0 and BM25.

No human or LLM judgement is involved. Every metric is computed from the frozen
profile data (learning needs, official evidence, baseline results, target
requirements) and the catalog teaching bindings.

Run from documents/research/paper:
    python3 analysis/rq1_constraint_metrics.py

Writes evidence-rq1/results/20261213-constraint-metrics/{report.json, per-profile.csv}.

IMPORTANT for interpretation: G0 ranks modules whose binding matches a learning
need first, so it satisfies "on-target" by construction whenever enough matching
modules exist. These metrics therefore measure how often each method respects the
problem's constraints, not perceived relevance.
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_rq1_blind_pool as bp  # noqa: E402  (reuses data loading and BM25)

OUT = bp.ROOT / "evidence-rq1" / "results" / "20261213-constraint-metrics"
SEED = 20261212
RESAMPLES = 10_000
K = 5

# each module teaches exactly one (skill, level) group in this catalog
GROUP = {}
for b in bp.bindings:
    assert b["moduleId"] not in GROUP, "module with several bindings"
    GROUP[b["moduleId"]] = (b["skillId"], b["knowledgeLevel"])
OUTCOMES = {mid: tuple(m["learningOutcomes"]) for mid, m in bp.MOD.items()}

CATEGORIES = ["ON_TARGET", "REDUNDANT", "WRONG_LEVEL", "ALREADY_ACHIEVED", "BASELINE_PASSED", "NOT_REQUIRED"]


def classify(p: dict, top: list[str]) -> list[str]:
    needs = {(n["skillId"], n["knowledgeLevel"]) for n in p["learningNeeds"]}
    need_skills = {s for s, _ in needs}
    official = {(e["skillId"], e["knowledgeLevel"]) for e in p["officialEvidence"]}
    passed = {(o["skillId"], o["knowledgeLevel"]) for o in p["baselineObservations"] if o["outcome"] == "PASSED"}
    seen: set = set()
    labels = []
    for mid in top:
        g = GROUP[mid]
        if g in needs:
            labels.append("REDUNDANT" if g in seen else "ON_TARGET")
            seen.add(g)
        elif g[0] in need_skills:
            labels.append("WRONG_LEVEL")
        elif g in official:
            labels.append("ALREADY_ACHIEVED")
        elif g in passed:
            labels.append("BASELINE_PASSED")
        else:
            labels.append("NOT_REQUIRED")
    return labels


def metrics(p: dict, top: list[str]) -> dict:
    needs = {(n["skillId"], n["knowledgeLevel"]) for n in p["learningNeeds"]}
    lab = classify(p, top)
    covered = {GROUP[m] for m in top} & needs
    max_cover = min(len(needs), K)
    dup_pairs = sum(1 for i in range(len(top)) for j in range(i + 1, len(top))
                    if OUTCOMES[top[i]] == OUTCOMES[top[j]])
    c = Counter(lab)
    return {
        "needCoverage": len(covered) / max_cover,           # share of coverable needs that are covered
        "onTargetRate": c["ON_TARGET"] / K,                 # distinct needs taught at the exact level
        "violationRate": (K - c["ON_TARGET"] - c["REDUNDANT"]) / K,
        **{f"n_{k}": c[k] for k in CATEGORIES},
        "identicalOutcomePairs": dup_pairs,
        "firstModuleOnTarget": int(lab[0] == "ON_TARGET"),
    }


def paired(a, b, label):
    d = np.asarray(a, float) - np.asarray(b, float)
    rng = np.random.default_rng(SEED)
    boots = d[rng.integers(0, d.size, size=(RESAMPLES, d.size))].mean(axis=1)
    nz = d[d != 0]
    res = stats.wilcoxon(d, zero_method="wilcox") if nz.size else None
    ranks = stats.rankdata(np.abs(nz)) if nz.size else np.array([])
    rrb = float((ranks[nz > 0].sum() - ranks[nz < 0].sum()) / ranks.sum()) if nz.size else 0.0
    return {"comparison": label, "meanDifference": round(float(d.mean()), 4),
            "bootstrapCi95": [round(float(np.percentile(boots, 2.5)), 4), round(float(np.percentile(boots, 97.5)), 4)],
            "positive": int((d > 0).sum()), "zero": int((d == 0).sum()), "negative": int((d < 0).sum()),
            "pValue": float(res.pvalue) if res else 1.0, "rankBiserial": round(rrb, 3)}


def holm(rows):
    order = sorted(range(len(rows)), key=lambda i: rows[i]["pValue"])
    run = 0.0
    for r, i in enumerate(order):
        run = max(run, min(1.0, (len(rows) - r) * rows[i]["pValue"]))
        rows[i]["pHolm"] = run


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    methods = ("G0", "C0", "BM25")
    per = []
    for p in sorted(bp.gold, key=lambda x: x["profileId"]):
        r = bp.RES[p["profileId"]]
        tops = {"G0": r["g0Top5"], "C0": r["c0Top5"], "BM25": bp.bm25_rank(bp.bm25_query(p))[:K]}
        row = {"profileId": p["profileId"], "roleLevel": p["roleLevel"], "needs": len(p["learningNeeds"])}
        for m in methods:
            for k, v in metrics(p, tops[m]).items():
                row[f"{m}.{k}"] = v
            row[f"{m}.top5"] = ";".join(tops[m])
        per.append(row)

    def col(m, k, rows=per):
        return [r[f"{m}.{k}"] for r in rows]

    summary = {}
    for m in methods:
        s = {k: round(float(np.mean(col(m, k))), 4) for k in
             ("needCoverage", "onTargetRate", "violationRate", "identicalOutcomePairs", "firstModuleOnTarget")}
        s["violationsByType"] = {k: int(sum(col(m, f"n_{k}"))) for k in CATEGORIES}
        s["byLevel"] = {lv: {k: round(float(np.mean(col(m, k, [r for r in per if r["roleLevel"] == lv]))), 4)
                             for k in ("needCoverage", "onTargetRate", "violationRate")}
                        for lv in ("Junior", "Middle", "Senior")}
        summary[m] = s

    primary = [paired(col("G0", "needCoverage"), col("C0", "needCoverage"), "needCoverage G0 - C0"),
               paired(col("G0", "violationRate"), col("C0", "violationRate"), "violationRate G0 - C0")]
    holm(primary)
    secondary = [paired(col(a, k), col(b, k), f"{k} {a} - {b}")
                 for k in ("needCoverage", "violationRate") for a, b in (("G0", "BM25"), ("BM25", "C0"))]
    holm(secondary)

    report = {
        "runId": "20261213-constraint-metrics",
        "profiles": len(per), "k": K,
        "sources": {"G0/C0 top-5": "evidence-rq1/results/20261126-rerun/report.json",
                    "BM25": "analysis/build_rq1_blind_pool.py (k1=1.2, b=0.75)",
                    "profiles": "data/rq1/profiles-v0.1/gold50-profiles.jsonl"},
        "definitions": {
            "needCoverage": "|distinct needs (skill, level) taught by the top-5| / min(|needs|, 5)",
            "onTargetRate": "distinct needs taught at the exact level / 5",
            "violationRate": "modules that teach no need at its level / 5 (redundant second modules for a covered need are not violations)",
            "categories": "ON_TARGET, REDUNDANT (same need already covered higher), WRONG_LEVEL (needed skill, other level), "
                          "ALREADY_ACHIEVED (official evidence), BASELINE_PASSED (passed initial test), NOT_REQUIRED (not in target)",
            "identicalOutcomePairs": "pairs in the top-5 whose learning outcomes are word-for-word identical",
        },
        "caveat": "G0 satisfies on-target by construction when enough matching modules exist; this is a constraint check, not perceived relevance.",
        "summary": summary,
        "primaryTests": primary, "secondaryTests": secondary,
        "testMethod": "Wilcoxon signed-rank (two-sided, zero differences dropped), paired bootstrap 95% CI "
                      f"({RESAMPLES} resamples, seed {SEED}), Holm within each family",
    }
    (OUT / "report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    with (OUT / "per-profile.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(per[0]))
        w.writeheader()
        w.writerows(per)
    print(json.dumps({"summary": summary, "primary": primary, "secondary": secondary}, indent=1))


if __name__ == "__main__":
    main()

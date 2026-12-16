"""Paired tests for the RQ3 completion-cost analysis (Table 6b).

Reads evidence-rq3/results/20261213-completion-cost/per-profile.csv (written by
backend Rq3CompletionCost) and writes stats.json next to it: paired Wilcoxon
signed-rank tests (zero differences dropped), rank-biserial effect sizes and
per-stratum means. Bootstrap intervals come from the Java driver's report.json.
Hours are an illustration only: every policy has as many learning actions as
assessment attempts, so cost in hours = actions x (hours per module + hours per test).
"""
import csv
import json
import statistics as st
import sys
from pathlib import Path

from scipy.stats import wilcoxon

HERE = Path(__file__).resolve().parent
DIR = HERE.parent / "evidence-rq3" / "results" / "20261213-completion-cost"


def paired(rows, a, b):
    d = [float(r[a + "Cost"]) - float(r[b + "Cost"]) for r in rows]
    nz = [v for v in d if abs(v) > 1e-9]
    pos = sum(v > 0 for v in nz)
    neg = len(nz) - pos
    res = wilcoxon(nz)
    ranks = sorted(range(len(nz)), key=lambda i: abs(nz[i]))
    rank_of = {}
    i = 0
    while i < len(ranks):
        j = i
        while j + 1 < len(ranks) and abs(abs(nz[ranks[j + 1]]) - abs(nz[ranks[i]])) < 1e-12:
            j += 1
        for k in range(i, j + 1):
            rank_of[ranks[k]] = (i + j) / 2 + 1
        i = j + 1
    w_pos = sum(rank_of[k] for k in range(len(nz)) if nz[k] > 0)
    w_neg = sum(rank_of[k] for k in range(len(nz)) if nz[k] < 0)
    total = w_pos + w_neg
    return {
        "comparison": f"{a.upper()} - {b.upper()}",
        "meanDifference": round(st.mean(d), 4),
        "positive": pos, "zero": len(d) - len(nz), "negative": neg,
        "wilcoxonStatistic": float(res.statistic), "p": float(res.pvalue),
        "rankBiserial": round((w_pos - w_neg) / total, 4) if total else 0.0,
    }


def main():
    rows = list(csv.DictReader(open(DIR / "per-profile.csv", encoding="utf-8")))
    out = {"source": "per-profile.csv", "profiles": len(rows),
           "tests": [paired(rows, "s0", "a0"), paired(rows, "a0", "s1")], "strata": {}}
    groups = {
        "HAS_UNACHIEVED_PREREQUISITES": [r for r in rows if int(r["unachievedPrerequisiteCount"]) > 0],
        "ALL_PREREQUISITES_ALREADY_ACHIEVED": [r for r in rows if int(r["unachievedPrerequisiteCount"]) == 0],
    }
    for lvl in ("Junior", "Middle", "Senior"):
        groups[lvl] = [r for r in rows if r["roleLevel"] == lvl]
    for name, sub in groups.items():
        out["strata"][name] = {"n": len(sub), **{k.upper(): round(st.mean(float(r[k + "Cost"]) for r in sub), 2)
                                                for k in ("s0", "a0", "s1")}}
    acts = {k.upper(): round(st.mean(float(r[k + "LearningActions"]) for r in rows), 3) for k in ("s0", "a0", "s1")}
    out["meanLearningActions"] = acts
    out["learningEqualsAssessments"] = all(
        abs(float(r[k + "LearningActions"]) - float(r[k + "Assessments"])) < 1e-9 for r in rows for k in ("s0", "a0", "s1"))
    out["hoursIllustration"] = {
        "assumption": "2 h per module learning action, 1 h per assessment attempt (illustrative, not measured)",
        **{k: round(v * 3, 1) for k, v in acts.items()},
    }
    (DIR / "stats.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    json.dump(out, sys.stdout, indent=2)


if __name__ == "__main__":
    main()

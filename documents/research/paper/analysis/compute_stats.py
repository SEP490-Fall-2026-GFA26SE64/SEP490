"""Significance tests and effect sizes for paper.md (Section 5.4).

Reads only the per-profile results copied into the evidence folders and writes
analysis/stats.json. Run from documents/research/paper/:

    python3 analysis/compute_stats.py
"""
import csv
import json
from pathlib import Path

import numpy as np
from scipy import stats

HERE = Path(__file__).resolve().parent
PAPER = HERE.parent
RQ1 = PAPER / "evidence-rq1/results/20261125-rerun/report.json"
RQ3 = PAPER / "evidence-rq3/results/20261125-r2-runtime-parity/report.json"
# Completion view (added after the pilot, 13 Dec 2026): same learners, budget raised to 400 so every run finishes.
RQ3_COMPLETION = PAPER / "evidence-rq3/results/20261213-completion-cost/per-profile.csv"
SEED = 20261212
RESAMPLES = 10_000


def rank_biserial(diff):
    """Matched-pairs rank-biserial correlation for a Wilcoxon signed-rank test (zero differences dropped)."""
    d = np.asarray(diff, dtype=float)
    d = d[d != 0]
    if d.size == 0:
        return 0.0
    ranks = stats.rankdata(np.abs(d))
    w_pos, w_neg = ranks[d > 0].sum(), ranks[d < 0].sum()
    return float((w_pos - w_neg) / (w_pos + w_neg))


def wilcoxon(diff, label):
    d = np.asarray(diff, dtype=float)
    nonzero = int((d != 0).sum())
    res = stats.wilcoxon(d, zero_method="wilcox", alternative="two-sided", method="auto")
    rng = np.random.default_rng(SEED)
    idx = rng.integers(0, d.size, size=(RESAMPLES, d.size))
    boots = d[idx].mean(axis=1)
    return {
        "comparison": label,
        "n": int(d.size),
        "positive": int((d > 0).sum()),
        "zero": int((d == 0).sum()),
        "negative": int((d < 0).sum()),
        "meanDifference": round(float(d.mean()), 4),
        "medianDifference": round(float(np.median(d)), 4),
        "bootstrapCi95": [round(float(np.percentile(boots, 2.5)), 4), round(float(np.percentile(boots, 97.5)), 4)],
        "test": "Wilcoxon signed-rank (two-sided, zero differences dropped)",
        "nNonZero": nonzero,
        "statistic": float(res.statistic),
        "pValue": float(res.pvalue),
        "rankBiserial": round(rank_biserial(d), 3),
    }


def mcnemar_exact(a_only, b_only, label):
    n = a_only + b_only
    p = float(stats.binomtest(a_only, n, 0.5, alternative="two-sided").pvalue) if n else 1.0
    return {
        "comparison": label,
        "test": "Exact McNemar (binomial on discordant pairs, two-sided)",
        "discordantFirstOnly": a_only,
        "discordantSecondOnly": b_only,
        "pValue": p,
    }


def holm(results):
    order = sorted(range(len(results)), key=lambda i: results[i]["pValue"])
    m, running = len(results), 0.0
    for rank, i in enumerate(order):
        running = max(running, min(1.0, (m - rank) * results[i]["pValue"]))
        results[i]["pHolm"] = running


def main():
    rq1 = json.loads(RQ1.read_text())["perProfile"]
    g0_hit = np.array([p["g0Hit"] for p in rq1])
    c0_hit = np.array([p["c0Hit"] for p in rq1])
    matches = np.array([p["g0Matches"] - p["c0Matches"] for p in rq1])
    recall = np.array([p["g0ShortlistRecall"] - p["c0ShortlistRecall"] for p in rq1])

    rq3 = json.loads(RQ3.read_text())["profiles"]
    s0 = np.array([p["s0FinalTargetDistance"] for p in rq3])
    a0 = np.array([p["a0FinalTargetDistance"] for p in rq3])
    s1 = np.array([p["s1FinalTargetDistance"] for p in rq3])
    exposed = np.array([p["unachievedPrerequisiteCount"] > 0 for p in rq3])

    with RQ3_COMPLETION.open(encoding="utf-8") as fh:
        completion = {row["profileId"]: row for row in csv.DictReader(fh)}
    order = [p["profileId"] for p in rq3]
    c_s0 = np.array([float(completion[i]["s0Cost"]) for i in order])
    c_a0 = np.array([float(completion[i]["a0Cost"]) for i in order])
    c_s1 = np.array([float(completion[i]["s1Cost"]) for i in order])

    primary = [
        mcnemar_exact(int(((g0_hit == 1) & (c0_hit == 0)).sum()), int(((g0_hit == 0) & (c0_hit == 1)).sum()),
                      "RQ1 Hit@5: G0 vs C0"),
        wilcoxon(matches, "RQ1 exact matches: G0 - C0"),
        wilcoxon(s0 - a0, "RQ3 D(40): S0 - A0"),
        wilcoxon(a0 - s1, "RQ3 D(40): A0 - S1"),
        wilcoxon(c_s0 - c_a0, "RQ3 cost to completion: S0 - A0"),
        wilcoxon(c_a0 - c_s1, "RQ3 cost to completion: A0 - S1"),
    ]
    holm(primary)
    secondary = [
        wilcoxon(recall, "RQ1 shortlist recall: G0 - C0"),
        wilcoxon((s0 - a0)[exposed], "RQ3 D(40): S0 - A0, profiles with unachieved prerequisites"),
    ]
    out = {
        "generatedFrom": [str(RQ1.relative_to(PAPER)), str(RQ3.relative_to(PAPER)), str(RQ3_COMPLETION.relative_to(PAPER))],
        "bootstrapSeed": SEED,
        "bootstrapResamples": RESAMPLES,
        "note": "Units are profiles (50 for RQ1, 100 for RQ3). RQ3 values are per-profile means over 30 replicates. "
                "Holm adjustment covers six tests: the four pre-specified primary tests and the two RQ3 cost-to-completion tests "
                "added after the pilot (13 Dec 2026).",
        "primary": primary,
        "secondary": secondary,
    }
    (HERE / "stats.json").write_text(json.dumps(out, indent=2) + "\n")
    for r in primary + secondary:
        print(r["comparison"], {k: v for k, v in r.items() if k != "comparison"})


if __name__ == "__main__":
    main()

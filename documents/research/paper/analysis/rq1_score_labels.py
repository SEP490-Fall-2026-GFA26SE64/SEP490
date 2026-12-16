#!/usr/bin/env python3
"""RQ1 part B scoring: agreement between label sources and graded ranking metrics.

Label sources (any of):
  - a filled human workbook (.xlsx made by build_rq1_blind_pool.py)
  - an LLM run directory (contains labels.csv from rq1_llm_judge.py); the label of a
    (profile, module) is the median over repetitions
  - a CSV with columns profileId,moduleId,grade (e.g. adjudicated labels)

Run from documents/research/paper:

  # agreement (weighted kappa, Krippendorff ordinal alpha, confusion matrix)
  python3 analysis/rq1_score_labels.py agree A B [--out file.json]
  # within-LLM consistency across repetitions
  python3 analysis/rq1_score_labels.py reps LLM_DIR
  # nDCG@5 etc. for G0, C0, BM25 and the G0-graph ablation on the gold set
  python3 analysis/rq1_score_labels.py score LABELS [--out file.json]
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import statistics
import sys
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

import numpy as np
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_rq1_blind_pool as bp  # noqa: E402

K = 5
SEED = 20261212
RESAMPLES = 10_000


# ----------------------------------------------------------------------------- loading
def from_xlsx(path: Path) -> dict:
    from openpyxl import load_workbook
    wb = load_workbook(path, read_only=True, data_only=True)
    labels = {}
    for ws in wb.worksheets:
        if ws.title in ("Huong dan", "Tien do"):
            continue
        pid = "SYN-" + ws.title
        for row in ws.iter_rows(values_only=True):
            if len(row) > 8 and row[1] and str(row[1]).startswith("RQM-") and row[1] != "RQM-EXAMPLE":
                if row[8] is None:
                    raise ValueError(f"{path.name}: {ws.title} {row[1]} has no grade")
                labels[(pid, row[1])] = int(row[8])
    return labels


def from_llm_dir(path: Path) -> dict:
    reps = defaultdict(list)
    for r in csv.DictReader((path / "labels.csv").open(encoding="utf-8")):
        reps[(r["profileId"], r["moduleId"])].append(int(r["grade"]))
    return {k: int(statistics.median_low(v)) for k, v in reps.items()}


def load(src: str) -> dict:
    p = Path(src)
    if p.is_dir():
        return from_llm_dir(p)
    if p.suffix == ".xlsx":
        return from_xlsx(p)
    return {(r["profileId"], r["moduleId"]): int(r["grade"]) for r in csv.DictReader(p.open(encoding="utf-8"))}


# ----------------------------------------------------------------------------- agreement
def weighted_kappa(a, b, k=3):
    n = len(a)
    w = lambda i, j: 1 - (i - j) ** 2 / (k - 1) ** 2
    obs = Counter(zip(a, b))
    po = sum(v * w(i, j) for (i, j), v in obs.items()) / n
    ca, cb = Counter(a), Counter(b)
    pe = sum(ca[i] * cb[j] * w(i, j) for i in range(k) for j in range(k)) / n / n
    return (po - pe) / (1 - pe) if pe < 1 else 1.0


def cohen_kappa(a, b, k=3):
    n = len(a)
    po = sum(x == y for x, y in zip(a, b)) / n
    ca, cb = Counter(a), Counter(b)
    pe = sum(ca[i] * cb[i] for i in range(k)) / n / n
    return (po - pe) / (1 - pe) if pe < 1 else 1.0


def kripp_alpha_ordinal(units: list[list[int]], cats=(0, 1, 2)):
    """Krippendorff's alpha, ordinal metric; units = list of value lists (>=2 coders each)."""
    o = defaultdict(float)
    for vals in units:
        m = len(vals)
        if m < 2:
            continue
        for i, j in ((i, j) for i in range(m) for j in range(m) if i != j):
            o[(vals[i], vals[j])] += 1 / (m - 1)
    n_c = {c: sum(o[(c, k)] for k in cats) for c in cats}
    n = sum(n_c.values())

    def d2(c, k):
        lo, hi = min(c, k), max(c, k)
        return (sum(n_c[g] for g in cats if lo <= g <= hi) - (n_c[c] + n_c[k]) / 2) ** 2

    do = sum(o[(c, k)] * d2(c, k) for c in cats for k in cats)
    de = sum(n_c[c] * n_c[k] * d2(c, k) for c in cats for k in cats) / (n - 1)
    return 1 - do / de if de else 1.0


def agree(la: dict, lb: dict) -> dict:
    keys = sorted(set(la) & set(lb))
    a, b = [la[k] for k in keys], [lb[k] for k in keys]
    conf = {f"{i}->{j}": v for (i, j), v in sorted(Counter(zip(a, b)).items())}
    lv = {p["profileId"]: p["roleLevel"] for p in list(bp.gold) + list(bp.allp.values())}
    by = {}
    for level in ("Junior", "Middle", "Senior"):
        ks = [k for k in keys if lv.get(k[0]) == level]
        if len(ks) > 1:
            by[level] = {"items": len(ks), "weightedKappa": round(weighted_kappa([la[k] for k in ks], [lb[k] for k in ks]), 3)}
    return {"items": len(keys), "onlyInA": len(set(la) - set(lb)), "onlyInB": len(set(lb) - set(la)),
            "exactAgreement": round(sum(x == y for x, y in zip(a, b)) / len(keys), 3),
            "weightedKappaQuadratic": round(weighted_kappa(a, b), 3),
            "cohenKappa": round(cohen_kappa(a, b), 3),
            "krippendorffAlphaOrdinal": round(kripp_alpha_ordinal([[x, y] for x, y in zip(a, b)]), 3),
            "meanGradeA": round(float(np.mean(a)), 3), "meanGradeB": round(float(np.mean(b)), 3),
            "confusionAtoB": conf, "byLevel": by}


def reps_consistency(path: Path) -> dict:
    reps = defaultdict(dict)
    for r in csv.DictReader((path / "labels.csv").open(encoding="utf-8")):
        reps[(r["profileId"], r["moduleId"])][int(r["rep"])] = int(r["grade"])
    units = [list(v.values()) for v in reps.values()]
    rep_ids = sorted({r for v in reps.values() for r in v})
    pairs = {}
    for x, y in combinations(rep_ids, 2):
        ks = [k for k, v in reps.items() if x in v and y in v]
        pairs[f"rep{x}-rep{y}"] = round(weighted_kappa([reps[k][x] for k in ks], [reps[k][y] for k in ks]), 3)
    return {"items": len(units), "unanimous": sum(len(set(u)) == 1 for u in units),
            "krippendorffAlphaOrdinal": round(kripp_alpha_ordinal(units), 3), "pairwiseWeightedKappa": pairs}


# ----------------------------------------------------------------------------- ranking metrics
def gain(g):
    return 2 ** g - 1


def ndcg(top, grades: dict, pool_grades: list[int]):
    dcg = sum(gain(grades[m]) / math.log2(i + 2) for i, m in enumerate(top[:K]))
    ideal = sorted(pool_grades, reverse=True)[:K]
    idcg = sum(gain(g) / math.log2(i + 2) for i, g in enumerate(ideal))
    return dcg / idcg if idcg else 0.0


def ranking_metrics(top, grades, pool):
    pool_g = [grades[m] for m in pool]
    g = [grades[m] for m in top[:K]]
    n2 = sum(1 for x in pool_g if x == 2)
    return {"nDCG@5": ndcg(top, grades, pool_g),
            "P@5(>=1)": sum(x >= 1 for x in g) / K, "P@5(=2)": sum(x == 2 for x in g) / K,
            "HR@5(=2)": int(any(x == 2 for x in g)),
            "Recall@5(=2)": (sum(x == 2 for x in g) / n2) if n2 else None}


def g0_graph(p, g0_top, prereq):
    needs = {(n["skillId"], n["knowledgeLevel"]) for n in p["learningNeeds"]}
    teaches = {m: (s, lv) for (s, lv), ms in bp.TEACHES.items() for m in ms}
    exact = [m for m in g0_top if teaches[m] in needs]
    rest = [m for m in prereq if m not in exact] + [m for m in g0_top if m not in exact]
    out = []
    for m in exact + rest:
        if m not in out:
            out.append(m)
    return out[:K]


def paired(a, b, label):
    d = np.asarray(a, float) - np.asarray(b, float)
    rng = np.random.default_rng(SEED)
    boots = d[rng.integers(0, d.size, size=(RESAMPLES, d.size))].mean(axis=1)
    nz = d[d != 0]
    p = float(stats.wilcoxon(d, zero_method="wilcox").pvalue) if nz.size else 1.0
    ranks = stats.rankdata(np.abs(nz)) if nz.size else np.array([])
    rrb = float((ranks[nz > 0].sum() - ranks[nz < 0].sum()) / ranks.sum()) if nz.size else 0.0
    return {"comparison": label, "meanDifference": round(float(d.mean()), 4),
            "bootstrapCi95": [round(float(np.percentile(boots, 2.5)), 4), round(float(np.percentile(boots, 97.5)), 4)],
            "positive": int((d > 0).sum()), "zero": int((d == 0).sum()), "negative": int((d < 0).sum()),
            "pValue": p, "rankBiserial": round(rrb, 3)}


def holm(rows):
    order = sorted(range(len(rows)), key=lambda i: rows[i]["pValue"])
    run = 0.0
    for r, i in enumerate(order):
        run = max(run, min(1.0, (len(rows) - r) * rows[i]["pValue"]))
        rows[i]["pHolm"] = run


def score(labels: dict) -> dict:
    per = []
    missing = 0
    for p in sorted(bp.gold, key=lambda x: x["profileId"]):
        pid = p["profileId"]
        pool = bp.build_pool(p, True)
        if any((pid, m) not in labels for m in pool):
            missing += 1
            continue
        grades = {m: labels[(pid, m)] for m in pool}
        r = bp.RES[pid]
        tops = {"G0": r["g0Top5"], "C0": r["c0Top5"],
                "BM25": bp.bm25_rank(bp.bm25_query(p))[:K],
                "G0-graph": g0_graph(p, r["g0Top5"], bp.prereq_modules(p))}
        row = {"profileId": pid, "roleLevel": p["roleLevel"]}
        for name, top in tops.items():
            for k, v in ranking_metrics(top, grades, pool).items():
                row[f"{name}.{k}"] = v
        sl = r["shortlist"]
        row["oldShortlistShareGrade2"] = sum(grades[m] == 2 for m in sl) / len(sl)
        row["randomControlsMeanGrade"] = float(np.mean([grades[m] for m, s in pool.items() if "RANDOM" in s]))
        per.append(row)
    if not per:
        raise SystemExit("no gold profile is fully labelled")

    def col(name, k):
        return [r[f"{name}.{k}"] for r in per]

    summary = {}
    for name in ("G0", "C0", "BM25", "G0-graph"):
        s = {}
        for k in ("nDCG@5", "P@5(>=1)", "P@5(=2)", "HR@5(=2)", "Recall@5(=2)"):
            vals = [v for v in col(name, k) if v is not None]
            s[k] = round(float(np.mean(vals)), 4)
        summary[name] = s
    primary = [paired(col("G0", "nDCG@5"), col("C0", "nDCG@5"), "nDCG@5 G0 - C0")]
    secondary = [paired(col("G0", "nDCG@5"), col("BM25", "nDCG@5"), "nDCG@5 G0 - BM25"),
                 paired(col("BM25", "nDCG@5"), col("C0", "nDCG@5"), "nDCG@5 BM25 - C0"),
                 paired(col("G0-graph", "nDCG@5"), col("G0", "nDCG@5"), "nDCG@5 G0-graph - G0 (ablation)")]
    holm(secondary)
    return {"profilesScored": len(per), "profilesSkippedIncomplete": missing, "k": K,
            "gain": "2^grade - 1; IDCG over all judged modules in the profile's pool",
            "summary": summary, "primaryTest": primary, "secondaryTests": secondary,
            "oldShortlistMeanShareGrade2": round(float(np.mean([r["oldShortlistShareGrade2"] for r in per])), 4),
            "randomControlsMeanGrade": round(float(np.mean([r["randomControlsMeanGrade"] for r in per])), 4),
            "perProfile": per}


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("agree"); a.add_argument("a"); a.add_argument("b"); a.add_argument("--out")
    r = sub.add_parser("reps"); r.add_argument("dir"); r.add_argument("--out")
    s = sub.add_parser("score"); s.add_argument("labels"); s.add_argument("--out")
    args = ap.parse_args()
    if args.cmd == "agree":
        res = {"a": args.a, "b": args.b, **agree(load(args.a), load(args.b))}
    elif args.cmd == "reps":
        res = {"dir": args.dir, **reps_consistency(Path(args.dir))}
    else:
        res = {"labels": args.labels, **score(load(args.labels))}
    text = json.dumps(res, indent=2, ensure_ascii=False)
    if args.out:
        Path(args.out).write_text(text + "\n", encoding="utf-8")
    print(text if args.cmd != "score" else json.dumps({k: v for k, v in res.items() if k != "perProfile"}, indent=2))


if __name__ == "__main__":
    main()

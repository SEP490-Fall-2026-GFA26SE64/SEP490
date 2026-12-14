#!/usr/bin/env python3
"""Workbook for the human check of the LLM judge: 12 gold profiles (4 per level), rubric 0.3.1.

Run from documents/research/paper:
    python3 analysis/build_rq1_validation_subset.py

Writes evidence-rq1/blind-relabel/RQ1_Validation_Subset_12.xlsx (send to the human reviewer)
and KEY_DO_NOT_SEND/validation-key.csv. The pools are identical to the gold pools judged by the
LLM, so the human labels can be compared item by item with rq1_score_labels.py agree.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_rq1_blind_pool as bp  # noqa: E402

SUBSET_SEED = 20261214
PER_LEVEL = 4


def main():
    rng = random.Random(SUBSET_SEED)
    chosen = []
    for level in ("Junior", "Middle", "Senior"):
        ids = sorted(p["profileId"] for p in bp.gold if p["roleLevel"] == level)
        chosen += rng.sample(ids, PER_LEVEL)
    profiles = [p for p in bp.gold if p["profileId"] in chosen]
    pools = {p["profileId"]: bp.build_pool(p, True) for p in profiles}
    path = bp.OUT / "RQ1_Validation_Subset_12.xlsx"
    disp = bp.build_workbook(path, profiles, pools, "V (human check of LLM)", "Validation12", "RQ1 Validation",
                             rubric="0.3.1")
    bp.KEYDIR.mkdir(exist_ok=True)
    bp.write_key(bp.KEYDIR / "validation-key.csv", profiles, pools, {"V": disp})
    n = sum(len(v) for v in pools.values())
    print(f"{len(profiles)} profiles, {n} judgements -> {path}")
    print("profiles:", sorted(chosen))
    print("sha256:", bp.sha256(path))


if __name__ == "__main__":
    main()

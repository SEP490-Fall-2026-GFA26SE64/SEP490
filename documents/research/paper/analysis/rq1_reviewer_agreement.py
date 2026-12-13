"""Agreement between the two RQ1 reviewers (EX-9, EX-10).

Reads the raw top-5 submissions, checks that their exact-ID intersection
reproduces the consensus reference, and writes agreement statistics.
Usage: python3 analysis/rq1_reviewer_agreement.py   (run from the paper folder)
"""
import csv, json, statistics as st
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SUB = ROOT / "evidence-rq1/inputs/reviewer-submissions"
CONS = ROOT / "evidence-rq1/inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx"


def load(p):
    with open(p, encoding="utf-8-sig") as f:
        return {r["profileId"]: {x.strip() for x in r["selectedModuleIds"].split("|") if x.strip()}
                for r in csv.DictReader(f)}


a = load(SUB / "RQ1_GOLD50_TOP5_EX-9.csv")
b = load(SUB / "RQ1_GOLD50_TOP5_EX_10.csv")
assert set(a) == set(b) and len(a) == 50
ws = openpyxl.load_workbook(CONS, read_only=True).active
cons = {r[0]: {x.strip() for x in str(r[3]).split("|")}
        for r in list(ws.iter_rows(values_only=True))[1:] if r[0]}
mismatch = sorted(p for p in cons if cons[p] != a[p] & b[p])

per = []
for p in sorted(a):
    A, B = a[p], b[p]
    per.append({"profileId": p, "nEX9": len(A), "nEX10": len(B), "shared": len(A & B),
                "jaccard": len(A & B) / len(A | B), "overlap": len(A & B) / max(len(A), len(B))})
J = [r["jaccard"] for r in per]
five = [r["jaccard"] for r in per if max(r["nEX9"], r["nEX10"]) == 5]
out = {
    "profiles": len(per),
    "intersectionEqualsConsensus": not mismatch, "consensusMismatches": mismatch,
    "exactAgreement": sum(r["nEX9"] == r["nEX10"] == r["shared"] for r in per),
    "meanJaccard": round(st.mean(J), 3), "medianJaccard": round(st.median(J), 3), "minJaccard": round(min(J), 3),
    "meanOverlapAt5": round(st.mean(r["overlap"] for r in per), 3),
    "meanShared": round(st.mean(r["shared"] for r in per), 2),
    "meanListSize": {"EX-9": round(st.mean(r["nEX9"] for r in per), 2), "EX-10": round(st.mean(r["nEX10"] for r in per), 2)},
    "profilesWithAFiveModuleList": len(five), "meanJaccardThoseProfiles": round(st.mean(five), 3),
    "definitions": {"jaccard": "|A∩B|/|A∪B|", "overlapAt5": "|A∩B|/max(|A|,|B|), lists hold at most 5 modules"},
    "perProfile": per,
}
(SUB / "agreement.json").write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
print({k: v for k, v in out.items() if k != "perProfile"})

#!/usr/bin/env python3
"""RQ1 part B (NOT RUN, no budget as of 13/12/2026): blind, pooled relevance labels from an LLM judge (protocol v0.3.1).

The judge sees exactly what a human reviewer sees in the Excel workbook: the target
level's requirements with raw evidence, and the pooled modules in random order.
It never sees which method proposed a module, the system's computed learning needs,
requirement states or teaching bindings.

Run from documents/research/paper:

    # 1. inspect the prompts without calling the API (no SDK or credentials needed)
    python3 analysis/rq1_llm_judge.py --set pilot --dry-run

    # 2. real run (needs `pip install anthropic` and `ant auth login` or ANTHROPIC_API_KEY)
    python3 analysis/rq1_llm_judge.py --set pilot          # 5 calibration profiles x 3 reps
    python3 analysis/rq1_llm_judge.py --set gold           # 50 gold profiles  x 3 reps

Each (profile, repetition) is one request with its own module order. The run is
resumable: finished (profile, rep) pairs already in responses.jsonl are skipped.

Outputs: evidence-rq1/blind-relabel/llm-labels/<set>-<model>/
  prompts.jsonl     every prompt sent (or that would be sent), with SHA-256
  responses.jsonl   raw API responses
  labels.csv        one row per (profile, module, rep): grade, preferredRank, reason
  manifest.json     model, effort, seeds, rubric hash, counts, served-by models
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_rq1_blind_pool as bp  # noqa: E402

MODEL = "claude-opus-5-5"
EFFORT = "high"
REPS = 3
SEED = 20261213
RUBRIC_VERSION = "0.3.1"
OUTROOT = bp.OUT / "llm-labels"

SYSTEM = """Bạn là chuyên gia phát triển web full-stack, có kinh nghiệm đào tạo nhân viên. \
Nhiệm vụ: chấm độ phù hợp của từng module học tập cho một hồ sơ học viên synthetic, theo rubric dưới đây. \
Hãy tự xác định học viên còn thiếu gì từ yêu cầu của cấp mục tiêu và bằng chứng hiện có. \
Đánh giá dựa trên nội dung module (mô tả, learning outcomes, phạm vi, mức kiến thức). \
Thứ tự module là ngẫu nhiên và không phản ánh bất kỳ xếp hạng nào.

THANG ĐIỂM
2 — Ưu tiên: dạy trực tiếp một kỹ năng học viên còn thiếu, đúng mức kiến thức mà cấp mục tiêu yêu cầu; nên có trong lộ trình.
1 — Có ích một phần: liên quan một nhu cầu nhưng lệch mức kiến thức, chỉ phủ một phần, hoặc là kiến thức tiền đề có ích.
0 — Không phù hợp: không liên quan nhu cầu nào của hồ sơ, hoặc dạy nội dung học viên đã được công nhận chính thức.

QUY ƯỚC ĐỌC BẰNG CHỨNG
- "Đã có bằng chứng chính thức": kỹ năng ở mức đó đã được công nhận.
- "Đạt bài kiểm tra đầu vào": học viên đã chứng tỏ được kỹ năng ở mức đó nhưng chưa được công nhận chính thức.
- "Không đạt bài kiểm tra đầu vào" / "Chưa có dữ liệu": chưa chứng minh được kỹ năng ở mức đó.
- Mức F / I / A là các nhóm kiến thức độc lập: đạt mức cao không tự động công nhận mức thấp.

QUY TẮC BIÊN (đã thống nhất sau pilot, rubric 0.3.1)
1. Module dạy một nhóm (kỹ năng, mức) mà học viên đã đạt bài kiểm tra đầu vào: tối đa điểm 1.
2. Hai module tương đương cho cùng một nhu cầu: cả hai có thể nhận điểm 2. Không giới hạn số module điểm 2.
3. Module mức thấp hơn yêu cầu: thường là 1; có thể 2 nếu học viên chưa có cả mức thấp hơn và mức đó cũng được yêu cầu.
4. Module mức cao hơn yêu cầu hoặc mức không được yêu cầu: thường là 1 hoặc 0.
5. Module dạy prerequisite của một nhu cầu: thường là 1; chỉ 2 nếu chính nhóm đó cũng là nhu cầu chưa đạt.

ƯU TIÊN
Chọn tối đa 5 module (theo số thứ tự) mà bạn sẽ đưa vào lộ trình trước, phần tử đầu tiên là module học đầu tiên. \
Chỉ chọn module điểm 2, hoặc điểm 1 nếu không đủ module điểm 2. Có thể để danh sách rỗng.

Ghi lý do ngắn gọn (một câu, tiếng Việt) cho TỪNG module, nêu cụ thể kỹ năng và mức liên quan."""


def profile_block(p: dict) -> str:
    lines = [f"HỒ SƠ (cấp mục tiêu: {p['roleLevel']})",
             f"Vai trò: {bp.role['name']} ({bp.role['researchSpecialization']}). "
             f"Phạm vi cấp {p['roleLevel']}: {bp.LEVEL_SCOPE[p['roleLevel']]}",
             "", "Yêu cầu của cấp mục tiêu và bằng chứng hiện có:"]
    for i, req in enumerate(p["targetRequirements"], 1):
        s = bp.skills[req["skillId"]]
        lines.append(f"{i}. {s['name']} — {s['definition']} | Mức yêu cầu: {bp.LEVEL_VI[req['knowledgeLevel']]} | "
                     f"Bằng chứng: {bp.evidence_text(p, req['skillId'], req['knowledgeLevel'])}")
    return "\n".join(lines)


def module_block(order: list[str]) -> str:
    out = ["MODULE CẦN CHẤM:"]
    for i, mid in enumerate(order, 1):
        m = bp.MOD[mid]
        out.append(f"[M{i}] {m['title']} | Mức kiến thức: {bp.LEVEL_VI[m['knowledgeLevel']]}\n"
                   f"  Mô tả: {m['description']}\n"
                   f"  Learning outcomes: {' ; '.join(m['learningOutcomes'])}\n"
                   f"  Phạm vi bao gồm: {m.get('includedScope') or ''} | Loại trừ: {m.get('excludedScope') or ''}")
    return "\n".join(out)


def schema(n: int) -> dict:
    return {
        "type": "object",
        "properties": {
            "grades": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "module": {"type": "integer", "description": "Số thứ tự module, 1.." + str(n)},
                        "grade": {"type": "integer", "enum": [0, 1, 2]},
                        "reason": {"type": "string"},
                    },
                    "required": ["module", "grade", "reason"],
                    "additionalProperties": False,
                },
            },
            "preferred": {"type": "array", "items": {"type": "integer"}},
            "comment": {"type": "string"},
        },
        "required": ["grades", "preferred", "comment"],
        "additionalProperties": False,
    }


def validate(out: dict, n: int) -> list[str]:
    errs = []
    mods = [g["module"] for g in out["grades"]]
    if sorted(mods) != list(range(1, n + 1)):
        errs.append(f"modules graded {sorted(mods)} != 1..{n}")
    if len(out["preferred"]) > 5 or len(set(out["preferred"])) != len(out["preferred"]):
        errs.append("preferred must be <= 5 distinct positions")
    if any(not 1 <= x <= n for x in out["preferred"]):
        errs.append("preferred position out of range")
    return errs


def build_requests(which: str):
    if which == "gold":
        profiles = sorted(bp.gold, key=lambda x: x["profileId"])
        pools = {p["profileId"]: bp.build_pool(p, True) for p in profiles}
    else:
        pilot_ids = sorted(bp.splits["pilot10"])
        profiles = [bp.allp[i] for i in random.Random(f"{bp.SEED}|pilot").sample(pilot_ids, bp.PILOT_SIZE)]
        pools = {p["profileId"]: bp.build_pool(p, False) for p in profiles}
    reqs = []
    for p in profiles:
        for rep in range(1, REPS + 1):
            order = sorted(pools[p["profileId"]])
            random.Random(f"{SEED}|llm|{p['profileId']}|{rep}").shuffle(order)
            user = profile_block(p) + "\n\n" + module_block(order)
            reqs.append({"profileId": p["profileId"], "rep": rep, "order": order, "user": user,
                         "sha256": hashlib.sha256((SYSTEM + "\n\n" + user).encode()).hexdigest()})
    return reqs


def load_done(path: Path) -> set:
    if not path.exists():
        return set()
    return {(r["profileId"], r["rep"]) for r in map(json.loads, path.read_text().splitlines()) if r.get("ok")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--set", choices=["pilot", "gold"], required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    outdir = OUTROOT / f"{args.set}-{MODEL}"
    outdir.mkdir(parents=True, exist_ok=True)
    reqs = build_requests(args.set)
    with (outdir / "prompts.jsonl").open("w", encoding="utf-8") as f:
        for r in reqs:
            f.write(json.dumps({"profileId": r["profileId"], "rep": r["rep"], "order": r["order"],
                                "sha256": r["sha256"], "system": SYSTEM, "user": r["user"]},
                               ensure_ascii=False) + "\n")
    if args.dry_run:
        print(f"[dry-run] {len(reqs)} prompts written to {outdir/'prompts.jsonl'}")
        print(reqs[0]["user"][:1500])
        return

    import anthropic  # imported only for real runs

    client = anthropic.Anthropic()
    resp_path = outdir / "responses.jsonl"
    done = load_done(resp_path)
    for r in reqs:
        key = (r["profileId"], r["rep"])
        if key in done:
            continue
        n = len(r["order"])
        rec = {"profileId": r["profileId"], "rep": r["rep"], "sha256": r["sha256"], "order": r["order"],
               "requestedModel": MODEL, "at": datetime.now(timezone.utc).isoformat()}
        try:
            resp = client.beta.messages.create(
                model=MODEL,
                max_tokens=16000,
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
                output_config={"effort": EFFORT, "format": {"type": "json_schema", "schema": schema(n)}},
                system=SYSTEM,
                messages=[{"role": "user", "content": r["user"]}],
            )
        except anthropic.RateLimitError as e:
            print(f"rate limited on {key}; rerun later to resume: {e}")
            break
        except anthropic.APIStatusError as e:
            rec.update(ok=False, error=f"HTTP {e.status_code}: {e.message}")
        except anthropic.APIConnectionError as e:
            rec.update(ok=False, error=f"connection: {e}")
        else:
            rec.update(servedBy=resp.model, stopReason=resp.stop_reason,
                       usage=resp.usage.model_dump() if resp.usage else None,
                       raw=resp.model_dump(mode="json"))
            if resp.stop_reason != "end_turn":
                rec.update(ok=False, error=f"stop_reason={resp.stop_reason}")
            else:
                text = next(b.text for b in resp.content if b.type == "text")
                out = json.loads(text)
                errs = validate(out, n)
                rec.update(ok=not errs, output=out, errors=errs)
        with resp_path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        print(key, "ok" if rec.get("ok") else rec.get("error") or rec.get("errors"))

    # labels.csv from every successful response
    rows, served = [], {}
    for rec in map(json.loads, resp_path.read_text().splitlines()):
        if not rec.get("ok"):
            continue
        served[rec["servedBy"]] = served.get(rec["servedBy"], 0) + 1
        pref = {pos: i for i, pos in enumerate(rec["output"]["preferred"], 1)}
        for g in rec["output"]["grades"]:
            rows.append({"profileId": rec["profileId"], "moduleId": rec["order"][g["module"] - 1], "rep": rec["rep"],
                         "displayPos": g["module"], "grade": g["grade"], "preferredRank": pref.get(g["module"], ""),
                         "reason": g["reason"], "servedBy": rec["servedBy"]})
    with (outdir / "labels.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["profileId", "moduleId", "rep", "displayPos", "grade",
                                          "preferredRank", "reason", "servedBy"])
        w.writeheader()
        w.writerows(rows)
    manifest = {"set": args.set, "model": MODEL, "effort": EFFORT, "reps": REPS, "seed": SEED,
                "rubricVersion": RUBRIC_VERSION, "systemPromptSha256": hashlib.sha256(SYSTEM.encode()).hexdigest(),
                "requests": len(reqs), "successful": len({(r["profileId"], r["rep"]) for r in rows}),
                "labelRows": len(rows), "servedBy": served,
                "fallbackNote": "server-side fallback enabled; rows served by another model are flagged in servedBy",
                "poolSource": "analysis/build_rq1_blind_pool.py (same pools as the human workbooks)"}
    (outdir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main()

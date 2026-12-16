#!/usr/bin/env python3
"""Build the blind, pooled relevance-labelling workbooks for RQ1 (protocol v0.3).

Run from documents/research/paper:
    python3 analysis/build_rq1_blind_pool.py

Inputs (read only):
  ../data/rq1/profiles-v0.1/{gold50-profiles.jsonl, profiles.jsonl, splits.json}
  ../data/rq1/profiles-v0.1/catalog-snapshot/{modules.json, skills.json, role.json,
                                               teaching-bindings.json, prerequisites.json}
  evidence-rq1/results/20261126-rerun/report.json      (G0 / C0 top-5 and old shortlist)

Outputs (evidence-rq1/blind-relabel/):
  RQ1_Blind_Pool_Reviewer_A.xlsx, RQ1_Blind_Pool_Reviewer_B.xlsx   -> send to experts
  RQ1_Blind_Pool_Pilot_Calibration.xlsx                            -> send to experts (calibration)
  KEY_DO_NOT_SEND/pool-key.csv, KEY_DO_NOT_SEND/pilot-key.csv      -> coordinator only
  pool-manifest.json                                               -> seeds, counts, checksums

Pool per gold profile = union of
  G0 top-5, C0 top-5, old two-expert shortlist, BM25 top-5 (new lexical baseline),
  PREREQ (modules teaching prerequisites of the profile's needs, max 5),
  RANDOM (2 control modules drawn from the remainder of the catalog).
The workbook never shows which method proposed a module, the system's computed
"learning needs", requirement states, or teaching bindings.
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
import random
import re
from collections import Counter
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

SEED = 20261213
PROTOCOL_VERSION = "0.3-blind-pooled"
POOL_DEPTH = 5
PREREQ_CAP = 5
N_RANDOM = 2
PILOT_SIZE = 5

ROOT = Path(__file__).resolve().parents[1]           # .../paper
DATA = ROOT.parent / "data" / "rq1" / "profiles-v0.1"
CAT = DATA / "catalog-snapshot"
REPORT = ROOT / "evidence-rq1" / "results" / "20261126-rerun" / "report.json"
OUT = ROOT / "evidence-rq1" / "blind-relabel"
KEYDIR = OUT / "KEY_DO_NOT_SEND"

LEVEL_VI = {"FOUNDATION": "Nền tảng (F)", "INTERMEDIATE": "Trung cấp (I)", "ADVANCED": "Nâng cao (A)"}
LEVEL_WORDS = {"FOUNDATION": "introduces concepts interpretation bounded example",
               "INTERMEDIATE": "independent application checks stated workflow",
               "ADVANCED": "evaluation alternatives interacting constraints trade-offs"}


# ----------------------------------------------------------------------------- data
def load_jsonl(p: Path):
    return [json.loads(line) for line in p.read_text(encoding="utf-8").splitlines() if line.strip()]


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


modules = json.loads((CAT / "modules.json").read_text(encoding="utf-8"))
MOD = {m["id"]: m for m in modules}
skills = {s["id"]: s for s in json.loads((CAT / "skills.json").read_text(encoding="utf-8"))}
role = json.loads((CAT / "role.json").read_text(encoding="utf-8"))
LEVEL_SCOPE = {lv["name"]: lv["scope"] for lv in role["levels"]}
bindings = json.loads((CAT / "teaching-bindings.json").read_text(encoding="utf-8"))
TEACHES: dict[tuple[str, str], list[str]] = {}
for b in bindings:
    TEACHES.setdefault((b["skillId"], b["knowledgeLevel"]), []).append(b["moduleId"])
prereqs = json.loads((CAT / "prerequisites.json").read_text(encoding="utf-8"))

gold = load_jsonl(DATA / "gold50-profiles.jsonl")
allp = {p["profileId"]: p for p in load_jsonl(DATA / "profiles.jsonl")}
splits = json.loads((DATA / "splits.json").read_text(encoding="utf-8"))
report = json.loads(REPORT.read_text(encoding="utf-8"))
RES = {r["profileId"]: r for r in report["perProfile"]}
assert len(gold) == 50 and set(RES) == {p["profileId"] for p in gold}


# ----------------------------------------------------------------------------- BM25
TOKEN = re.compile(r"[a-z0-9]+")
STOP = set("a an the and or of to for in on with by from into this that it its is are be as at "
           "synthetic module specification concerns through case".split())


def tok(text: str) -> list[str]:
    return [t for t in TOKEN.findall(text.lower()) if t not in STOP and len(t) > 1]


def module_text(m: dict) -> str:
    return " ".join([m["title"], m["description"], " ".join(m["learningOutcomes"]),
                     m.get("includedScope") or ""])


DOCS = {mid: tok(module_text(m)) for mid, m in MOD.items()}
N_DOCS = len(DOCS)
AVGDL = sum(len(d) for d in DOCS.values()) / N_DOCS
DF = Counter(t for d in DOCS.values() for t in set(d))


def bm25_rank(query_tokens: list[str], k1=1.2, b=0.75) -> list[str]:
    q = Counter(query_tokens)
    scores = {}
    for mid, d in DOCS.items():
        tf = Counter(d)
        s = 0.0
        for t in q:
            if t not in tf:
                continue
            idf = math.log(1 + (N_DOCS - DF[t] + 0.5) / (DF[t] + 0.5))
            s += idf * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * len(d) / AVGDL))
        scores[mid] = s
    return sorted(scores, key=lambda m: (-scores[m], m))


def bm25_query(p: dict) -> list[str]:
    words = []
    for n in p["learningNeeds"]:
        s = skills[n["skillId"]]
        words += tok(f'{s["name"]} {s["definition"]} {LEVEL_WORDS[n["knowledgeLevel"]]}')
    return words


# ----------------------------------------------------------------------------- pool members
def hrank(profile_id: str, ids) -> list[str]:
    return sorted(ids, key=lambda m: hashlib.sha256(f"{profile_id}|{m}".encode()).hexdigest())


def exact_matches(p: dict) -> list[str]:
    ids = {m for n in p["learningNeeds"] for m in TEACHES.get((n["skillId"], n["knowledgeLevel"]), [])}
    return hrank(p["profileId"], ids)


def prereq_modules(p: dict) -> list[str]:
    official = {(e["skillId"], e["knowledgeLevel"]) for e in p["officialEvidence"]}
    groups = set()
    for n in p["learningNeeds"]:
        for e in prereqs:
            if (e["dependentSkillId"], e["dependentKnowledgeLevel"]) == (n["skillId"], n["knowledgeLevel"]):
                g = (e["prerequisiteSkillId"], e["prerequisiteKnowledgeLevel"])
                if g not in official:
                    groups.add(g)
    ids = {m for g in groups for m in TEACHES.get(g, [])}
    return hrank(p["profileId"], ids)[:PREREQ_CAP]


def build_pool(p: dict, gold_mode: bool) -> dict[str, dict]:
    pid = p["profileId"]
    sources: dict[str, dict] = {}

    def add(src: str, ids):
        for rank, mid in enumerate(ids, 1):
            sources.setdefault(mid, {})[src] = rank

    if gold_mode:
        r = RES[pid]
        add("G0", r["g0Top5"])
        add("C0", r["c0Top5"])
        add("OLD_SHORTLIST", r["shortlist"])
    else:  # pilot: no frozen G0/C0 run exists; use exact graph matches as a stand-in
        add("EXACT", exact_matches(p)[:POOL_DEPTH])
    add("BM25", bm25_rank(bm25_query(p))[:POOL_DEPTH])
    add("PREREQ", prereq_modules(p))
    rng = random.Random(f"{SEED}|random|{pid}")
    rest = sorted(set(MOD) - set(sources))
    add("RANDOM", rng.sample(rest, N_RANDOM))
    return sources


# ----------------------------------------------------------------------------- profile card (raw evidence only)
def evidence_text(p: dict, skill_id: str, level: str) -> str:
    off = {(e["skillId"], e["knowledgeLevel"]) for e in p["officialEvidence"]}
    base = {(o["skillId"], o["knowledgeLevel"]): o["outcome"] for o in p["baselineObservations"]}
    if (skill_id, level) in off:
        return "Đã có bằng chứng chính thức (đã được công nhận)"
    if base.get((skill_id, level)) == "PASSED":
        return "Đạt bài kiểm tra đầu vào (chưa được công nhận chính thức)"
    if base.get((skill_id, level)) == "FAILED":
        return "Không đạt bài kiểm tra đầu vào"
    return "Chưa có dữ liệu đánh giá"


# ----------------------------------------------------------------------------- workbook styling
FONT = "Arial"
F_BODY = Font(name=FONT, size=10)
F_BOLD = Font(name=FONT, size=10, bold=True)
F_TITLE = Font(name=FONT, size=14, bold=True)
F_H = Font(name=FONT, size=11, bold=True, color="FFFFFF")
F_MUTED = Font(name=FONT, size=9, color="64748B")
FILL_H = PatternFill("solid", fgColor="EA580C")
FILL_SUB = PatternFill("solid", fgColor="F1F5F9")
FILL_INPUT = PatternFill("solid", fgColor="FFF59D")
FILL_EX = PatternFill("solid", fgColor="FFF5EB")
THIN = Side(style="thin", color="CBD5E1")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="top", wrap_text=True)

MOD_HEADERS = ["STT", "Mã module", "Tên module", "Mức kiến thức", "Mô tả", "Learning outcomes",
               "Phạm vi bao gồm", "Phạm vi loại trừ", "ĐIỂM (0/1/2)", "ƯU TIÊN (1–5)", "Lý do / ghi chú"]
MOD_WIDTHS = [5, 18, 30, 14, 48, 48, 22, 22, 11, 11, 36]
GRADE_COL, PRIO_COL = 9, 10  # I, J


def hdr(ws, row: int, values, fill=FILL_H, font=F_H):
    for c, v in enumerate(values, 1):
        cell = ws.cell(row=row, column=c, value=v)
        cell.fill, cell.font, cell.alignment, cell.border = fill, font, CENTER, BOX


def write_profile_sheet(wb, p: dict, pool_order: list[str], title_prefix: str):
    pid = p["profileId"]
    ws = wb.create_sheet(pid.replace("SYN-", "")[:31])
    for i, w in enumerate(MOD_WIDTHS, 1):
        ws.column_dimensions[chr(64 + i)].width = w

    ws["A1"] = f"{title_prefix} — Hồ sơ {pid} — Cấp mục tiêu: {p['roleLevel']}"
    ws["A1"].font = F_TITLE
    ws["A2"] = (f"Vai trò mục tiêu: {role['name']} ({role['researchSpecialization']}). "
                f"Phạm vi cấp {p['roleLevel']}: {LEVEL_SCOPE[p['roleLevel']]}")
    ws["A2"].font, ws["A2"].alignment = F_BODY, WRAP
    ws.merge_cells("A2:K2")
    ws.row_dimensions[2].height = 30

    r = 4
    ws.cell(row=r, column=1, value="PHẦN 1 — YÊU CẦU CỦA VAI TRÒ VÀ BẰNG CHỨNG HIỆN CÓ (chỉ đọc)").font = F_BOLD
    r += 1
    hdr(ws, r, ["#", "Kỹ năng", "Định nghĩa kỹ năng", "Mức kiến thức yêu cầu", "Bằng chứng hiện có"],
        fill=FILL_SUB, font=F_BOLD)
    ws.merge_cells(start_row=r, start_column=5, end_row=r, end_column=8)
    for i, req in enumerate(p["targetRequirements"], 1):
        r += 1
        s = skills[req["skillId"]]
        vals = [i, s["name"], s["definition"], LEVEL_VI[req["knowledgeLevel"]],
                evidence_text(p, req["skillId"], req["knowledgeLevel"])]
        for c, v in enumerate(vals, 1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.font, cell.alignment, cell.border = F_BODY, WRAP, BOX
        ws.merge_cells(start_row=r, start_column=5, end_row=r, end_column=8)

    r += 2
    ws.cell(row=r, column=1,
            value="PHẦN 2 — MODULE CẦN CHẤM (thứ tự ngẫu nhiên, không phản ánh xếp hạng của bất kỳ phương pháp nào)"
            ).font = F_BOLD
    r += 1
    hdr(ws, r, MOD_HEADERS)
    first = r + 1
    for i, mid in enumerate(pool_order, 1):
        r += 1
        m = MOD[mid]
        vals = [i, mid, m["title"], LEVEL_VI[m["knowledgeLevel"]], m["description"],
                "\n".join(f"• {o}" for o in m["learningOutcomes"]),
                m.get("includedScope") or "", m.get("excludedScope") or "", None, None, None]
        for c, v in enumerate(vals, 1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.font, cell.border = F_BODY, BOX
            cell.alignment = CENTER if c in (1, 4, GRADE_COL, PRIO_COL) else WRAP
        for c in (GRADE_COL, PRIO_COL, 11):
            ws.cell(row=r, column=c).fill = FILL_INPUT
        ws.row_dimensions[r].height = 64
    last = r

    dv_g = DataValidation(type="list", formula1='"0,1,2"', allow_blank=True,
                          error="Chỉ nhập 0, 1 hoặc 2", errorTitle="Điểm không hợp lệ")
    dv_p = DataValidation(type="whole", operator="between", formula1="1", formula2="5", allow_blank=True,
                          error="Chỉ nhập số nguyên 1–5 (để trống nếu không xếp)", errorTitle="Ưu tiên không hợp lệ")
    ws.add_data_validation(dv_g)
    ws.add_data_validation(dv_p)
    dv_g.add(f"I{first}:I{last}")
    dv_p.add(f"J{first}:J{last}")

    r += 2
    ws.cell(row=r, column=1, value="Nhận xét chung (ví dụ: nhu cầu nào không có module phù hợp, hồ sơ có điểm bất hợp lý):"
            ).font = F_BOLD
    r += 1
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=11)
    ws.cell(row=r, column=1).fill = FILL_INPUT
    ws.cell(row=r, column=1).alignment = WRAP
    ws.row_dimensions[r].height = 48
    ws.freeze_panes = "A4"
    return ws.title, first, last


def write_instructions(wb, reviewer: str, kind: str, rubric: str = "0.3"):
    ws = wb.active
    ws.title = "Huong dan"
    ws.column_dimensions["A"].width = 26
    for col in "BCDEFGHIJK":
        ws.column_dimensions[col].width = 16
    lines = [
        (F_TITLE, f"RQ1 — Phiếu chấm độ phù hợp module (mù, theo pool) — {kind}"),
        (F_BODY, f"Protocol {PROTOCOL_VERSION}, rubric {rubric}. Vị trí người chấm: {reviewer}. Seed xáo trộn: {SEED}."),
        (F_BODY, ""),
        (F_BOLD, "Việc cần làm"),
        (F_BODY, "1. Mỗi tab (trừ 'Huong dan' và 'Tien do') là một hồ sơ học viên synthetic. Đọc PHẦN 1: yêu cầu của cấp mục tiêu và bằng chứng hiện có."),
        (F_BODY, "2. Tự xác định học viên còn thiếu gì. Phiếu KHÔNG cho biết hệ thống tính ra nhu cầu nào, và KHÔNG cho biết module do phương pháp nào đề xuất."),
        (F_BODY, "3. Ở PHẦN 2, chấm TỪNG module theo thang 0/1/2 ở cột ĐIỂM, dựa trên nội dung module (mô tả, outcomes, phạm vi)."),
        (F_BODY, "4. Cột ƯU TIÊN (tuỳ chọn nhưng khuyến khích): đánh số 1–5 cho tối đa 5 module bạn sẽ đưa vào lộ trình trước, 1 = học đầu tiên. Không lặp số trong cùng một hồ sơ."),
        (F_BODY, "5. Ghi lý do ngắn cho mọi module điểm 1, và cho mọi trường hợp bạn phân vân."),
        (F_BODY, "6. Làm độc lập. Không trao đổi với người chấm còn lại, nhóm phát triển, hay xem kết quả thuật toán cho đến khi nộp phiếu."),
        (F_BODY, ""),
        (F_BOLD, "Thang điểm"),
        (F_BODY, "2 — Ưu tiên: dạy trực tiếp một kỹ năng học viên còn thiếu, đúng mức kiến thức yêu cầu; nên có trong lộ trình."),
        (F_BODY, "1 — Có ích một phần: liên quan một nhu cầu nhưng lệch mức kiến thức, chỉ phủ một phần, hoặc là kiến thức tiền đề có ích."),
        (F_BODY, "0 — Không phù hợp: không liên quan nhu cầu nào của hồ sơ, hoặc dạy nội dung học viên đã được công nhận chính thức."),
        (F_BODY, ""),
        (F_BOLD, "Quy ước đọc bằng chứng"),
        (F_BODY, "• 'Đã có bằng chứng chính thức': kỹ năng ở mức đó đã được công nhận. • 'Đạt bài kiểm tra đầu vào': làm được bài kiểm tra ban đầu nhưng chưa được công nhận chính thức."),
        (F_BODY, "• 'Không đạt bài kiểm tra đầu vào' / 'Chưa có dữ liệu': chưa chứng minh được kỹ năng ở mức đó."),
        (F_BODY, "• Mức F / I / A là các nhóm kiến thức độc lập: đạt mức cao không tự động công nhận mức thấp."),
        (F_BODY, "• Hai module cùng dạy một nhu cầu đều có thể nhận điểm 2. Không có giới hạn số module điểm 2."),
    ] + ([
        (F_BODY, ""),
        (F_BOLD, "Quy tắc biên (rubric 0.3.1, thống nhất sau pilot)"),
        (F_BODY, "1. Module dạy nhóm (kỹ năng, mức) mà học viên đã ĐẠT bài kiểm tra đầu vào: tối đa điểm 1."),
        (F_BODY, "2. Module mức thấp hơn yêu cầu: thường 1. Module mức cao hơn hoặc mức không được yêu cầu: thường 1 hoặc 0."),
        (F_BODY, "3. Module dạy prerequisite của một nhu cầu: thường 1; chỉ 2 nếu chính nhóm đó cũng là nhu cầu chưa đạt."),
        (F_BODY, "4. Ưu tiên 1–5: chọn theo thứ tự nên học, KHÔNG theo thứ tự dòng trong phiếu."),
    ] if rubric == "0.3.1" else []) + [
        (F_BODY, ""),
        (F_BOLD, "Ô cần điền"),
        (F_BODY, "Chỉ điền vào các ô NỀN VÀNG: ĐIỂM, ƯU TIÊN, Lý do / ghi chú, và ô Nhận xét chung cuối mỗi tab. Không sửa nội dung khác, không đổi tên hay thứ tự tab."),
        (F_BODY, ""),
        (F_BOLD, "Ví dụ một dòng đã chấm (minh hoạ, không thuộc hồ sơ nào)"),
    ]
    for i, (f, t) in enumerate(lines, 1):
        c = ws.cell(row=i, column=1, value=t)
        c.font = f
    r = len(lines) + 1
    hdr(ws, r, MOD_HEADERS)
    ex = [1, "RQM-EXAMPLE", "Writing a filtered order report query", "Nền tảng (F)",
          "Retrieve and filter rows for a small order report.", "• Write a filtered SELECT\n• Explain the result set",
          "Relational data queries", "Schema design", 1, None,
          "Đúng kỹ năng còn thiếu nhưng hồ sơ cần mức I, module chỉ ở mức F"]
    for c, v in enumerate(ex, 1):
        cell = ws.cell(row=r + 1, column=c, value=v)
        cell.font, cell.border, cell.fill = F_BODY, BOX, FILL_EX
        cell.alignment = CENTER if c in (1, 4, GRADE_COL, PRIO_COL) else WRAP
    ws.row_dimensions[r + 1].height = 48
    r += 3
    ws.cell(row=r, column=1, value="Thông tin người chấm (điền khi nộp)").font = F_BOLD
    for j, lab in enumerate(["Họ tên", "Đơn vị / vị trí", "Số năm kinh nghiệm phù hợp",
                             "Có tham gia biên soạn catalog/hồ sơ không? (Có/Không)",
                             "Ngày bắt đầu chấm", "Ngày nộp"], 1):
        ws.cell(row=r + j, column=1, value=lab).font = F_BODY
        cell = ws.cell(row=r + j, column=2)
        cell.fill, cell.border = FILL_INPUT, BOX
        ws.merge_cells(start_row=r + j, start_column=2, end_row=r + j, end_column=5)


def write_progress(wb, sheets: list[tuple[str, str, int, int]]):
    ws = wb.create_sheet("Tien do", 1)
    widths = [6, 22, 18, 12, 12, 14]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[chr(64 + i)].width = w
    ws["A1"] = "Tiến độ chấm (tự cập nhật)"
    ws["A1"].font = F_TITLE
    hdr(ws, 3, ["#", "Tab / hồ sơ", "Cấp mục tiêu", "Số module", "Đã chấm", "Trạng thái"])
    for i, (tab, level, first, last) in enumerate(sheets, 1):
        r = 3 + i
        ws.cell(row=r, column=1, value=i)
        c = ws.cell(row=r, column=2, value=tab)
        c.hyperlink = f"#'{tab}'!A1"
        c.font = Font(name=FONT, size=10, color="257DE0", underline="single")
        ws.cell(row=r, column=3, value=level)
        ws.cell(row=r, column=4, value=last - first + 1)
        ws.cell(row=r, column=5, value=f"=COUNT('{tab}'!I{first}:I{last})")
        ws.cell(row=r, column=6, value=f'=IF(E{r}=D{r},"Xong",IF(E{r}=0,"Chưa","Đang chấm"))')
        for col in range(1, 7):
            cell = ws.cell(row=r, column=col)
            cell.border = BOX
            if col != 2:
                cell.font = F_BODY
    end = 3 + len(sheets)
    r = end + 2
    ws.cell(row=r, column=2, value="Tổng").font = F_BOLD
    ws.cell(row=r, column=4, value=f"=SUM(D4:D{end})").font = F_BOLD
    ws.cell(row=r, column=5, value=f"=SUM(E4:E{end})").font = F_BOLD
    c = ws.cell(row=r, column=6, value=f"=IF(D{r}=0,0,E{r}/D{r})")
    c.font, c.number_format = F_BOLD, "0.0%"
    ws.freeze_panes = "A4"


def build_workbook(path: Path, profiles: list[dict], pools: dict, reviewer: str, kind: str, title_prefix: str,
                   rubric: str = "0.3"):
    wb = Workbook()
    write_instructions(wb, reviewer, kind, rubric)
    rng = random.Random(f"{SEED}|order|{reviewer}|{kind}")
    order = sorted(profiles, key=lambda p: p["profileId"])
    rng.shuffle(order)
    sheets, display = [], {}
    for p in order:
        pid = p["profileId"]
        mods = sorted(pools[pid])
        random.Random(f"{SEED}|modules|{reviewer}|{pid}").shuffle(mods)
        tab, first, last = write_profile_sheet(wb, p, mods, title_prefix)
        sheets.append((tab, p["roleLevel"], first, last))
        display[pid] = {mid: i for i, mid in enumerate(mods, 1)}
    write_progress(wb, sheets)
    wb.save(path)
    return display


def write_key(path: Path, profiles, pools, displays: dict[str, dict]):
    srcs = sorted({s for pool in pools.values() for v in pool.values() for s in v})
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["profileId", "roleLevel", "moduleId", "moduleKnowledgeLevel", "sources"]
                   + [f"rank_{s}" for s in srcs] + [f"displayPos_{r}" for r in displays])
        for p in sorted(profiles, key=lambda x: x["profileId"]):
            pid = p["profileId"]
            for mid in sorted(pools[pid]):
                ranks = pools[pid][mid]
                w.writerow([pid, p["roleLevel"], mid, MOD[mid]["knowledgeLevel"], ";".join(sorted(ranks))]
                           + [ranks.get(s, "") for s in srcs] + [displays[r][pid][mid] for r in displays])


# ----------------------------------------------------------------------------- main
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    KEYDIR.mkdir(exist_ok=True)

    gold_pools = {p["profileId"]: build_pool(p, True) for p in gold}
    pilot_ids = sorted(splits["pilot10"])
    pilot = [allp[i] for i in random.Random(f"{SEED}|pilot").sample(pilot_ids, PILOT_SIZE)]
    pilot_pools = {p["profileId"]: build_pool(p, False) for p in pilot}

    outputs = {}
    displays = {}
    for rv in ("A", "B"):
        path = OUT / f"RQ1_Blind_Pool_Reviewer_{rv}.xlsx"
        displays[rv] = build_workbook(path, gold, gold_pools, rv, "Gold50", "RQ1 Gold50")
        outputs[path.name] = path
    pilot_path = OUT / "RQ1_Blind_Pool_Pilot_Calibration.xlsx"
    pilot_disp = {"PILOT": build_workbook(pilot_path, pilot, pilot_pools, "A+B (calibration)", "Pilot", "RQ1 Pilot")}
    outputs[pilot_path.name] = pilot_path

    write_key(KEYDIR / "pool-key.csv", gold, gold_pools, displays)
    write_key(KEYDIR / "pilot-key.csv", pilot, pilot_pools, pilot_disp)

    sizes = [len(v) for v in gold_pools.values()]
    src_count = Counter(s for pool in gold_pools.values() for v in pool.values() for s in v)
    only = Counter(next(iter(v)) for pool in gold_pools.values() for v in pool.values() if len(v) == 1)
    # coverage check: every method's top-5 is fully inside the pool
    for pid, r in RES.items():
        assert set(r["g0Top5"]) | set(r["c0Top5"]) | set(r["shortlist"]) <= set(gold_pools[pid])

    manifest = {
        "protocolVersion": PROTOCOL_VERSION,
        "createdOn": "2026-12-13",
        "seed": SEED,
        "poolDepth": POOL_DEPTH, "prereqCap": PREREQ_CAP, "randomControlsPerProfile": N_RANDOM,
        "bm25": {"k1": 1.2, "b": 0.75,
                 "documentText": "title + description + learningOutcomes + includedScope",
                 "queryText": "skill name + definition + knowledge-level words for each learning need"},
        "gold": {"profiles": len(gold), "totalJudgementsPerReviewer": sum(sizes),
                 "poolSize": {"min": min(sizes), "max": max(sizes), "mean": round(sum(sizes) / len(sizes), 2)},
                 "modulesProposedBySource": dict(src_count),
                 "modulesProposedOnlyBySource": dict(only)},
        "pilot": {"profiles": [p["profileId"] for p in pilot],
                  "totalJudgements": sum(len(v) for v in pilot_pools.values()),
                  "note": "Pilot uses EXACT graph matches (hash order) as a stand-in for G0; calibration only, never scored."},
        "inputs": {str(p.relative_to(ROOT.parent)): sha256(p) for p in
                   [DATA / "gold50-profiles.jsonl", DATA / "profiles.jsonl", DATA / "splits.json",
                    CAT / "modules.json", CAT / "skills.json", CAT / "role.json",
                    CAT / "teaching-bindings.json", CAT / "prerequisites.json", REPORT]},
        "outputs": {n: sha256(p) for n, p in outputs.items()},
        "keyFiles": {f"KEY_DO_NOT_SEND/{n}": sha256(KEYDIR / n) for n in ("pool-key.csv", "pilot-key.csv")},
    }
    (OUT / "pool-manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({k: manifest[k] for k in ("gold", "pilot")}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()

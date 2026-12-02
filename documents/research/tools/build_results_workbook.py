#!/usr/bin/env python3
"""Builds the research results workbook that ships with the Research Component Report.

Reads the official runs under documents/research/results/ and writes one .xlsx that anyone can open in Excel,
Google Sheets or LibreOffice: summary and detail sheets per RQ, plus a sheet naming the source runs and the
SHA-256 of each source file so a reader can check that the numbers come from those runs.

Usage (from the repository root):
  python3 documents/research/tools/build_results_workbook.py --lang en <out.xlsx>
  python3 documents/research/tools/build_results_workbook.py --lang vi <out.xlsx>
"""
import argparse
import hashlib
import json
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

RESULTS = Path(__file__).resolve().parents[1] / "results"
RQ1_RUN = "rq1/20261126-final"
RQ2_RUN = "rq2/20261126-final"
RQ3_RUN = "rq3/20261126-final"
RQ3_COMPLETION_RUN = "rq3/20261129-until-completion"
POLICIES = ("S0", "A0", "S1")

HEADER_FILL = PatternFill("solid", fgColor="FFE8E1")
TITLE_FONT = Font(bold=True, size=13)
BOLD = Font(bold=True)


def load(run, name="report.json"):
    return json.loads((RESULTS / run / name).read_text(encoding="utf-8"))


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class Text:
    """English and Vietnamese labels. Numbers, IDs and metric names stay the same in both."""

    def __init__(self, lang):
        self.vi = lang == "vi"

    def __call__(self, en, vi):
        return vi if self.vi else en


class Sheet:
    def __init__(self, wb, name, title, note=None):
        self.ws = wb.create_sheet(name)
        self.row = 1
        self.widths = {}
        self.ws.cell(self.row, 1, title).font = TITLE_FONT
        self.row += 1
        if note:
            cell = self.ws.cell(self.row, 1, note)
            cell.alignment = Alignment(wrap_text=False)
            self.row += 1
        self.row += 1

    def heading(self, text):
        self.ws.cell(self.row, 1, text).font = BOLD
        self.row += 1

    def table(self, header, rows, formats=None):
        """Writes a header row and data rows. formats maps column index to an Excel number format."""
        formats = formats or {}
        for c, h in enumerate(header, 1):
            cell = self.ws.cell(self.row, c, h)
            cell.font = BOLD
            cell.fill = HEADER_FILL
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            self._width(c, h, header=True)
        first = self.row
        self.row += 1
        for r in rows:
            for c, v in enumerate(r, 1):
                cell = self.ws.cell(self.row, c, v)
                if c - 1 in formats and isinstance(v, (int, float)):
                    cell.number_format = formats[c - 1]
                self._width(c, v)
            self.row += 1
        self.row += 1
        return first

    def _width(self, c, v, header=False):
        n = len(str(v)) if v is not None else 0
        n = min(n, 28 if header else 60)
        self.widths[c] = max(self.widths.get(c, 8), n + 2)

    def finish(self, freeze=None, autofilter_row=None, ncols=None):
        for c, w in self.widths.items():
            self.ws.column_dimensions[get_column_letter(c)].width = w
        if freeze:
            self.ws.freeze_panes = freeze
        if autofilter_row and ncols:
            self.ws.auto_filter.ref = f"A{autofilter_row}:{get_column_letter(ncols)}{self.row - 2}"


def ci_text(d, scale=1.0, digits=3, signed=True):
    f = (lambda x: f"{x * scale:+.{digits}f}") if signed else (lambda x: f"{x * scale:.{digits}f}")
    return f"{f(d['mean'])} [{f(d['ci95Low'])}, {f(d['ci95High'])}]"


# ---------------------------------------------------------------- sheets

def readme(wb, t, sources):
    s = Sheet(wb, t("00_README", "00_Gioi_thieu"),
              t("SEP490 Research Component Report: results workbook", "SEP490 Báo cáo Thành phần Nghiên cứu: file kết quả"),
              t(f"Generated {date.today().isoformat()} from the official runs listed below. Appendix A of the report.",
                f"Tạo ngày {date.today().isoformat()} từ các lần chạy chính thức liệt kê bên dưới. Phụ lục A của báo cáo."))
    s.heading(t("Sheets", "Các sheet"))
    s.table([t("Sheet", "Sheet"), t("Contents", "Nội dung"), t("Report table", "Bảng trong báo cáo")], [
        ["RQ1_Summary" if not t.vi else "RQ1_Tong_hop",
         t("G0 vs C0 agreement with the consensus shortlist; paired differences with 95% bootstrap CI; by role level",
           "Mức trùng của G0 và C0 với danh sách đồng thuận; hiệu ghép cặp kèm CI 95% bootstrap; theo cấp độ"), t("Table 10", "Bảng 10")],
        ["RQ1_Profiles" if not t.vi else "RQ1_50_Ho_so",
         t("The 50 held-out profiles: consensus shortlist, G0 and C0 top-5, matches", "50 hồ sơ giữ riêng: danh sách đồng thuận, top-5 của G0 và C0, số module trùng"), "—"],
        ["RQ2_Summary" if not t.vi else "RQ2_Tong_hop",
         t("Latency per graph size: median [min–max] over three rounds", "Độ trễ theo kích thước đồ thị: trung vị [min–max] qua ba vòng"), t("Table 11", "Bảng 11")],
        ["RQ2_Runs" if not t.vi else "RQ2_9_Lan_do",
         t("The nine measured runs (3 sizes × 3 rounds), 1,000 queries each", "Chín lần đo (3 kích thước × 3 vòng), mỗi lần 1.000 truy vấn"), "—"],
        ["RQ3_Budget" if not t.vi else "RQ3_Ngan_sach",
         t("Registered run: target distance D(b) by budget checkpoint, primary ΔD, secondary outcomes", "Run đã đăng ký: khoảng cách mục tiêu D(b) theo mốc ngân sách, ΔD chính, kết quả phụ"), t("Table 12", "Bảng 12")],
        ["RQ3_Sensitivity" if not t.vi else "RQ3_Do_nhay",
         t("Sensitivity grid of the registered run", "Lưới độ nhạy của run đã đăng ký"), "—"],
        ["RQ3_Strata" if not t.vi else "RQ3_Phan_tang",
         t("Results by role level, gap band, evidence history and prerequisite exposure", "Kết quả theo cấp độ, mức lỗ hổng, lịch sử bằng chứng và mức tiếp xúc tiên quyết"), "—"],
        ["RQ3_Learners" if not t.vi else "RQ3_100_Hoc_vien",
         t("The 100 simulated learners: final D per policy (mean over 30 replicates)", "100 học viên mô phỏng: D cuối của từng chính sách (trung bình 30 lần lặp)"), "—"],
        ["RQ3_Completion" if not t.vi else "RQ3_Hoan_thanh",
         t("Exploratory until-completion run: modules, retakes, total steps, stall rate, head-to-head", "Run khám phá chạy tới khi hoàn thành: module, thi lại, tổng số bước, tỷ lệ dậm chân, đối đầu"), t("Table 13", "Bảng 13")],
        ["RQ3_ExamMemory" if not t.vi else "RQ3_Nho_de",
         t("Exam-memory sensitivity rows of the until-completion run", "Các dòng độ nhạy nhớ đề của run chạy tới khi hoàn thành"), t("Table 14", "Bảng 14")],
    ])
    s.heading(t("Source runs and file checksums (SHA-256)", "Các lần chạy nguồn và mã kiểm tra file (SHA-256)"))
    s.table([t("Run", "Lần chạy"), t("File", "File"), "SHA-256"], sources)
    s.heading(t("Notes", "Ghi chú"))
    for line in (
        t("All data are synthetic: generated profiles, a 72-module catalog and generated graphs. RQ3 learners are a simulation model.",
          "Toàn bộ dữ liệu là tổng hợp: hồ sơ sinh, catalog 72 module và đồ thị sinh. Học viên RQ3 là mô hình mô phỏng."),
        t("RQ1 and RQ3 are deterministic: rerunning the tools gives the same numbers. RQ2 latency varies with machine load.",
          "RQ1 và RQ3 là tất định: chạy lại cho ra cùng con số. Độ trễ RQ2 thay đổi theo tải của máy."),
        t("Fractions are stored as numbers (0.96 = 96%) so they can be sorted, filtered and recalculated.",
          "Tỷ lệ được lưu dạng số (0,96 = 96%) để có thể sắp xếp, lọc và tính lại."),
    ):
        s.ws.cell(s.row, 1, "• " + line)
        s.row += 1
    s.widths[1] = 22
    s.widths[2] = 70
    s.finish()


def rq1(wb, t):
    r = load(RQ1_RUN)
    o, p, w = r["overall"], r["pairedDifferenceG0minusC0"], r["winsTiesLossesOnMatches"]
    mm = p["meanMatches"]
    precision = {k: mm[k] / 5 for k in ("mean", "ci95Low", "ci95High")}
    s = Sheet(wb, t("RQ1_Summary", "RQ1_Tong_hop"),
              t("RQ1: agreement of G0 and C0 top-5 with the consensus shortlist (50 held-out profiles)",
                "RQ1: mức trùng của top-5 G0 và C0 với danh sách đồng thuận (50 hồ sơ giữ riêng)"),
              t(f"Run {r['runId']}. Paired 95% percentile bootstrap over profiles, {r['bootstrapResamples']:,} resamples, seed {r['seedForBootstrap']}.",
                f"Run {r['runId']}. Bootstrap phân vị 95% ghép cặp trên hồ sơ, {r['bootstrapResamples']:,} lần lấy mẫu lại, seed {r['seedForBootstrap']}."))
    s.table([t("Metric", "Chỉ số"), "G0", "C0", t("G0 − C0 (mean)", "G0 − C0 (TB)"), "CI 95% low", "CI 95% high"], [
        [t("Profiles with ≥ 1 match", "Hồ sơ có ≥ 1 module trùng"), o["g0Hits"], o["c0Hits"], o["g0Hits"] - o["c0Hits"], None, None],
        ["Hit Rate@5", o["g0HitRateAt5"], o["c0HitRateAt5"], p["hitRateAt5"]["mean"], p["hitRateAt5"]["ci95Low"], p["hitRateAt5"]["ci95High"]],
        [t("Mean matches", "Số module trùng TB"), o["g0MeanMatches"], o["c0MeanMatches"], mm["mean"], mm["ci95Low"], mm["ci95High"]],
        [t("Precision@5 vs shortlist (= mean matches / 5)", "Precision@5 so với danh sách (= số trùng TB / 5)"),
         o["g0PrecisionAt5"], o["c0PrecisionAt5"], precision["mean"], precision["ci95Low"], precision["ci95High"]],
        [t("Shortlist recall", "Shortlist recall"), o["g0ShortlistRecall"], o["c0ShortlistRecall"],
         p["shortlistRecall"]["mean"], p["shortlistRecall"]["ci95Low"], p["shortlistRecall"]["ci95High"]],
    ], formats={1: "0.0000", 2: "0.0000", 3: "+0.0000;-0.0000;0", 4: "+0.0000;-0.0000;0", 5: "+0.0000;-0.0000;0"})
    s.table([t("Profiles: G0 more matches", "Hồ sơ G0 trùng nhiều hơn"), t("Tie", "Bằng nhau"), t("C0 more matches", "Hồ sơ C0 trùng nhiều hơn")],
            [[w["g0Better"], w["tie"], w["c0Better"]]])
    sizes = [len(x["shortlist"]) for x in r["perProfile"]]
    s.ws.cell(s.row, 1, t(f"Consensus shortlist size: mean {sum(sizes) / len(sizes):.2f}, min {min(sizes)}, max {max(sizes)}. "
                          "A profile with k shortlisted modules can reach Precision@5 of at most k/5.",
                          f"Độ dài danh sách đồng thuận: TB {sum(sizes) / len(sizes):.2f}, nhỏ nhất {min(sizes)}, lớn nhất {max(sizes)}. "
                          "Hồ sơ có k module trong danh sách chỉ đạt Precision@5 tối đa k/5."))
    s.row += 2
    s.heading(t("By role level", "Theo cấp độ"))
    s.table([t("Level", "Cấp độ"), t("Profiles", "Số hồ sơ"), "G0 Hit Rate@5", "C0 Hit Rate@5", t("G0 mean matches", "G0 số trùng TB"),
             t("C0 mean matches", "C0 số trùng TB"), "G0 Precision@5", "C0 Precision@5", "G0 shortlist recall", "C0 shortlist recall"],
            [[lvl, m["profiles"], m["g0HitRateAt5"], m["c0HitRateAt5"], m["g0MeanMatches"], m["c0MeanMatches"],
              m["g0PrecisionAt5"], m["c0PrecisionAt5"], m["g0ShortlistRecall"], m["c0ShortlistRecall"]]
             for lvl, m in r["byRoleLevel"].items()], formats={i: "0.0000" for i in range(2, 10)})
    s.finish()

    d = Sheet(wb, t("RQ1_Profiles", "RQ1_50_Ho_so"),
              t("RQ1: the 50 held-out profiles", "RQ1: 50 hồ sơ giữ riêng"),
              t("Module IDs are separated by commas. Matches count exact module IDs shared with the consensus shortlist.",
                "Mã module cách nhau bằng dấu phẩy. Số trùng đếm các mã module trùng đúng với danh sách đồng thuận."))
    header = [t("No.", "STT"), t("Profile ID", "Mã hồ sơ"), t("Role level", "Cấp độ"), t("Gap count", "Số lỗ hổng"),
              t("Consensus shortlist", "Danh sách đồng thuận"), "G0 top-5", "C0 top-5", t("G0 matches", "G0 số trùng"),
              t("C0 matches", "C0 số trùng"), "G0 shortlist recall", "C0 shortlist recall"]
    first = d.table(header, [[i + 1, x["profileId"], x["roleLevel"], x["gapCount"], ", ".join(x["shortlist"]),
                              ", ".join(x["g0Top5"]), ", ".join(x["c0Top5"]), x["g0Matches"], x["c0Matches"],
                              round(x["g0ShortlistRecall"], 4), round(x["c0ShortlistRecall"], 4)]
                             for i, x in enumerate(r["perProfile"])], formats={9: "0.0000", 10: "0.0000"})
    d.finish(freeze=f"C{first + 1}", autofilter_row=first, ncols=len(header))


def rq2(wb, t):
    summary = load(RQ2_RUN, "summary.json")
    runs = sorted(summary["files"].items(), key=lambda kv: (kv[1]["nodes"], kv[0]))
    s = Sheet(wb, t("RQ2_Summary", "RQ2_Tong_hop"),
              t("RQ2: latency of directed 3–5-hop shortest-path queries on Neo4j", "RQ2: độ trễ truy vấn đường đi ngắn nhất có hướng 3–5 bước trên Neo4j"),
              t("Each run: fresh isolated container, 50 warm-up and 1,000 measured queries. Three rounds per size with rotated order.",
                "Mỗi lần chạy: container tách biệt mới, 50 truy vấn khởi động và 1.000 truy vấn đo. Ba vòng mỗi kích thước, xoay thứ tự."))
    rows = []
    for nodes in sorted({v["nodes"] for _, v in runs}):
        xs = [v for _, v in runs if v["nodes"] == nodes]
        med = lambda k: sorted(v[k] for v in xs)[len(xs) // 2]
        rows.append([nodes, xs[0]["relationships"], len(xs),
                     med("p50Ms"), min(v["p50Ms"] for v in xs), max(v["p50Ms"] for v in xs),
                     med("p95Ms"), min(v["p95Ms"] for v in xs), max(v["p95Ms"] for v in xs),
                     med("meanMs"), min(v["meanMs"] for v in xs), max(v["meanMs"] for v in xs)])
    s.table([t("Nodes", "Số node"), t("Prerequisite edges", "Cạnh tiên quyết"), t("Runs", "Số lần chạy"),
             t("P50 median (ms)", "P50 trung vị (ms)"), "P50 min", "P50 max", t("P95 median (ms)", "P95 trung vị (ms)"), "P95 min", "P95 max",
             t("Mean: median (ms)", "Trung bình: trung vị (ms)"), t("Mean min", "TB min"), t("Mean max", "TB max")],
            rows, formats={i: "0.00" for i in range(3, 12)} | {0: "#,##0", 1: "#,##0"})
    s.finish()

    d = Sheet(wb, t("RQ2_Runs", "RQ2_9_Lan_do"), t("RQ2: the nine measured runs", "RQ2: chín lần đo"))
    header = [t("File", "File"), t("Scale", "Kích thước"), t("Nodes", "Số node"), t("Edges", "Số cạnh"), t("Neo4j version", "Phiên bản Neo4j"),
              t("Warm-ups", "Khởi động"), t("Measured", "Số truy vấn đo"), "P50 (ms)", "P95 (ms)", t("Mean (ms)", "TB (ms)"),
              "Min (ms)", "Max (ms)", t("Executed at (UTC)", "Thời điểm chạy (UTC)")]
    first = d.table(header, [[f, v["scale"], v["nodes"], v["relationships"], v["neo4jVersion"], v["warmups"], v["measured"],
                              v["p50Ms"], v["p95Ms"], v["meanMs"], v["minMs"], v["maxMs"], v["executedAt"]] for f, v in runs],
                    formats={i: "0.00" for i in range(7, 12)})
    d.finish(autofilter_row=first, ncols=len(header))


def rq3(wb, t):
    r = load(RQ3_RUN)
    cps = [str(c) for c in r["checkpoints"]]
    s = Sheet(wb, t("RQ3_Budget", "RQ3_Ngan_sach"),
              t("RQ3: registered run, target distance by budget checkpoint", "RQ3: run đã đăng ký, khoảng cách mục tiêu theo mốc ngân sách"),
              t(f"{r['profileCount']} learners × {r['replicates']} replicates, base seed {r['baseSeed']}, budget {r['budget']} units. "
                "D = share of target requirements without official evidence; lower is better. ΔD = S0 − A0; positive favours A0.",
                f"{r['profileCount']} học viên × {r['replicates']} lần lặp, seed gốc {r['baseSeed']}, ngân sách {r['budget']} đơn vị. "
                "D = tỷ lệ yêu cầu mục tiêu chưa có bằng chứng chính thức; càng thấp càng tốt. ΔD = S0 − A0; dương nghĩa là A0 tốt hơn."))
    s.table([t("Checkpoint (units)", "Mốc (đơn vị)"), "S0 D(b)", "A0 D(b)", "S1 D(b)", "ΔD (S0 − A0)",
             "S0 D_gap(b)", "A0 D_gap(b)", "S1 D_gap(b)", "ΔD_gap (S0 − A0)"],
            [[int(c), r["s0MeanTargetTrajectory"][c], r["a0MeanTargetTrajectory"][c], r["s1MeanTargetTrajectory"][c],
              r["s0MeanTargetTrajectory"][c] - r["a0MeanTargetTrajectory"][c],
              r["s0MeanGapTrajectory"][c], r["a0MeanGapTrajectory"][c], r["s1MeanGapTrajectory"][c],
              r["s0MeanGapTrajectory"][c] - r["a0MeanGapTrajectory"][c]] for c in cps],
            formats={i: "0.0000" for i in range(1, 9)} | {4: "+0.0000;-0.0000;0", 8: "+0.0000;-0.0000;0"})
    s.heading(t("Paired effects at budget 40 (95% bootstrap CI over learners)", "Hiệu ghép cặp tại ngân sách 40 (CI 95% bootstrap trên học viên)"))
    s.table([t("Effect", "Hiệu"), t("Mean", "TB"), "CI 95% low", "CI 95% high"], [
        [t("ΔD target, S0 − A0 (primary)", "ΔD mục tiêu, S0 − A0 (chính)")] + [r["deltaTargetDistanceA0vsS0"][k] for k in ("mean", "ci95Low", "ci95High")],
        [t("ΔD target, S1 − A0", "ΔD mục tiêu, S1 − A0")] + [r["deltaTargetDistanceA0vsS1"][k] for k in ("mean", "ci95Low", "ci95High")],
        [t("ΔD gap, S0 − A0", "ΔD lỗ hổng, S0 − A0")] + [r["deltaGapDistanceA0vsS0"][k] for k in ("mean", "ci95Low", "ci95High")],
    ], formats={1: "+0.0000;-0.0000;0", 2: "+0.0000;-0.0000;0", 3: "+0.0000;-0.0000;0"})
    s.table([t("A0 better than S0 (learners)", "A0 tốt hơn S0 (học viên)"), t("Tie", "Hòa"), t("A0 worse", "A0 kém hơn")],
            [[r["a0WinsOverS0"], r["a0TiesWithS0"], r["a0LossesToS0"]]])
    s.heading(t("Secondary outcomes per policy (3,000 runs each)", "Kết quả phụ theo chính sách (mỗi chính sách 3.000 lượt)"))
    keys = [("releaseRate", t("Pathway completion rate", "Tỷ lệ hoàn tất lộ trình")),
            ("meanBudgetUsed", t("Mean budget used", "Ngân sách dùng TB")),
            ("meanLearningActions", t("Mean learning actions", "Lượt học TB")),
            ("meanAssessmentAttempts", t("Mean assessment attempts", "Lượt đánh giá TB")),
            ("meanRetakes", t("Mean retakes", "Lượt thi lại TB")),
            ("meanFailedAttempts", t("Mean failed attempts", "Lượt trượt TB")),
            ("meanDistinctRemedialRequirements", t("Mean added prerequisites", "Tiên quyết được bổ sung TB")),
            ("meanDistinctAssignedModules", t("Mean assigned modules", "Module được giao TB")),
            ("meanReviewEvents", t("Mean expert review events", "Sự kiện chuyên gia review TB")),
            ("meanCostAmongGapAttainers", t("Mean cost among learners who closed the gap", "Chi phí TB ở học viên đã lấp lỗ hổng"))]
    sec = {x["policy"]: x for x in r["secondaryOutcomes"]}
    s.table([t("Outcome", "Kết quả")] + list(POLICIES), [[label] + [sec[p][k] for p in POLICIES] for k, label in keys],
            formats={1: "0.0000", 2: "0.0000", 3: "0.0000"})
    s.finish()

    g = Sheet(wb, t("RQ3_Sensitivity", "RQ3_Do_nhay"), t("RQ3: sensitivity grid (final D at each row's budget)", "RQ3: lưới độ nhạy (D cuối tại ngân sách của từng dòng)"))
    g.table([t("Setting", "Thiết lập"), "η", "λ", t("Assessment cost", "Chi phí đánh giá"), t("Budget", "Ngân sách"), t("Equal knowledge", "Kiến thức ban đầu bằng nhau"),
             "S0 D", "A0 D", "S1 D", "ΔD (S0 − A0)", "CI 95% low", "CI 95% high", "ΔD (S1 − A0)",
             t("S0 completion", "S0 hoàn tất"), t("A0 completion", "A0 hoàn tất"), t("S1 completion", "S1 hoàn tất")],
            [[x["label"], x["eta"], x["lambda"], x["assessmentCost"], x["budget"], x["equalKnowledge"],
              x["s0FinalTargetDistance"], x["a0FinalTargetDistance"], x["s1FinalTargetDistance"],
              x["deltaTargetDistanceA0vsS0"], x["deltaTargetCi95Low"], x["deltaTargetCi95High"], x["deltaTargetDistanceA0vsS1"],
              x["s0ReleaseRate"], x["a0ReleaseRate"], x["s1ReleaseRate"]] for x in r["sensitivityGrid"]],
            formats={i: "0.0000" for i in range(6, 16)})
    g.finish()

    st = Sheet(wb, t("RQ3_Strata", "RQ3_Phan_tang"), t("RQ3: results by stratum (budget 40)", "RQ3: kết quả theo phân tầng (ngân sách 40)"))
    for key, label in (("byRoleLevel", t("Role level", "Cấp độ")), ("byGapBand", t("Gap band", "Mức lỗ hổng")),
                       ("byEvidenceHistory", t("Evidence history", "Lịch sử bằng chứng")),
                       ("byPrerequisiteExposure", t("Prerequisite exposure", "Mức tiếp xúc tiên quyết"))):
        st.heading(label)
        st.table([label, t("Learners", "Số học viên"), t("Baseline D", "D baseline"), "S0 D", "A0 D", "S1 D", "ΔD (S0 − A0)",
                  "S0 D_gap", "A0 D_gap", "S1 D_gap", "ΔD_gap", t("S0 completion", "S0 hoàn tất"), t("A0 completion", "A0 hoàn tất"), t("S1 completion", "S1 hoàn tất")],
                 [[x["stratumKey"], x["profileCount"], x["baselineTargetDistance"], x["s0FinalTargetDistance"], x["a0FinalTargetDistance"],
                   x["s1FinalTargetDistance"], x["deltaTargetDistance"], x["s0FinalGapDistance"], x["a0FinalGapDistance"], x["s1FinalGapDistance"],
                   x["deltaGapDistance"], x["s0ReleaseRate"], x["a0ReleaseRate"], x["s1ReleaseRate"]] for x in r[key]],
                 formats={i: "0.0000" for i in range(2, 14)})
    st.finish()

    lr = Sheet(wb, t("RQ3_Learners", "RQ3_100_Hoc_vien"),
               t("RQ3: the 100 simulated learners (mean over 30 replicates, budget 40)", "RQ3: 100 học viên mô phỏng (trung bình 30 lần lặp, ngân sách 40)"))
    header = [t("Learner ID", "Mã học viên"), t("Role level", "Cấp độ"), t("Gap band", "Mức lỗ hổng"), t("Evidence history", "Lịch sử bằng chứng"),
              t("Target requirements", "Số yêu cầu mục tiêu"), t("Initial gaps", "Lỗ hổng ban đầu"), t("Baseline D", "D baseline"),
              "S0 D", "A0 D", "S1 D", "ΔD (S0 − A0)", "ΔD (S1 − A0)", "S0 D_gap", "A0 D_gap", "S1 D_gap",
              t("S0 completion", "S0 hoàn tất"), t("A0 completion", "A0 hoàn tất"), t("S1 completion", "S1 hoàn tất"),
              t("S0 budget used", "S0 ngân sách dùng"), t("A0 budget used", "A0 ngân sách dùng"), t("S1 budget used", "S1 ngân sách dùng"),
              t("A0 added prerequisites", "A0 tiên quyết bổ sung")]
    first = lr.table(header, [[x["profileId"], x["roleLevel"], x["gapBand"], x["evidenceHistoryStratum"], x["targetRequirementCount"],
                               x["initialGapCount"], x["baselineTargetDistance"], x["s0FinalTargetDistance"], x["a0FinalTargetDistance"],
                               x["s1FinalTargetDistance"], x["deltaTargetDistanceA0vsS0"], x["deltaTargetDistanceA0vsS1"],
                               x["s0FinalGapDistance"], x["a0FinalGapDistance"], x["s1FinalGapDistance"],
                               x["s0ReleaseRate"], x["a0ReleaseRate"], x["s1ReleaseRate"],
                               x["s0MeanBudgetUsed"], x["a0MeanBudgetUsed"], x["s1MeanBudgetUsed"], x["a0MeanSupplements"]]
                              for x in r["profiles"]], formats={i: "0.0000" for i in range(6, 22)})
    lr.finish(freeze=f"B{first + 1}", autofilter_row=first, ncols=len(header))

    c = load(RQ3_COMPLETION_RUN)["completion"]
    cols = [("meanAssignedModules", t("Assigned modules", "Module được giao")), ("meanRetakes", t("Retakes", "Thi lại")),
            ("meanTotalSteps", t("Total steps (mean)", "Tổng số bước (TB)")), ("medianTotalSteps", t("Total steps (median)", "Tổng số bước (trung vị)")),
            ("p90TotalSteps", t("Total steps (p90)", "Tổng số bước (p90)")), ("stallRate", t("Stall rate", "Tỷ lệ dậm chân")),
            ("meanWastedHours", t(f"Retake hours (at {c['hoursPerRetake']:g} h)", f"Giờ thi lại (giả định {c['hoursPerRetake']:g} giờ)")),
            ("completedCount", t("Completed runs", "Lượt hoàn tất")), ("safetyCapCount", t("Runs at safety cap", "Lượt chạm trần")),
            ("blockedCount", t("Blocked runs", "Lượt bị chặn"))]
    hc = Sheet(wb, t("RQ3_Completion", "RQ3_Hoan_thanh"),
               t("RQ3 exploratory: run until the pathway completes", "RQ3 khám phá: chạy tới khi lộ trình hoàn tất"),
               t(f"Same inputs, seeds and learner model; safety cap {c['safetyCap']:,} units. Total steps = {c['totalStepsDefinition']}. "
                 "Stall rate = retakes / total steps. Hours are an illustrative assumption.",
                 f"Cùng đầu vào, seed và mô hình học viên; trần an toàn {c['safetyCap']:,} đơn vị. Tổng số bước = số module khác nhau được giao + số lần thi lại. "
                 "Tỷ lệ dậm chân = số lần thi lại / tổng số bước. Số giờ là giả định minh họa."))
    hc.table([t("Policy", "Chính sách"), t("Runs", "Số lượt")] + [label for _, label in cols],
             [[o["policy"], o["runs"]] + [o[k] for k, _ in cols] for o in c["outcomes"]],
             formats={2: "0.00", 3: "0.00", 4: "0.00", 7: "0.0%", 8: "0.0"})
    hc.heading(t(f"Per-learner head-to-head on mean total steps (tie within {c['tieTolerance']} steps)",
                 f"Đối đầu theo từng học viên trên tổng số bước TB (chênh dưới {c['tieTolerance']} bước là hòa)"))
    hc.table([t("Comparison", "So sánh"), t("A0 fewer steps", "A0 ít bước hơn"), t("Tie", "Hòa"), t("A0 more steps", "A0 nhiều bước hơn"),
              t("Δ total steps, other policy − A0 (mean)", "Δ tổng số bước, chính sách kia − A0 (TB)"), "CI 95% low", "CI 95% high"],
             [[h["comparison"], h["a0Wins"], h["ties"], h["a0Losses"], h["deltaTotalSteps"]["mean"],
               h["deltaTotalSteps"]["ci95Low"], h["deltaTotalSteps"]["ci95High"]] for h in c["headToHead"]],
             formats={4: "+0.00;-0.00;0", 5: "+0.00;-0.00;0", 6: "+0.00;-0.00;0"})
    hc.heading(t("By role level", "Theo cấp độ"))
    hc.table([t("Level", "Cấp độ"), t("Learners", "Số học viên"), t("Policy", "Chính sách")] + [label for _, label in cols[:7]],
             [[st_["stratumKey"], st_["profileCount"], o["policy"]] + [o[k] for k, _ in cols[:7]]
              for st_ in c["byRoleLevel"] for o in st_["outcomes"]],
             formats={3: "0.00", 4: "0.00", 5: "0.00", 8: "0.0%", 9: "0.0"})
    hc.finish()

    em = Sheet(wb, t("RQ3_ExamMemory", "RQ3_Nho_de"),
               t("RQ3 exploratory: exam-memory sensitivity", "RQ3 khám phá: độ nhạy nhớ đề"),
               t(f"Finite question pool per skill and level, {c['optionCount']} options per question. After a 0/2 group the learner remembers "
                 "each question with probability μ and rules out the option they chose. The correct answer is never shown.",
                 f"Ngân hàng câu hỏi hữu hạn cho mỗi kỹ năng và cấp độ, {c['optionCount']} lựa chọn mỗi câu. Sau một nhóm 0/2, học viên nhớ "
                 "từng câu với xác suất μ và loại phương án mình đã chọn. Đáp án đúng không bao giờ được hiển thị."))
    em.table([t("Setting", "Thiết lập"), t("Pool size", "Số câu"), "μ", t("Policy", "Chính sách"), t("Assigned modules", "Module được giao"),
              t("Retakes", "Thi lại"), t("Total steps (mean)", "Tổng số bước (TB)"), t("Stall rate", "Tỷ lệ dậm chân"),
              t("Passes via elimination per run", "Lượt đậu nhờ loại trừ mỗi lượt chạy")],
             [[x["label"], x["poolSize"], x["memoryRate"], o["policy"], o["meanAssignedModules"], o["meanRetakes"],
               o["meanTotalSteps"], o["stallRate"], o["passesViaEliminationPerRun"]]
              for x in c["examMemorySensitivity"] for o in x["outcomes"]],
             formats={4: "0.00", 5: "0.00", 6: "0.00", 7: "0.0%", 8: "0.000"})
    em.finish()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=("en", "vi"), default="en")
    ap.add_argument("out")
    a = ap.parse_args()
    t = Text(a.lang)
    sources = []
    for run, files in ((RQ1_RUN, ["report.json"]), (RQ2_RUN, ["summary.json"]), (RQ3_RUN, ["report.json"]),
                       (RQ3_COMPLETION_RUN, ["report.json"])):
        for f in files:
            sources.append([run.split("/", 1)[1] + f" ({run.split('/')[0].upper()})", f, sha256(RESULTS / run / f)])
    wb = Workbook()
    wb.remove(wb.active)
    readme(wb, t, sources)
    rq1(wb, t)
    rq2(wb, t)
    rq3(wb, t)
    wb.save(a.out)
    print(f"Wrote {a.out} ({len(wb.sheetnames)} sheets: {', '.join(wb.sheetnames)})")


if __name__ == "__main__":
    main()

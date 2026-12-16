"""Figures 1-4 for paper.md.

Figure 1: architecture. Figure 2: graph schema with a real catalog example
(research-ad-0.1). Figure 3: pathway lifecycle. Figure 4: RQ2 latency summary
(mean, P50, P95) from the 9 December 2026 benchmark result files.

Figures 1-3 were checked on 13 December 2026 against the backend source
(RuleAssessmentDecision, RequirementPathwayRecalculationService, the Neo4j Cypher
relationship patterns) and documents/neo4j_schema.md. Run from documents/research/paper/:

    python3 analysis/make_figures_1_4.py
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

HERE = Path(__file__).resolve().parent
PAPER = HERE.parent
OUT = PAPER / "figures"
RQ2 = PAPER / "evidence-rq2/results/20261209-neo4j-vs-postgresql"
CATALOG = PAPER.parent / "data/rq1/application-developer-v0.1"

TEXT = "#191919"
TEXT_2 = "#666666"
LINE = "#8a8a8a"
GRID = "#e6e6e6"
FILL = {"client": "#eef4fc", "server": "#f5f5f5", "store": "#fff4ec",
        "node": "#f5f5f5", "skill": "#eef4fc", "module": "#eefaf6",
        "evidence": "#eefaf6", "warn": "#fff4ec"}
BLUE, ORANGE = "#257de0", "#f47230"

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "text.color": TEXT})


def box(ax, x, y, w, h, title, body="", fill="#f5f5f5", style="round,pad=0.02,rounding_size=0.06",
        lw=1.0, ls="-", title_size=9.5):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle=style, fc=fill, ec=LINE, lw=lw, ls=ls))
    if body:
        ax.text(x, y + h / 2 - 0.13, title, ha="center", va="top", weight="bold", size=title_size)
        ax.text(x, y + h / 2 - 0.40, body, ha="center", va="top", size=8, color=TEXT_2, linespacing=1.35)
    else:
        ax.text(x, y, title, ha="center", va="center", weight="bold", size=title_size)


def arrow(ax, p, q, label="", lpos=0.5, dx=0.0, dy=0.12, ls="-", rad=0.0, size=7.5):
    ax.add_patch(FancyArrowPatch(p, q, arrowstyle="-|>", mutation_scale=11, color=LINE, lw=1.1, ls=ls,
                                 connectionstyle=f"arc3,rad={rad}", shrinkA=2, shrinkB=2))
    if label:
        x = p[0] + (q[0] - p[0]) * lpos + dx
        y = p[1] + (q[1] - p[1]) * lpos + dy
        ax.text(x, y, label, ha="center", va="center", size=size, color=TEXT_2,
                bbox=dict(fc="white", ec="none", pad=1.0))


def canvas(w, h, xmax, ymax):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_xlim(0, xmax)
    ax.set_ylim(0, ymax)
    ax.axis("off")
    return fig, ax


def save(fig, name):
    for ext in ("png", "pdf"):
        fig.savefig(OUT / f"{name}.{ext}", dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def figure1():
    fig, ax = canvas(8.0, 4.4, 12, 6.6)
    box(ax, 6, 6.0, 4.0, 0.8, "Web client (React)", fill=FILL["client"], title_size=10)
    ax.add_patch(FancyBboxPatch((0.5, 2.75), 11, 2.2, boxstyle="round,pad=0.02,rounding_size=0.08",
                                fc=FILL["server"], ec=LINE, lw=1.0))
    ax.text(6, 4.62, "Back end (Spring Boot)", ha="center", va="center", weight="bold", size=10)
    for x, t in [(2.6, "Assessment\nscoring"), (6.0, "Pathway\ngeneration"), (9.4, "Pathway\nrecalculation")]:
        box(ax, x, 3.55, 2.9, 1.05, t, fill="white", title_size=9.5)
    for x, t, b in [(1.9, "Neo4j", "competency graph"),
                    (6.0, "PostgreSQL", "learners, assessments,\nevidence, pathways"),
                    (10.1, "MinIO", "private module content")]:
        box(ax, x, 0.85, 3.3, 1.1, t, b, FILL["store"], title_size=10)
    arrow(ax, (6, 5.58), (6, 4.97), "REST API", dx=0.75, dy=0)
    for x0, x1, lab in [(5.0, 1.9, "read"), (6.0, 6.0, "read / write"), (7.0, 10.1, "read / write")]:
        arrow(ax, (x0, 2.73), (x1, 1.42), lab, lpos=0.5, dy=0)
    save(fig, "figure1_architecture")


def figure2():
    cat = {name: json.loads((CATALOG / f"{name}.json").read_text())
           for name in ("skills", "modules", "teaching-bindings", "prerequisites", "requirements")}
    skills = {s["id"]: s for s in cat["skills"]}
    modules = {m["id"]: m for m in cat["modules"]}
    dep, pre = "MS-FS03", "MS-CORE03"
    req = next(r for r in cat["requirements"] if r["skillId"] == dep and r["roleLevel"] == "Middle")
    assert "INTERMEDIATE" in req["requiredKnowledgeLevels"]
    edge = next(p for p in cat["prerequisites"] if p["dependentSkillId"] == dep
                and p["dependentKnowledgeLevel"] == "INTERMEDIATE")
    assert edge["prerequisiteSkillId"] == pre and edge["prerequisiteKnowledgeLevel"] == "FOUNDATION"
    teach = [t["moduleId"] for t in cat["teaching-bindings"] if t["skillId"] == dep and t["knowledgeLevel"] == "INTERMEDIATE"]
    teach_pre = [t["moduleId"] for t in cat["teaching-bindings"] if t["skillId"] == pre and t["knowledgeLevel"] == "FOUNDATION"]
    assert len(teach) == 2 and len(teach_pre) == 1

    fig, ax = canvas(9.6, 4.8, 15.6, 7.4)
    bw = 4.0
    box(ax, 1.8, 6.4, 3.2, 1.0, ":TargetRole", "Application Developer", FILL["node"], title_size=10)
    box(ax, 1.8, 3.7, 3.2, 1.0, ":Level", "Middle", FILL["node"], title_size=10)
    box(ax, 7.0, 3.7, bw, 1.0, ":MicroSkill " + dep, skills[dep]["researchFocus"], FILL["skill"], title_size=10)
    box(ax, 7.0, 0.8, bw, 1.0, ":MicroSkill " + pre, skills[pre]["researchFocus"], FILL["skill"], title_size=10)
    arrow(ax, (1.8, 5.88), (1.8, 4.22), "HAS_LEVEL", dx=0, dy=0, size=8.5)
    arrow(ax, (3.42, 3.7), (4.98, 3.7), "REQUIRES_SKILL\n[INTERMEDIATE]", dy=0.78, size=8.5)
    arrow(ax, (7.0, 3.18), (7.0, 1.32), "HAS_SKILL_PREREQUISITE\n[INTERMEDIATE \u2192 FOUNDATION]", dx=0, dy=0, size=8.5)
    for y, mid in zip((5.6, 4.1), teach):
        box(ax, 13.2, y, 4.6, 1.0, ":LearningModule", modules[mid]["title"], FILL["module"], title_size=9.5)
        arrow(ax, (10.88, y), (9.02, 3.95 if y > 5 else 3.7))
    box(ax, 13.2, 0.8, 4.6, 1.0, ":LearningModule", modules[teach_pre[0]]["title"], FILL["module"], title_size=9.5)
    arrow(ax, (10.88, 0.8), (9.02, 0.8), "TEACHES\n[FOUNDATION]", dy=0.55, size=8.5)
    ax.text(9.9, 5.25, "TEACHES\n[INTERMEDIATE]", ha="center", va="center", size=8.5, color=TEXT_2)
    ax.text(13.2, 6.55, "two interchangeable modules", ha="center", size=8.5, style="italic", color=TEXT_2)
    save(fig, "figure2_graph_schema")


def figure3():
    fig, ax = canvas(9.8, 3.9, 16.4, 5.9)
    top, low, w, h = 4.1, 1.0, 2.6, 1.05
    xs = [1.4, 4.8, 8.2, 11.6, 15.0]
    box(ax, xs[0], top, w, h, "Baseline\nassessment", fill=FILL["node"])
    box(ax, xs[1], top, w, h, "Initial pathway", "one step per\nunmet requirement", FILL["node"])
    box(ax, xs[2], top, w, h, "Study module", fill=FILL["skill"])
    box(ax, xs[3], top, w, h, "Skill\nassessment", fill=FILL["skill"])
    box(ax, xs[4], top, w, h, "Official\nevidence", fill=FILL["evidence"])
    box(ax, xs[0], low, w, h, "Exempt", "no study step,\nno official evidence", FILL["warn"])
    box(ax, xs[3], low, 3.0, h + 0.1, "Prerequisite step", "added or reused;\ndependent step blocked", FILL["warn"])
    arrow(ax, (xs[0] + w / 2 + 0.02, top), (xs[1] - w / 2 - 0.02, top), "not passed", dy=0.78, size=8.5)
    arrow(ax, (xs[1] + w / 2 + 0.02, top), (xs[2] - w / 2 - 0.02, top))
    arrow(ax, (xs[2] + w / 2 + 0.02, top), (xs[3] - w / 2 - 0.02, top))
    arrow(ax, (xs[3] + w / 2 + 0.02, top), (xs[4] - w / 2 - 0.02, top), "main passed, no\nmissing prerequisite", dy=0.95, size=8.5)
    arrow(ax, (xs[0], top - h / 2 - 0.02), (xs[0], low + h / 2 + 0.02), "passed", dx=0.5, dy=0, size=8.5)
    arrow(ax, (xs[3], top - h / 2 - 0.02), (xs[3], low + h / 2 + 0.12),
          "prerequisite group failed,\nno official evidence", dx=1.45, dy=0, size=8.5)
    ax.annotate("", xy=(xs[2] + 0.4, top - h / 2 - 0.02), xytext=(xs[3] - 1.45, low + 0.2),
                arrowprops=dict(arrowstyle="-|>", color=LINE, lw=1.0, ls=(0, (3, 2)),
                                connectionstyle="arc3,rad=-0.25", shrinkA=2, shrinkB=2))
    ax.text(6.9, 1.55, "study and pass the\nprerequisite first", ha="center", size=8.5, color=TEXT_2)
    ax.annotate("", xy=(xs[2] + 0.3, top + h / 2 + 0.02), xytext=(xs[3] - 0.3, top + h / 2 + 0.02),
                arrowprops=dict(arrowstyle="-|>", color=LINE, lw=1.0, ls=(0, (3, 2)),
                                connectionstyle="arc3,rad=0.55", shrinkA=2, shrinkB=2))
    ax.text((xs[2] + xs[3]) / 2, top + h / 2 + 0.85, "main group failed: study further, then retake",
            ha="center", size=8.5, color=TEXT_2)
    save(fig, "figure3_pathway_lifecycle")


def figure4():
    rows = []
    for scale in ("1k", "10k"):
        d = json.loads((RQ2 / f"result-{scale}.json").read_text())
        rows.append((scale, d["catalogNodes"], d["catalogRelationships"],
                     {"Neo4j 5.26.34": (d["meanLatencyMs"], d["p50LatencyMs"], d["p95LatencyMs"]),
                      "PostgreSQL 17.6": (d["postgres"]["meanLatencyMs"], d["postgres"]["p50LatencyMs"],
                                          d["postgres"]["p95LatencyMs"])}))
    stats = ["Mean", "P50", "P95"]
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 3.2), sharey=True)
    for ax, (scale, n, r, eng) in zip(axes, rows):
        w = 0.36
        for i, (name, color) in enumerate((("Neo4j 5.26.34", BLUE), ("PostgreSQL 17.6", ORANGE))):
            xs = [k + (i - 0.5) * (w + 0.02) for k in range(3)]
            bars = ax.bar(xs, eng[name], width=w, color=color, edgecolor="white", linewidth=1, label=name,
                          hatch=None if i == 0 else "///")
            for x, v in zip(xs, eng[name]):
                ax.text(x, v + 1.2, f"{v:.2f}", ha="center", va="bottom", size=7.5, color=TEXT)
        ax.set_xticks(range(3), stats)
        ax.set_title(f"{scale}: {n:,} nodes / {r:,} relationships", size=9)
        ax.grid(axis="y", color=GRID, lw=0.8)
        ax.set_axisbelow(True)
        for side in ("top", "right"):
            ax.spines[side].set_visible(False)
        ax.spines["left"].set_color(LINE)
        ax.spines["bottom"].set_color(LINE)
    axes[0].set_ylabel("Latency (ms)")
    axes[0].set_ylim(0, 80)
    axes[0].legend(frameon=False, loc="upper left", fontsize=8)
    fig.tight_layout()
    save(fig, "figure4_rq2_latency")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    figure1()
    figure2()
    figure3()
    figure4()
    print("wrote figures 1-4 to", OUT)

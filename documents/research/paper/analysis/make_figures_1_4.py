"""Figures 1-4 for paper.md.

Figure 1: architecture. Figure 2: graph schema with a real catalog example
(research-ad-0.1). Figure 3: pathway lifecycle. Figure 4: RQ2 latency summary
(mean, P50, P95) from the 9 December 2026 benchmark result files.

Figures 1-3 are drafts drawn from the descriptions in Sections 3.2-3.4 and must be
checked by the team against the implemented system. Run from documents/research/paper/:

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
    fig, ax = canvas(9.6, 5.4, 10, 5.6)
    box(ax, 5, 5.05, 3.6, 0.75, "React client", "employee, reviewer and administrator screens", FILL["client"])
    ax.add_patch(FancyBboxPatch((0.6, 2.1), 8.8, 1.95, boxstyle="round,pad=0.02,rounding_size=0.06",
                                fc=FILL["server"], ec=LINE, lw=1.0))
    ax.text(5, 3.88, "Spring Boot back end", ha="center", va="center", weight="bold", size=9.5)
    for x, t, b in [(2.15, "Assessment", "RuleAssessment.score\nRuleAssessmentDecision\n.decide"),
                    (5.0, "Pathway planning", "initial pathway: one step\nper unmet requirement"),
                    (7.85, "Recalculation", "RequirementPathway\nRecalculationService\n.supplement")]:
        box(ax, x, 2.85, 2.5, 1.2, t, b, "white", title_size=8.5)
    stores = [(1.9, "Neo4j", "competency ontology: roles,\nlevels, MicroSkills, modules,\nprerequisites (no private\nlearner data)"),
              (5.0, "PostgreSQL", "accounts, assessments,\nofficial evidence, reviews,\nrequirement snapshots,\npathway steps"),
              (8.1, "MinIO", "private module content\n(only through back-end\nauthorization)")]
    for x, t, b in stores:
        box(ax, x, 0.72, 2.7, 1.4, t, b, FILL["store"])
    arrow(ax, (5, 4.67), (5, 4.07), "REST API", dx=0.5, dy=0)
    for x, lab in [(1.9, "catalog and topology"), (5.0, "evidence and pathway history"), (8.1, "content")]:
        arrow(ax, (x, 2.08), (x, 1.44), lab, dx=0, dy=0)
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
    assert len(teach) == 2

    fig, ax = canvas(10.0, 5.6, 12, 6.8)
    box(ax, 1.6, 5.9, 2.7, 0.85, ":TargetRole", "Application Developer", FILL["node"])
    box(ax, 1.6, 3.6, 2.7, 0.85, ":Level", "Middle", FILL["node"])
    box(ax, 6.0, 3.6, 3.3, 0.95, ":MicroSkill  " + dep, skills[dep]["researchFocus"], FILL["skill"])
    box(ax, 6.0, 0.9, 3.3, 0.95, ":MicroSkill  " + pre, skills[pre]["researchFocus"], FILL["skill"])
    arrow(ax, (1.6, 5.46), (1.6, 4.04), "HAS_LEVEL", dx=0, dy=0)
    arrow(ax, (2.97, 3.6), (4.33, 3.6), "REQUIRES_SKILL\n{knowledgeLevel:\nINTERMEDIATE}", dy=0.62)
    arrow(ax, (6.0, 3.11), (6.0, 1.39), "HAS_SKILL_PREREQUISITE\n(INTERMEDIATE needs FOUNDATION)", dx=0, dy=0)
    ys = (5.75, 4.45)
    for y, mid in zip(ys, teach):
        box(ax, 10.2, y, 3.3, 0.9, ":LearningModule", modules[mid]["title"], FILL["module"], title_size=8.5)
        arrow(ax, (8.53, y), (7.4, 4.09 if y > 5 else 3.85))
    ax.text(10.2, 3.6, "both: TEACHES {PRIMARY, INTERMEDIATE}", ha="center", size=7.5, color=TEXT_2)
    ax.text(10.2, 6.45, "two interchangeable modules\nfor the same requirement", ha="center", size=8,
            style="italic", color=TEXT_2)
    box(ax, 10.2, 1.9, 3.3, 0.9, ":LearningModule", modules[teach_pre[0]]["title"], FILL["module"], title_size=8.5)
    arrow(ax, (8.53, 1.9), (7.67, 1.05))
    ax.text(10.2, 1.05, "TEACHES {PRIMARY, FOUNDATION}", ha="center", size=7.5, color=TEXT_2)
    save(fig, "figure2_graph_schema")


def figure3():
    fig, ax = canvas(10.0, 6.4, 12, 7.6)
    box(ax, 2.0, 6.8, 3.0, 0.9, "Baseline assessment", "diagnostic evidence only", FILL["node"])
    box(ax, 2.0, 4.8, 3.0, 1.15, "Exempt", "passed baseline item:\nno learning step,\nno official evidence", FILL["warn"])
    box(ax, 6.4, 6.8, 3.2, 0.9, "Initial pathway", "one step per unmet requirement", FILL["node"])
    box(ax, 6.4, 5.2, 3.2, 0.75, "Learn module", "", FILL["skill"])
    box(ax, 6.4, 3.75, 3.2, 0.75, "Skill assessment", "", FILL["skill"])
    box(ax, 2.0, 1.5, 3.0, 1.0, "Official evidence", "counts towards the\ntarget role", FILL["evidence"])
    box(ax, 6.4, 1.5, 3.2, 1.0, "Main group failed", "study further, then retake", FILL["node"])
    box(ax, 10.3, 1.75, 3.0, 1.65, "Prerequisite group failed",
        "if the prerequisite has no\nofficial evidence: add or\nreuse a prerequisite step\nand block the dependent step\n(otherwise: review only)", FILL["warn"])
    arrow(ax, (3.52, 6.8), (4.78, 6.8), "unmet", dy=0.2)
    arrow(ax, (2.0, 6.33), (2.0, 5.4), "passed item", dx=0.55, dy=0)
    arrow(ax, (6.4, 6.33), (6.4, 5.6))
    arrow(ax, (6.4, 4.8), (6.4, 4.15))
    arrow(ax, (4.78, 3.6), (2.6, 2.03), "pass", lpos=0.75, dx=-0.3, dy=0.1)
    arrow(ax, (6.4, 3.35), (6.4, 2.03), "main fail", dx=0.55, dy=0)
    arrow(ax, (8.02, 3.6), (9.6, 2.68), "prerequisite fail", dx=0.45, dy=0.25)
    ax.annotate("", xy=(4.78, 5.2), xytext=(4.78, 1.5),
                arrowprops=dict(arrowstyle="-|>", color=LINE, lw=1.0, ls=(0, (3, 2)),
                                connectionstyle="arc3,rad=-0.3", shrinkA=2, shrinkB=2))
    ax.text(4.05, 4.3, "retake", size=7.5, color=TEXT_2)
    ax.annotate("", xy=(8.02, 5.2), xytext=(10.3, 2.68),
                arrowprops=dict(arrowstyle="-|>", color=LINE, lw=1.0, ls=(0, (3, 2)),
                                connectionstyle="arc3,rad=0.3", shrinkA=2, shrinkB=2))
    ax.text(10.6, 4.55, "learn and pass the\nprerequisite step, then\nretake the dependent", size=7.5,
            color=TEXT_2, ha="center")
    ax.text(6.0, 0.35, "Resolving a pathway step never counts as official target achievement; "
            "only a passed skill assessment grants official evidence.", ha="center", size=7.5,
            style="italic", color=TEXT_2)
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

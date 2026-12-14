"""Figure 5 for paper.md: study-assessment steps to complete the pathway (RQ3, budget 400).

Mean steps per run for S0, A0 and S1, split into modules assigned (each assessed once) and
retakes; steps = modules assigned + retakes holds exactly in the run report. The bracket gives the
paired S0 - A0 difference with its 95% bootstrap interval from the same report (units / 2).
Writes the paper version (one column) and a wider version for the research component report
(figure_rq3_completion_report.*). Run from documents/research/paper/:

    python3 analysis/make_figure_rq3_completion.py
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

HERE = Path(__file__).resolve().parent
PAPER = HERE.parent
RUN = PAPER / "evidence-rq3/results/20261213-completion-cost"
OUT = PAPER / "figures"
NAME = "figure_rq3_completion"

# Same policy colors as the trajectory figure (make_figure5.py).
POLICIES = [("S0", "S0 static", "#257de0"), ("A0", "A0 adaptive", "#f47230"),
            ("S1", "S1 front-\nloaded static", "#00b894")]
TEXT = "#191919"
TEXT_2 = "#666666"
GRID = "#e6e6e6"


def draw(figsize, name, adjust):
    report = json.loads((RUN / "report.json").read_text())
    by_policy = {o["policy"]: o for o in report["secondaryOutcomes"]}
    diff = report["costS0minusA0"]  # in activity units; one step = 2 units

    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 8, "axes.edgecolor": TEXT_2,
                         "axes.labelcolor": TEXT, "xtick.color": TEXT_2, "ytick.color": TEXT_2,
                         "hatch.linewidth": 0.6})
    fig, ax = plt.subplots(figsize=figsize, dpi=300)

    rows = []
    for i, (key, label, color) in enumerate(POLICIES):
        o = by_policy[key]
        modules, retakes = o["meanDistinctAssignedModules"], o["meanRetakes"]
        steps = o["meanLearningActions"]
        assert abs(modules + retakes - steps) < 1e-3, key
        rows.append((key, modules, retakes, steps))
        ax.bar(i, modules, width=0.62, color=color, edgecolor="white", linewidth=1)
        ax.bar(i, retakes, width=0.62, bottom=modules, color=color, alpha=0.35, hatch="///",
               edgecolor=color, linewidth=0)
        ax.text(i, modules / 2, f"{modules:.2f}", ha="center", va="center", color="white",
                fontsize=7.5, fontweight="bold")
        ax.text(i, modules + retakes / 2, f"{retakes:.2f}", ha="center", va="center", color=TEXT,
                fontsize=7.5)
        ax.text(i, steps + 0.6, f"{steps:.2f}", ha="center", va="bottom", color=TEXT, fontsize=8.5,
                fontweight="bold")
    s0, a0 = by_policy["S0"]["meanLearningActions"], by_policy["A0"]["meanLearningActions"]
    top = s0 + 5.6
    ax.plot([0, 0, 1, 1], [s0 + 3.6, top, top, a0 + 3.6], color=TEXT_2, linewidth=0.9)
    ax.text(0.5, top + 0.5, f"−{diff['mean'] / 2:.2f} steps, 95% CI [{diff['ci95Low'] / 2:.2f}, "
            f"{diff['ci95High'] / 2:.2f}]", ha="center", va="bottom", color=TEXT, fontsize=7)
    ax.set_xticks(np.arange(len(POLICIES)), [p[1] for p in POLICIES])
    ax.set_xlim(-0.5, 2.5)
    ax.set_ylim(0, top + 4.0)
    ax.set_ylabel("Study–assessment steps per run")
    handles = [plt.Rectangle((0, 0), 1, 1, color=TEXT_2),
               plt.Rectangle((0, 0), 1, 1, facecolor=TEXT_2, alpha=0.35, hatch="///",
                             edgecolor=TEXT_2, linewidth=0)]
    ax.legend(handles, ["Modules assigned", "Retakes"], loc="upper right", fontsize=7,
              frameon=False, bbox_to_anchor=(1.0, 0.86))
    ax.grid(axis="y", color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    fig.subplots_adjust(**adjust)

    OUT.mkdir(exist_ok=True)
    fig.savefig(OUT / f"{name}.png", facecolor="white")
    fig.savefig(OUT / f"{name}.pdf", facecolor="white")
    plt.close(fig)
    with open(OUT / f"{NAME}.csv", "w") as f:
        f.write("policy,meanModulesAssigned,meanRetakes,meanSteps\n")
        for key, modules, retakes, steps in rows:
            f.write(f"{key},{modules:.4f},{retakes:.4f},{steps:.4f}\n")


def main():
    # one column of the IEEE paper
    draw((3.5, 2.25), NAME, dict(left=0.15, right=0.99, bottom=0.2, top=0.97))
    # full text width of the research component report (Figure 7 there)
    draw((6.0, 2.9), f"{NAME}_report", dict(left=0.09, right=0.99, bottom=0.17, top=0.97))


if __name__ == "__main__":
    main()

"""Figure 5 for paper.md: mean target distance D(b) by budget checkpoint for S0, A0 and S1.

Panel (a): mean D(b). Panel (b): paired differences S0 - A0 and S1 - A0 with 95% percentile
bootstrap bands over the 100 profiles (per-profile values are means over 30 replicates). Run from
documents/research/paper/:

    python3 analysis/make_figure5.py
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

HERE = Path(__file__).resolve().parent
PAPER = HERE.parent
RQ3 = PAPER / "evidence-rq3/results/20261125-r2-runtime-parity/report.json"
OUT = PAPER / "figures"
SEED = 20261212
RESAMPLES = 10_000
CHECKPOINTS = ["0", "10", "20", "30", "40"]

# Categorical slots 1-3 of the reference palette, validated for light surfaces.
# Contrast is below 3:1 for orange and aqua, so every line is also direct-labeled
# and carries its own marker and dash pattern (survives grayscale print).
SERIES = [
    ("s0TargetTrajectory", "S0 static", "#257de0", "o", "-"),
    ("a0TargetTrajectory", "A0 adaptive", "#f47230", "s", "--"),
    ("s1TargetTrajectory", "S1 front-loaded static", "#00b894", "^", ":"),
]
TEXT = "#191919"
TEXT_2 = "#666666"
GRID = "#e6e6e6"


def main():
    profiles = json.loads(RQ3.read_text())["profiles"]
    x = np.array([int(c) for c in CHECKPOINTS])
    rng = np.random.default_rng(SEED)
    idx = rng.integers(0, len(profiles), size=(RESAMPLES, len(profiles)))

    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": TEXT_2,
                         "axes.labelcolor": TEXT, "xtick.color": TEXT_2, "ytick.color": TEXT_2})
    fig, (ax, bx) = plt.subplots(1, 2, figsize=(7.2, 3.4), dpi=300, gridspec_kw={"wspace": 0.75})
    values = {key: np.array([[p[key][c] for c in CHECKPOINTS] for p in profiles]) for key, *_ in SERIES}
    rows = []

    # (a) Mean trajectories. Between-profile spread is large and would hide the paired
    # effect, so uncertainty is shown on the paired differences in panel (b).
    for key, label, color, marker, dash in SERIES:
        mean = values[key].mean(axis=0)
        boots = values[key][idx].mean(axis=1)
        low, high = np.percentile(boots, [2.5, 97.5], axis=0)
        ax.plot(x, mean, color=color, linewidth=2, linestyle=dash, marker=marker, markersize=5,
                markeredgecolor="white", markeredgewidth=1.2)
        rows.append((label, mean, low, high))
    ends = sorted(((r[1][-1], r[0].split()[0]) for r in rows), reverse=True)
    placed = []
    for value, label in ends:
        y = value if not placed or placed[-1] - value >= 0.011 else placed[-1] - 0.011
        placed.append(y)
        ax.annotate(f"{label} {value:.3f}", xy=(40, value), xytext=(41.5, y), color=TEXT, fontsize=8,
                    va="center", annotation_clip=False)
    ax.set_ylabel("Mean target distance D(b)")
    ax.set_title("(a) Mean distance to target", fontsize=9, color=TEXT, loc="left")

    # (b) Paired differences against A0 with 95% paired bootstrap bands.
    a0 = values["a0TargetTrajectory"]
    for key, label, color, marker, dash in (SERIES[0], SERIES[2]):
        diff = values[key] - a0
        mean = diff.mean(axis=0)
        low, high = np.percentile(diff[idx].mean(axis=1), [2.5, 97.5], axis=0)
        bx.fill_between(x, low, high, color=color, alpha=0.18, linewidth=0)
        bx.plot(x, mean, color=color, linewidth=2, linestyle=dash, marker=marker, markersize=5,
                markeredgecolor="white", markeredgewidth=1.2)
        name = label.split()[0]
        bx.annotate(f"{name} − A0 {mean[-1]:+.4f}", xy=(40, mean[-1]), xytext=(41.5, mean[-1]),
                    color=TEXT, fontsize=8, va="center", annotation_clip=False)
        rows.append((f"{name} minus A0", mean, low, high))
    bx.axhline(0, color=TEXT_2, linewidth=1)
    bx.text(1, 0.002, "A0", color=TEXT_2, fontsize=8, va="bottom")
    bx.set_ylabel("Paired difference in D(b)")
    bx.set_title("(b) Paired difference vs. A0", fontsize=9, color=TEXT, loc="left")

    for axis in (ax, bx):
        axis.set_xticks(x)
        axis.set_xlim(-1, 40.5)
        axis.set_xlabel("Activity budget spent (units)")
        axis.grid(axis="y", color=GRID, linewidth=0.8)
        axis.set_axisbelow(True)
        for side in ("top", "right"):
            axis.spines[side].set_visible(False)
    fig.subplots_adjust(left=0.09, right=0.84, bottom=0.15, top=0.9)

    OUT.mkdir(exist_ok=True)
    fig.savefig(OUT / "figure5_rq3_trajectories.png", facecolor="white")
    fig.savefig(OUT / "figure5_rq3_trajectories.pdf", facecolor="white")

    with open(OUT / "figure5_rq3_trajectories.csv", "w") as f:
        f.write("series,budget,mean,ci95_low,ci95_high\n")
        for label, mean, low, high in rows:
            for b, m, lo, hi in zip(CHECKPOINTS, mean, low, high):
                f.write(f"{label},{b},{m:.4f},{lo:.4f},{hi:.4f}\n")
    for label, mean, low, high in rows:
        print(label, np.round(mean, 4), np.round(low, 4), np.round(high, 4))


if __name__ == "__main__":
    main()

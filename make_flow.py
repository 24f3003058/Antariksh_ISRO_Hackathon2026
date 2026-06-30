"""Generate a clean horizontal process-flow diagram for TransitSight (Slide 5)."""
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import matplotlib.font_manager as fm

fig, ax = plt.subplots(figsize=(16, 4.2), dpi=200)
ax.set_xlim(0, 100)
ax.set_ylim(0, 30)
ax.axis("off")

stages = [
    ("1. INPUT",        "TESS light curve\nacquired on demand\n(Lightkurve)",          "#1f77b4"),
    ("2. DETREND",      "Remove noise &\nstellar trends\n(Wotan biweight)",            "#17a2b8"),
    ("3. DETECT",       "Search periodic dips\nperiod + SNR\n(BLS + TLS)",             "#2ca02c"),
    ("4. FEATURES",     "Depth, duration,\nodd-even, secondary,\nV/U shape",           "#fd7e14"),
    ("5. CLASSIFY",     "AI model -> Transit /\nEB / Blend /\nVariable / Noise",       "#e83e8c"),
    ("6. CHARACTERIZE", "Fit transit model\nperiod, depth,\nduration (BATMAN)",        "#6f42c1"),
    ("7. OUTPUT",       "Parameters +/- error\nSNR + confidence\n+ visualizations",    "#dc3545"),
]

n = len(stages)
box_w, box_h = 12.0, 13.0
gap = (100 - n * box_w) / (n + 1)
y = 9

centers = []
for i, (title, body, color) in enumerate(stages):
    x = gap + i * (box_w + gap)
    box = FancyBboxPatch((x, y), box_w, box_h,
                         boxstyle="round,pad=0.3,rounding_size=1.2",
                         linewidth=2, edgecolor=color, facecolor=color + "22")
    ax.add_patch(box)
    cx = x + box_w / 2
    centers.append((x, x + box_w, cx))
    ax.text(cx, y + box_h - 2.2, title, ha="center", va="center",
            fontsize=11.5, fontweight="bold", color=color)
    ax.text(cx, y + box_h / 2 - 1.6, body, ha="center", va="center",
            fontsize=8.6, color="#222222", linespacing=1.35)

# arrows between boxes
for i in range(n - 1):
    x_end = centers[i][1]
    x_start = centers[i + 1][0]
    arr = FancyArrowPatch((x_end + 0.2, y + box_h / 2),
                          (x_start - 0.2, y + box_h / 2),
                          arrowstyle="-|>", mutation_scale=18,
                          linewidth=2, color="#555555")
    ax.add_patch(arr)

ax.text(50, 27.5, "TransitSight - End-to-End Process Flow",
        ha="center", va="center", fontsize=17, fontweight="bold", color="#0d1b2a")
ax.text(50, 4.2,
        "Fully automated pipeline: a raw TESS light curve goes in; a classified, "
        "physically-characterized candidate with a confidence score comes out.",
        ha="center", va="center", fontsize=9.5, style="italic", color="#444444")

plt.tight_layout()
fig.savefig("flow_diagram.png", dpi=200, bbox_inches="tight", facecolor="white")
print("saved flow_diagram.png")

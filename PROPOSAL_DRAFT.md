# BAH 2026 — Idea Submission Draft
## Problem Statement 7: AI-enabled Detection of Exoplanets from Noisy Astronomical Light Curves

> **How to use this file:** Each section below maps to a slide/section in the
> hack2skill idea-submission template. Fill the `[bracketed]` bits, then paste
> into the official PPT/PDF when you download it. Keep it tight — judges skim.

---

### 1. Team & Title
- **Team name:** [your team name]
- **Members (3–4):** [names, institutions, roles — e.g. ML lead, data/astro lead, viz/report lead]
- **Project title:** *TransitSight — An AI pipeline for detecting & classifying exoplanet transits in noisy TESS light curves*

---

### 2. Problem Understanding (show you actually get it)
Transit photometry finds exoplanets by detecting the tiny, periodic dip in a
star's brightness when a planet crosses in front of it. The hard part is **noise
and ambiguity**:
- In crowded fields, light from **nearby (blended) stars** contaminates the target's aperture.
- **Detector/instrumental noise** hides shallow dips.
- A dip is **not always a planet** — it can be an **eclipsing binary (EB)**, a
  **blended EB**, or **starspots**. These mimic transits.

**The real challenge isn't finding dips — it's correctly telling a true planetary
transit apart from these look-alikes, and saying how confident we are.**

---

### 3. Proposed Solution (one paragraph)
We propose **TransitSight**, an end-to-end AI pipeline that ingests raw TESS light
curves, removes noise and stellar variability, detects periodic dips, and uses a
**machine-learning classifier** to categorize each signal as **transit / eclipsing
binary / blend / other**. For confirmed transits it fits a physical model to
estimate **orbital period, transit depth, and duration with uncertainties**, and
reports a **signal-to-noise ratio and confidence level**, with clear visualizations.

---

### 4. Technical Approach / Methodology (the scoring section)
A 5-stage pipeline:

1. **Preprocessing & detrending** — Use `lightkurve` to load TESS light curves;
   remove long-term stellar variability and instrumental trends with a
   biweight/Savitzky–Golay filter (`wotan`), and sigma-clip outliers. This isolates
   short-duration dips from slow brightness changes.

2. **Transit detection** — Run **Box Least Squares (BLS)** / **Transit Least
   Squares (TLS)** to search for periodic dips and measure the **period** and a
   detection significance (**SDE / SNR**). High significance ⇒ candidate event.

3. **Classification (our differentiator)** — Extract physically meaningful features
   from each candidate (transit **depth**, **duration/period ratio**, **odd–even
   depth difference**, presence of a **secondary eclipse**, **V-shape vs U-shape**,
   SNR). Train a **Random Forest / gradient-boosted classifier** on the provided
   curated dataset (known planets, false positives, EBs) to label each signal as
   **transit / EB / blend / other**. *Odd–even and secondary-eclipse tests are the
   classic discriminators that catch eclipsing binaries masquerading as planets.*

4. **Parameter estimation** — For signals classified as transits, fit a physical
   transit model (`batman`) to recover **period, depth, duration**, with
   **uncertainties** via bootstrap / fit covariance.

5. **Output & visualization** — Plot the raw + detrended + phase-folded light curve
   with the fitted model overlaid, the predicted class, estimated parameters ± error,
   SNR, and a **confidence score** from the classifier.

> *(In the proposal, include a simple block diagram: Raw LC → Detrend → BLS/TLS →
> Feature extraction → Classifier → Transit fit → Visualization + Confidence. A
> clear architecture diagram noticeably lifts these proposals.)*

---

### 5. Innovation / Uniqueness (USP)
- **Classification-first, not just detection** — most pipelines stop at "found a
  dip." We explicitly separate transits from EBs/blends, which is the actual
  scientific bottleneck in crowded fields.
- **Physics-informed features** (odd–even, secondary eclipse, V/U shape) make the
  classifier interpretable and robust, not a black box.
- **Every output carries an uncertainty and a confidence level** — honest science.

---

### 6. Feasibility (why it's doable in the finale)
- All tools are **free, open-source Python** (`lightkurve`, `astropy`, `wotan`,
  `transitleastsquares`, `batman`, `scikit-learn`) — no specialized software.
- We use the **provided curated dataset** for training and pull individual TESS
  light curves on demand via `lightkurve` (no tens-of-GB bulk download needed).
- The pipeline is modular: a working end-to-end version is achievable within the
  30-hour finale, with accuracy tuning as the stretch goal.

---

### 7. Tech Stack
- **Language:** Python 3.12
- **Astro/data:** `lightkurve`, `astropy`, `numpy`, `pandas`
- **Detrending/detection:** `wotan`, `astropy.timeseries.BoxLeastSquares`, `transitleastsquares`
- **Modeling:** `batman-package` (transit fitting)
- **ML:** `scikit-learn` (Random Forest / gradient boosting)
- **Visualization:** `matplotlib`
- **Delivery:** Jupyter notebook demo + GitHub repo + report

---

### 8. Expected Outcomes (mirror their evaluation criteria)
- Robust detection & **classification** of dips into transit/EB/blend/other.
- Estimated **orbital period, transit duration, transit depth** with uncertainties.
- **SNR / significance** and a **confidence level** per detected signal.
- Clear **visualizations** of the light curve and the detected/classified signal.
- A **≤3-page report** on methodology, assumptions, tools, and uncertainty estimation.

---

### 9. Impact
Automated, reliable triage of transit candidates accelerates exoplanet discovery
and reduces false positives in large surveys — directly useful for missions
processing tens of thousands of light curves per sector.

# TransitSight 🔭
### AI-enabled detection & classification of exoplanet transits in noisy TESS light curves
*Bharatiya Antariksh Hackathon 2026 — Problem Statement 7*

TransitSight is an end-to-end pipeline that takes a star's brightness measurements
(a "light curve"), removes noise, detects periodic dips, **classifies** each dip as
a planetary **transit**, an **eclipsing binary**, or **noise**, and estimates the
planet's **orbital period, transit depth, and duration** with uncertainties and a
confidence score.

---

## Demo result (real data: Pi Mensae)
Running on real TESS data for Pi Mensae, the pipeline automatically recovers the
known planet **Pi Men c**:

| Quantity | TransitSight | Published |
|---|---|---|
| Orbital period | **6.27 days** | 6.27 days |
| Transit depth | **~206 ± 6 ppm** | ~290 ppm |
| Duration | **~2.4 hours** | ~3 hours |
| Classification | **transit (high confidence)** | confirmed planet |

![result](result.png)

---

## How to run
```bash
# Python 3.12 recommended (astro libraries lag on 3.13/3.14)
python -m venv .venv
.venv\Scripts\activate          # Windows  (use: source .venv/bin/activate on Linux/Mac)
pip install -r requirements.txt

python demo.py                  # runs on Pi Mensae by default
python demo.py "TIC 261136679"  # or any TESS target name / TIC id
```
Outputs the detected parameters to the console and saves `result.png`.

---

## Web interface (React frontend + FastAPI backend)
A full dashboard wraps the pipeline: enter a TESS target, watch the 7 stages run,
and see the classification verdict, parameters, and light-curve charts.

```bash
# Terminal 1 — API (serves the real pipeline)
.venv\Scripts\activate
uvicorn api:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev            # http://localhost:5173
```
The frontend auto-detects the backend (shows a "Live · real TESS data" badge). If
the API isn't running it falls back to a clearly-labelled demo mode. See
`frontend/README.md` and `api.py`.

---

## Methodology (pipeline stages)
1. **Load** — pull a real TESS light curve via `lightkurve` (no bulk download).
2. **Detrend** — remove slow stellar/instrument trends with a robust `wotan`
   biweight filter so short transit dips stand out.
3. **Detect** — Box Least Squares (BLS) searches many periods for a repeating dip;
   returns period, depth, duration and a detection SNR.
4. **Classify** — extract physically-meaningful features (depth, duration/period
   ratio, SNR, odd–even depth difference, secondary-eclipse depth) and a Random
   Forest labels the signal **transit / eclipsing_binary / noise** with a confidence.
   *Odd–even and secondary-eclipse tests are the classic ways to catch eclipsing
   binaries pretending to be planets.*
5. **Fit** — fit a physical `batman` transit model to refine depth and get an error bar.
6. **Visualize** — phase-folded light curve with the model overlaid + the verdict.

## Files
| File | Purpose |
|---|---|
| `pipeline.py` | load, detrend, detect, fold, features, model fit |
| `classifier.py` | feature-based Random Forest + validation |
| `demo.py` | runs the whole thing end-to-end and saves the figure |

---

## Honest limitations (and the finale roadmap)
- The classifier is currently trained on **synthetic** transit/EB/noise examples,
  so its validation accuracy is optimistic. **In the finale we retrain on the
  organizers' curated labelled dataset** — the code is structured so this is a
  one-function swap (`classifier.make_synthetic_dataset`).
- The transit fit fixes inclination and `a/Rs`; the finale version will fit these
  jointly and add MCMC-based uncertainties.
- "blend" is folded into the classifier design but needs labelled blends to train on.

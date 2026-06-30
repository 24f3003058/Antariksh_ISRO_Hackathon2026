# TransitSight — Frontend

React + Tailwind CSS dashboard for the TransitSight exoplanet-transit pipeline
(BAH 2026, Problem Statement 7).

## Run

```bash
cd frontend
npm install
npm run dev      # opens http://localhost:5173
npm run build    # production build into dist/
```

## What it does

Enter a TESS target (or pick an example). The UI animates the 7-stage pipeline,
then shows:

- **Classification verdict** — transit / eclipsing binary / blend / variable star / noise, with a confidence score and per-class probability bars.
- **Parameters** — orbital period, transit depth (ppm), duration, Rₚ/R★, detection SNR, mid-transit time.
- **Charts** — phase-folded transit with the fitted model overlay, and the full detrended light curve (custom canvas plots, fast for thousands of points).

## Demo mode vs. live backend

`src/data/pipeline.js` runs in **demo mode**: it simulates the Python pipeline
(`pipeline.py` + `classifier.py`) and generates realistic light curves in the
browser, so the UI works with no server. Catalogue targets (Pi Mensae, HD 209458,
CM Draconis) use published parameters; typed-in targets return a clearly-flagged
simulated candidate.

To connect the real pipeline, replace the body of `analyzeTarget()` with a call
to a FastAPI endpoint — the returned JSON shape is documented in that file and is
exactly what the components consume.

## Stack

React 19 · Vite 6 · Tailwind CSS 4 · HTML Canvas (charts, no chart library)

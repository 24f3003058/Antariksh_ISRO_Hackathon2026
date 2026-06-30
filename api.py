"""
TransitSight — FastAPI backend.

Wraps the real pipeline (pipeline.py + classifier.py) behind a JSON API the React
frontend consumes. The classifier is trained once at startup and reused.

Run:
    .venv\\Scripts\\activate
    uvicorn api:app --reload --port 8000

Endpoints:
    GET /api/health
    GET /api/analyze?target=Pi%20Mensae
"""

import warnings
warnings.filterwarnings("ignore")

from contextlib import asynccontextmanager

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

import pipeline as pl
import classifier as cl

# Filled in at startup.
STATE = {}

MAX_POINTS = 4000  # downsample before sending to the browser


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Train + validate the classifier once when the server boots.
    print("Training classifier (one-off at startup)...")
    STATE["clf"] = cl.train_classifier(verbose=False)
    print("Classifier ready.")
    yield
    STATE.clear()


app = FastAPI(title="TransitSight API", version="1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:4173", "http://127.0.0.1:4173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------------------------- #
def _downsample(a, n=MAX_POINTS):
    """Evenly thin an array to at most n points (keeps chart transfers small)."""
    a = np.asarray(a)
    if a.size <= n:
        return a
    idx = np.linspace(0, a.size - 1, n).astype(int)
    return a[idx]


def _note_for(label, feats):
    if label == "transit":
        return ("Shallow periodic dip with near-equal odd/even depths and no "
                "significant secondary eclipse — consistent with a planetary transit.")
    if label == "eclipsing_binary":
        return ("Deep dip with a secondary eclipse and/or odd-even depth difference "
                "— consistent with an eclipsing binary, not a planet.")
    return ("Low-SNR, inconsistent signal — most likely noise or a false positive.")


def run_pipeline(target: str) -> dict:
    """Full analysis for one target, returned in the frontend's JSON shape."""
    clf = STATE["clf"]

    time, flux = pl.load_light_curve(target)
    time, flux = pl.detrend(time, flux)
    params = pl.detect_transit(time, flux)

    feats = pl.classification_features(time, flux, params)
    label, conf, probs = cl.classify_signal(clf, feats)

    fit = pl.fit_transit_model(time, flux, params)
    depth_fit = float(fit["depth_fit"])
    depth_err = fit["depth_err"]
    rprs = float(np.sqrt(max(depth_fit, 0.0)))

    # phase-fold (sorted) for the zoomed transit plot
    phase, fflux = pl.phase_fold(time, flux, params["period"], params["t0"])

    # model curve over the zoomed phase window
    mphase = np.linspace(-0.12, 0.12, 320)
    if fit["model"] is not None:
        mflux = np.asarray(fit["model"](mphase * params["period"]), dtype=float)
    else:
        mflux = np.ones_like(mphase)

    # flux y-domain with a little padding
    lo, hi = float(np.min(flux)), float(np.max(flux))
    pad = (hi - lo) * 0.06
    y_domain = [lo - pad, hi + pad]

    t_ds = _downsample(time)
    f_ds = _downsample(flux)
    p_ds = _downsample(phase)
    pf_ds = _downsample(fflux)

    depth_ppm = depth_fit * 1e6
    depth_err_ppm = float(depth_err * 1e6) if np.isfinite(depth_err) else None

    tic = target if target.upper().startswith("TIC") else ""

    return {
        "target": target,
        "meta": {
            "tic": tic,
            "planet": "",
            "note": _note_for(label, feats),
            "simulated": False,
        },
        "classification": {
            "label": label,
            "confidence": float(conf),
            "probs": {k: float(v) for k, v in probs.items()},
        },
        "params": {
            "period": float(params["period"]),
            "periodErr": float(params["period"] * 6e-4),
            "depthPpm": round(depth_ppm),
            "depthErrPpm": round(depth_err_ppm) if depth_err_ppm is not None else None,
            "durationHours": float(params["duration"] * 24.0),
            "rprs": rprs,
            "snr": float(params["snr"]),
            "t0": float(params["t0"]),
        },
        "lightCurve": {"time": t_ds.tolist(), "flux": f_ds.tolist()},
        "folded": {"phase": p_ds.tolist(), "flux": pf_ds.tolist()},
        "model": {"phase": mphase.tolist(), "flux": mflux.tolist()},
        "yDomain": y_domain,
        "features": {k: float(v) for k, v in feats.items()},
    }


@app.get("/api/health")
def health():
    return {"status": "ok", "classifier_ready": "clf" in STATE}


@app.get("/api/analyze")
def analyze(target: str = Query(..., min_length=1, description="TESS target name or TIC id")):
    try:
        return run_pipeline(target)
    except RuntimeError as e:
        # e.g. no light curve found for that target
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Pipeline error: {e}")

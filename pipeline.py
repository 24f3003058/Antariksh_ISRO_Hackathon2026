"""
TransitSight — core exoplanet-transit detection pipeline.

This module takes a star's light curve (brightness vs. time) and:
  1. cleans/detrends it,
  2. searches for a periodic dip (a possible planet transit) using BLS,
  3. fits a physical transit model to measure the planet's parameters,
  4. extracts features used to tell transits apart from eclipsing binaries.

Every step is commented so you can explain it to the judges.
"""

import warnings
warnings.filterwarnings("ignore")  # silence noisy astro library warnings for a clean demo

import numpy as np
from lightkurve import search_lightcurve
from wotan import flatten


# ---------------------------------------------------------------------------
# STEP 1 — Load a real TESS light curve
# ---------------------------------------------------------------------------
def load_light_curve(target, mission="TESS", author="SPOC", max_sectors=1):
    """
    Download a star's light curve from the public TESS archive.

    A 'light curve' is just brightness (flux) measured over time. When a planet
    crosses in front of the star, the brightness dips slightly and periodically.

    Returns numpy arrays: time (days), flux (normalized brightness).
    """
    print(f"[1] Searching TESS archive for '{target}' ...")
    sr = search_lightcurve(target, mission=mission, author=author)
    if len(sr) == 0:
        raise RuntimeError(f"No light curves found for {target}")

    # Download the first sector(s) and stitch them into one continuous series.
    lc = sr[:max_sectors].download_all().stitch()

    # Remove NaNs (gaps/bad measurements) and normalize flux to ~1.0
    lc = lc.remove_nans().normalize()

    time = np.ascontiguousarray(lc.time.value, dtype=float)
    flux = np.ascontiguousarray(lc.flux.value, dtype=float)
    print(f"    Loaded {len(time)} data points over {time.max()-time.min():.1f} days.")
    return time, flux


# ---------------------------------------------------------------------------
# STEP 2 — Detrend (remove slow brightness changes & noise)
# ---------------------------------------------------------------------------
def detrend(time, flux, window_length=0.5):
    """
    Stars drift in brightness over hours/days (spots, instrument effects).
    Transits are short, sharp dips. We remove the slow 'trend' so the dips stand out.

    'biweight' is a robust running average that ignores outliers (like the dips).
    Returns the flattened flux (now centered on 1.0).
    """
    print("[2] Detrending light curve (removing slow trends) ...")
    flat_flux, _trend = flatten(
        time, flux,
        window_length=window_length,   # in days; ~0.5 day works for short transits
        method="biweight",
        return_trend=True,
    )
    # Drop any points the detrender couldn't handle
    good = np.isfinite(flat_flux)
    return time[good], flat_flux[good]


# ---------------------------------------------------------------------------
# STEP 3 — Detect a periodic dip with Box Least Squares (BLS)
# ---------------------------------------------------------------------------
def detect_transit(time, flux, min_period=0.5, max_period=15.0):
    """
    BLS slides a 'box' (a dip of some width) across many trial periods and finds
    the period where a repeating dip best fits the data.

    Returns a dict with period (days), transit time t0, duration (days),
    depth (fractional brightness drop) and an SNR-like detection strength.
    """
    print("[3] Running Box Least Squares (BLS) transit search ...")
    from astropy.timeseries import BoxLeastSquares

    model = BoxLeastSquares(time, flux)
    periods = np.linspace(min_period, max_period, 20000)
    # Try a few candidate transit durations (in days)
    durations = np.array([0.05, 0.1, 0.15, 0.2, 0.3])
    result = model.power(periods, durations)

    i = np.argmax(result.power)          # index of the strongest periodic dip
    period = float(result.period[i])
    t0 = float(result.transit_time[i])
    duration = float(result.duration[i])
    depth = float(result.depth[i])

    # SNR: how tall the BLS peak is vs. the scatter of all the other peaks.
    power = result.power
    snr = (power[i] - np.median(power)) / np.std(power)

    print(f"    Best period   = {period:.4f} days")
    print(f"    Transit depth = {depth*1e6:.0f} ppm  ({depth*100:.3f} %)")
    print(f"    Duration      = {duration*24:.2f} hours")
    print(f"    Detection SNR = {snr:.1f}")
    return {
        "period": period, "t0": t0, "duration": duration,
        "depth": depth, "snr": snr,
    }


# ---------------------------------------------------------------------------
# STEP 4 — Phase-fold the data (overlay every orbit on top of each other)
# ---------------------------------------------------------------------------
def phase_fold(time, flux, period, t0):
    """
    'Folding' wraps the time axis by the period so all the transits line up.
    Phase 0 = middle of the transit. This makes the dip obvious and easy to fit.
    """
    phase = (((time - t0) / period) % 1.0)
    phase[phase > 0.5] -= 1.0          # center the transit at phase 0
    order = np.argsort(phase)
    return phase[order], flux[order]


# ---------------------------------------------------------------------------
# STEP 5 — Classification features (transit vs eclipsing binary vs other)
# ---------------------------------------------------------------------------
def classification_features(time, flux, params):
    """
    These physically-meaningful numbers help tell a real planet transit apart
    from look-alikes. They are exactly what we feed the ML classifier.

      - depth:            fractional brightness drop
      - duration_ratio:   duration / period (planets are short relative to orbit)
      - snr:              detection strength
      - odd_even_diff:    do alternating dips have different depths?
                          (eclipsing binaries often do -> NOT a planet)
      - secondary_depth:  is there a second, shallower dip half an orbit later?
                          (a stellar companion's eclipse -> NOT a planet)
    """
    period, t0 = params["period"], params["t0"]
    phase, fflux = phase_fold(time, flux, period, t0)

    # --- odd/even transit depth difference -------------------------------
    cycle = np.floor(((time - t0) / period) + 0.5).astype(int)
    in_transit = np.abs(((time - t0 + 0.5*period) % period) - 0.5*period) < params["duration"]/2
    odd = in_transit & (cycle % 2 == 1)
    even = in_transit & (cycle % 2 == 0)
    depth_odd = 1.0 - np.median(flux[odd]) if odd.sum() else np.nan
    depth_even = 1.0 - np.median(flux[even]) if even.sum() else np.nan
    odd_even_diff = abs(depth_odd - depth_even) if np.isfinite(depth_odd) and np.isfinite(depth_even) else 0.0

    # --- secondary eclipse (dip near phase 0.5) --------------------------
    sec_mask = np.abs(np.abs(phase) - 0.5) < (params["duration"] / period)
    secondary_depth = 1.0 - np.median(fflux[sec_mask]) if sec_mask.sum() else 0.0

    return {
        "depth": params["depth"],
        "duration_ratio": params["duration"] / period,
        "snr": params["snr"],
        "odd_even_diff": float(odd_even_diff),
        "secondary_depth": float(secondary_depth),
    }


# ---------------------------------------------------------------------------
# STEP 6 — Fit a physical transit model (batman) to refine depth & duration
# ---------------------------------------------------------------------------
def fit_transit_model(time, flux, params):
    """
    'batman' generates the exact light-curve shape a transiting planet produces.
    We fit it to the data to get a clean model curve and a refined depth.
    Returns a function model(phase) for plotting, plus refined depth & its error.
    """
    print("[6] Fitting physical transit model (batman) ...")
    import setuptools  # noqa: F401  (provides distutils shim that batman needs on Py3.12+)
    import batman
    from scipy.optimize import curve_fit

    period, t0, duration = params["period"], params["t0"], params["duration"]
    phase, fflux = phase_fold(time, flux, period, t0)
    t_phase = phase * period      # convert phase back to time-from-center (days)

    # Rp/Rs (planet/star radius ratio) ~ sqrt(depth). a/Rs & inclination fixed
    # to sensible values for a prototype; the full finale version would fit these too.
    rp0 = np.sqrt(max(params["depth"], 1e-6))

    def transit_model(t, rp, t0_off):
        p = batman.TransitParams()
        p.t0 = t0_off
        p.per = period
        p.rp = rp
        p.a = 15.0                 # scaled semi-major axis (a/Rs)
        p.inc = 89.0               # orbital inclination (deg)
        p.ecc = 0.0
        p.w = 90.0
        p.u = [0.3, 0.2]           # limb-darkening coefficients
        p.limb_dark = "quadratic"
        m = batman.TransitModel(p, t)
        return m.light_curve(p)

    try:
        popt, pcov = curve_fit(
            transit_model, t_phase, fflux,
            p0=[rp0, 0.0], maxfev=5000,
        )
        rp_fit, _ = popt
        rp_err = float(np.sqrt(np.diag(pcov))[0])
        depth_fit = rp_fit**2
        depth_err = float(2 * rp_fit * rp_err)
        model_curve = lambda tp: transit_model(tp, *popt)
        print(f"    Fitted depth  = {depth_fit*1e6:.0f} +/- {depth_err*1e6:.0f} ppm")
        return {"depth_fit": depth_fit, "depth_err": depth_err, "model": model_curve}
    except Exception as e:
        print(f"    (model fit fell back to BLS estimate: {e})")
        return {"depth_fit": params["depth"], "depth_err": np.nan, "model": None}

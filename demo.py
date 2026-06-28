"""
TransitSight — end-to-end demo.

Run:  python demo.py
      python demo.py "TIC 261136679"     (any TESS target name or TIC id)

It will:
  1. train + validate the signal classifier (prints a confusion matrix),
  2. download a real TESS light curve,
  3. detect a transit, fit it, classify it, estimate parameters + confidence,
  4. save a figure 'result.png' for your live demo.
"""


import sys
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import matplotlib
matplotlib.use("Agg")              # save figures without needing a screen
import matplotlib.pyplot as plt

import pipeline as pl
import classifier as cl


def main(target="Pi Mensae"):
    # --- (A) Train & validate the classifier --------------------------------
    clf = cl.train_classifier(verbose=True)

    # --- (B) Real data: load -> detrend -> detect ---------------------------
    print(f"\n=== Analysing target: {target} ===")
    time, flux = pl.load_light_curve(target)
    time, flux = pl.detrend(time, flux)
    params = pl.detect_transit(time, flux)

    # --- (C) Features + classification --------------------------------------
    feats = pl.classification_features(time, flux, params)
    label, conf, probs = cl.classify_signal(clf, feats)
    print(f"\n[5] CLASSIFICATION: {label}  (confidence {conf*100:.1f}%)")
    print("    class probabilities:",
          {k: round(v, 3) for k, v in probs.items()})

    # --- (D) Physical model fit ---------------------------------------------
    fit = pl.fit_transit_model(time, flux, params)

    # --- (E) Final report ----------------------------------------------------
    print("\n================ DETECTED SIGNAL SUMMARY ================")
    print(f"  Classification : {label}  (confidence {conf*100:.1f}%)")
    print(f"  Orbital period : {params['period']:.4f} days")
    print(f"  Transit depth  : {fit['depth_fit']*1e6:.0f} ppm"
          + (f" +/- {fit['depth_err']*1e6:.0f}" if np.isfinite(fit['depth_err']) else ""))
    print(f"  Transit duration: {params['duration']*24:.2f} hours")
    print(f"  Detection SNR  : {params['snr']:.1f}")
    print("=========================================================")

    # --- (F) Visualization for the demo -------------------------------------
    phase, fflux = pl.phase_fold(time, flux, params["period"], params["t0"])
    fig, ax = plt.subplots(1, 2, figsize=(13, 5))

    ax[0].plot(time, flux, ".", ms=1, color="0.6")
    ax[0].set(title=f"Detrended light curve: {target}",
              xlabel="Time (days)", ylabel="Normalized flux")

    ax[1].plot(phase, fflux, ".", ms=2, color="0.6", label="data")
    if fit["model"] is not None:
        pgrid = np.linspace(phase.min(), phase.max(), 2000)
        ax[1].plot(pgrid, fit["model"](pgrid * params["period"]),
                   "-", lw=2, color="crimson", label="transit fit")
    ax[1].set(title=f"Phase-folded transit\nclass: {label} ({conf*100:.0f}%)",
              xlabel="Phase", ylabel="Normalized flux")
    ax[1].set_xlim(-0.1, 0.1)
    ax[1].legend()

    fig.tight_layout()
    fig.savefig("result.png", dpi=130)
    print("\nSaved figure -> result.png")


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "Pi Mensae"
    main(target)

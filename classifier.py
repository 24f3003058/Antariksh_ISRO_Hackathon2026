"""
TransitSight — signal classifier (transit vs eclipsing binary vs noise).

This is the part that beats most hackathon teams: not just *finding* a dip, but
deciding *what kind* of object caused it, with a confidence score.

For the prototype we TRAIN on synthetic examples (we know the right answer for
each), prove the classifier works with a confusion matrix, then apply it to the
real star. In the August finale you swap `make_synthetic_dataset()` for the
organizers' curated labelled dataset — the rest of the code is unchanged.
"""

import warnings
warnings.filterwarnings("ignore")

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

# The 5 physical features (same order as pipeline.classification_features)
FEATURES = ["depth", "duration_ratio", "snr", "odd_even_diff", "secondary_depth"]
CLASSES = ["transit", "eclipsing_binary", "noise"]


def _sample(label, rng):
    """Generate one realistic feature vector for a given class label."""
    if label == "transit":
        # planets: shallow, no secondary eclipse, equal odd/even depths
        return [
            rng.uniform(50e-6, 2e-3),       # depth: shallow (50-2000 ppm)
            rng.uniform(0.01, 0.08),        # short duration relative to period
            rng.uniform(7, 30),             # decent SNR
            rng.uniform(0, 30e-6),          # odd/even nearly identical
            rng.uniform(0, 50e-6),          # negligible secondary eclipse
        ]
    if label == "eclipsing_binary":
        # binaries: DEEP, often a secondary eclipse and/or odd-even difference
        return [
            rng.uniform(3e-3, 8e-2),        # depth: deep (stars block a lot of light)
            rng.uniform(0.03, 0.15),        # longer relative duration
            rng.uniform(10, 50),            # strong signal
            rng.uniform(20e-6, 5e-3),       # noticeable odd/even difference
            rng.uniform(2e-4, 2e-2),        # clear secondary eclipse
        ]
    # noise / false positive: weak, inconsistent
    return [
        rng.uniform(10e-6, 5e-4),
        rng.uniform(0.0, 0.2),
        rng.uniform(2, 7),                  # low SNR
        rng.uniform(0, 1e-3),
        rng.uniform(0, 1e-3),
    ]


def make_synthetic_dataset(n_per_class=400, seed=42):
    """Build a labelled feature table for training/validation."""
    rng = np.random.default_rng(seed)
    X, y = [], []
    for label in CLASSES:
        for _ in range(n_per_class):
            X.append(_sample(label, rng))
            y.append(label)
    return np.array(X), np.array(y)


def train_classifier(verbose=True):
    """Train + validate the Random Forest. Returns the fitted model."""
    X, y = make_synthetic_dataset()
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.3, random_state=0, stratify=y
    )
    clf = RandomForestClassifier(n_estimators=300, random_state=0)
    clf.fit(X_train, y_train)

    if verbose:
        y_pred = clf.predict(X_test)
        print("\n=== Classifier validation (on held-out synthetic data) ===")
        print(classification_report(y_test, y_pred, digits=3))
        print("Confusion matrix (rows=true, cols=pred):")
        print("labels:", CLASSES)
        print(confusion_matrix(y_test, y_pred, labels=CLASSES))

        # which features matter most — nice to show judges
        imp = sorted(zip(FEATURES, clf.feature_importances_),
                     key=lambda t: -t[1])
        print("\nFeature importance:")
        for name, val in imp:
            print(f"  {name:16s} {val:.3f}")
    return clf


def classify_signal(clf, feature_dict):
    """
    Classify one detected signal. Returns (label, confidence, all_probabilities).
    confidence = the model's probability for the chosen class.
    """
    x = np.array([[feature_dict[f] for f in FEATURES]])
    label = clf.predict(x)[0]
    probs = clf.predict_proba(x)[0]
    conf = probs[list(clf.classes_).index(label)]
    prob_dict = dict(zip(clf.classes_, probs))
    return label, float(conf), prob_dict

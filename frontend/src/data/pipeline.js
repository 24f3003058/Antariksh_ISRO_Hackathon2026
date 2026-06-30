// ---------------------------------------------------------------------------
// TransitSight — front-end pipeline client.
//
// In DEMO MODE this simulates the Python pipeline (pipeline.py + classifier.py)
// and produces realistic light curves + results entirely in the browser, so the
// UI works with no backend. To go live, replace `analyzeTarget` with a fetch to
// your FastAPI endpoint — the returned shape is identical to what the UI expects.
// ---------------------------------------------------------------------------

export const CLASS_META = {
  transit:          { label: 'Transit',          color: '#34d399', glow: 'rgba(52,211,153,0.35)' },
  eclipsing_binary: { label: 'Eclipsing Binary', color: '#fbbf24', glow: 'rgba(251,191,36,0.35)' },
  blend:            { label: 'Blend',             color: '#a78bfa', glow: 'rgba(167,139,250,0.35)' },
  variable_star:    { label: 'Variable Star',     color: '#38bdf8', glow: 'rgba(56,189,248,0.35)' },
  noise:            { label: 'Noise',             color: '#fb7185', glow: 'rgba(251,113,133,0.35)' },
}

export const STAGES = [
  { key: 'load',     title: 'Acquire light curve', sub: 'Lightkurve · TESS archive' },
  { key: 'detrend',  title: 'Detrend',             sub: 'Wotan biweight filter' },
  { key: 'detect',   title: 'Detect dips',         sub: 'BLS + TLS search' },
  { key: 'features', title: 'Extract features',    sub: 'depth · odd-even · secondary' },
  { key: 'classify', title: 'AI classification',   sub: 'Random Forest' },
  { key: 'fit',      title: 'Fit transit model',   sub: 'BATMAN' },
  { key: 'report',   title: 'Report',              sub: 'parameters + confidence' },
]

// Catalogue of demo targets. Pi Mensae uses the real, published values that the
// Python prototype already recovers; the others showcase classifier variety.
export const PRESETS = {
  'Pi Mensae': {
    tic: 'TIC 261136679', planet: 'π Men c',
    period: 6.2679, depthPpm: 206, depthErrPpm: 6, durationHours: 2.4,
    rprs: 0.0143, snr: 12.8, t0: 1325.52, sigma: 1.7e-4,
    label: 'transit',
    probs: { transit: 0.98, eclipsing_binary: 0.01, blend: 0.006, variable_star: 0.002, noise: 0.002 },
    note: 'Confirmed planet π Men c — validated against published values.',
    real: true,
  },
  'HD 209458': {
    tic: 'TIC 420814525', planet: 'HD 209458 b ("Osiris")',
    period: 3.5247, depthPpm: 14600, depthErrPpm: 120, durationHours: 3.0,
    rprs: 0.1208, snr: 41.0, t0: 1712.9, sigma: 2.2e-4,
    label: 'transit',
    probs: { transit: 0.93, eclipsing_binary: 0.05, blend: 0.012, variable_star: 0.005, noise: 0.003 },
    note: 'Classic hot-Jupiter — deep but planetary (no secondary, equal odd/even).',
    real: true,
  },
  'CM Draconis': {
    tic: 'TIC 199574208', planet: 'eclipsing binary',
    period: 1.2684, depthPpm: 92000, depthErrPpm: 600, durationHours: 1.6,
    rprs: 0.30, snr: 88.0, t0: 1683.2, sigma: 3.0e-4,
    label: 'eclipsing_binary', secondary: 0.45,
    probs: { transit: 0.04, eclipsing_binary: 0.90, blend: 0.04, variable_star: 0.015, noise: 0.005 },
    note: 'Deep eclipses + a clear secondary eclipse → stellar binary, not a planet.',
    real: true,
  },
}

// ---- small deterministic RNG so charts are stable across re-renders --------
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hashString(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function gauss(rng) {
  const u = Math.max(rng(), 1e-9), v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// Trapezoidal transit shape with a softly rounded floor (mimics limb darkening).
function transitDip(x, halfDur, depth) {
  const ax = Math.abs(x)
  const ingress = halfDur * 0.35
  if (ax > halfDur) return 0
  if (ax > halfDur - ingress) return depth * (halfDur - ax) / ingress
  const f = (halfDur - ingress) === 0 ? 0 : ax / (halfDur - ingress)
  return depth * (1 - 0.12 * f * f)
}

function buildResult(target) {
  const preset = PRESETS[target]
  const cfg = preset || makeSyntheticConfig(target)
  const rng = mulberry32(hashString(target) ^ 0x9e3779b9)

  const depth = cfg.depthPpm / 1e6
  const halfDur = (cfg.durationHours / 24) / 2
  const period = cfg.period
  const t0 = cfg.t0 ?? 1325.0
  const baseline = 27.0            // ~one TESS sector (days)
  const N = 3600
  const dt = baseline / N

  const time = [], flux = []
  for (let i = 0; i < N; i++) {
    const t = i * dt
    // two realistic data gaps (downlink + momentum dumps)
    if (t > 12.4 && t < 13.7) continue
    if (t > 6.0 && t < 6.25) continue

    // phase distance from nearest transit centre, in days
    let ph = ((t - t0) % period + period) % period
    if (ph > period / 2) ph -= period

    let f = 1 + gauss(rng) * cfg.sigma
    f -= transitDip(ph, halfDur, depth)

    // secondary eclipse for eclipsing binaries (a dip half an orbit later)
    if (cfg.secondary) {
      let ph2 = ph - period / 2
      if (ph2 < -period / 2) ph2 += period
      f -= transitDip(ph2, halfDur, depth * cfg.secondary)
    }
    time.push(+t.toFixed(4))
    flux.push(f)
  }

  // phase-fold
  const folded = time.map((t, i) => {
    let p = (((t - t0) / period) % 1 + 1) % 1
    if (p > 0.5) p -= 1
    return [p, flux[i]]
  }).sort((a, b) => a[0] - b[0])
  const phase = folded.map(d => d[0])
  const pflux = folded.map(d => d[1])

  // model curve over the zoomed phase window
  const modelPhase = [], modelFlux = []
  for (let p = -0.12; p <= 0.12; p += 0.0008) {
    modelPhase.push(p)
    modelFlux.push(1 - transitDip(p * period, halfDur, depth))
  }

  const label = cfg.label
  const probs = cfg.probs
  const confidence = Math.max(...Object.values(probs))

  return {
    target,
    meta: {
      tic: cfg.tic, planet: cfg.planet, note: cfg.note,
      simulated: !preset,
    },
    classification: { label, confidence, probs },
    params: {
      period, periodErr: period * 0.0006,
      depthPpm: cfg.depthPpm, depthErrPpm: cfg.depthErrPpm,
      durationHours: cfg.durationHours,
      rprs: cfg.rprs, snr: cfg.snr, t0,
    },
    lightCurve: { time, flux },
    folded: { phase, flux: pflux },
    model: { phase: modelPhase, flux: modelFlux },
    yDomain: fluxDomain(flux),
  }
}

function fluxDomain(flux) {
  let lo = Infinity, hi = -Infinity
  for (const f of flux) { if (f < lo) lo = f; if (f > hi) hi = f }
  const pad = (hi - lo) * 0.06
  return [lo - pad, hi + pad]
}

// For a typed-in target that isn't in the catalogue: a plausible, deterministic
// "candidate" so the demo always returns something (clearly flagged simulated).
function makeSyntheticConfig(target) {
  const rng = mulberry32(hashString(target))
  const depthPpm = Math.round(120 + rng() * 900)
  return {
    tic: target.toUpperCase().startsWith('TIC') ? target : 'TIC ' + (10000000 + Math.floor(rng() * 8e8)),
    planet: 'candidate signal',
    period: +(1.5 + rng() * 9).toFixed(4),
    depthPpm, depthErrPpm: Math.max(5, Math.round(depthPpm * 0.04)),
    durationHours: +(1.2 + rng() * 3).toFixed(2),
    rprs: +Math.sqrt(depthPpm / 1e6).toFixed(4),
    snr: +(8 + rng() * 14).toFixed(1),
    t0: 1325 + rng() * 5,
    sigma: 1.8e-4,
    label: 'transit',
    probs: { transit: 0.71, eclipsing_binary: 0.16, blend: 0.07, variable_star: 0.04, noise: 0.02 },
    note: 'Simulated candidate (demo mode) — connect the backend for real TESS data.',
  }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

// FastAPI backend (api.py). Override at build time with VITE_API_URL if needed.
export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

// Is the real pipeline backend up? Used to show a live/demo badge.
export async function checkBackend() {
  try {
    const r = await fetch(`${API_BASE}/api/health`, { signal: AbortSignal.timeout(2500) })
    if (!r.ok) return false
    const j = await r.json()
    return !!j.classifier_ready
  } catch {
    return false
  }
}

/**
 * Run the analysis. `onStage(index)` fires as each pipeline stage "completes",
 * driving the UI animation. Returns the full result object.
 *
 * Calls the FastAPI backend (real TESS data). If the backend is unavailable,
 * slow, or the target isn't found, it falls back to a clearly-flagged simulated
 * result so the demo never breaks.
 */
export async function analyzeTarget(target, onStage) {
  // Drive the stage animation regardless of where the data comes from.
  const animate = (async () => {
    for (let i = 0; i < STAGES.length; i++) {
      await sleep(360 + Math.random() * 220)
      onStage?.(i)
    }
  })()

  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 90000) // real TESS downloads can be slow
    const res = await fetch(
      `${API_BASE}/api/analyze?target=${encodeURIComponent(target)}`,
      { signal: ctrl.signal },
    )
    clearTimeout(timer)
    if (!res.ok) throw new Error(`status ${res.status}`)
    const data = await res.json()
    await animate
    return data
  } catch {
    await animate
    const demo = buildResult(target)
    demo.meta.simulated = true // honest: this is simulated, not real data
    return demo
  }
}

export const EXAMPLE_TARGETS = Object.keys(PRESETS)

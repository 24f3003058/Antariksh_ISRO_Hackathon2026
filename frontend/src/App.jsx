import { useEffect, useState } from 'react'
import Starfield from './components/Starfield'
import Header from './components/Header'
import TargetSelector from './components/TargetSelector'
import PipelineStages from './components/PipelineStages'
import ResultsView from './components/ResultsView'
import { analyzeTarget, checkBackend } from './data/pipeline'

export default function App() {
  const [busy, setBusy] = useState(false)
  const [activeStage, setActiveStage] = useState(-1)
  const [result, setResult] = useState(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    let on = true
    checkBackend().then((ok) => on && setLive(ok))
    return () => { on = false }
  }, [])

  const handleAnalyze = async (target) => {
    setBusy(true)
    setResult(null)
    setActiveStage(-1)
    const res = await analyzeTarget(target, (i) => setActiveStage(i))
    setResult(res)
    setBusy(false)
  }

  return (
    <div className="bg-nebula min-h-screen">
      <Starfield />
      <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Header live={live} />

        <div className="mt-8 space-y-4">
          <TargetSelector onAnalyze={handleAnalyze} busy={busy} />
          <PipelineStages active={activeStage} done={!busy && !!result} />

          {result ? (
            <ResultsView result={result} />
          ) : (
            !busy && <EmptyState />
          )}
        </div>

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/35">
          TransitSight · Bharatiya Antariksh Hackathon 2026 · Problem Statement 7 ·
          <span className="text-white/50"> built with React + Tailwind</span>
          <p className="mt-1">
            {live
              ? 'Connected to the live pipeline — results are computed from real TESS light curves.'
              : 'Demo mode: simulated pipeline output. Start the API (uvicorn api:app) for real TESS data.'}
          </p>
        </footer>
      </main>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="animate-fade-up glass grid place-items-center rounded-3xl p-12 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-white/5">
        <svg className="h-8 w-8 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" /><path d="m7 14 3-3 3 3 5-6" />
        </svg>
      </div>
      <h3 className="font-display text-lg font-semibold text-white">Ready to hunt for planets</h3>
      <p className="mt-1 max-w-md text-sm text-white/50">
        Enter a TESS target or pick an example above. TransitSight will detrend the light curve,
        search for periodic dips, classify the signal, and estimate the planet's parameters with a
        confidence score.
      </p>
    </div>
  )
}

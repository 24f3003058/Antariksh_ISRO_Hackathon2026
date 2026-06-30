import { useState } from 'react'
import { EXAMPLE_TARGETS, PRESETS } from '../data/pipeline'

export default function TargetSelector({ onAnalyze, busy }) {
  const [value, setValue] = useState('Pi Mensae')

  const submit = (e) => {
    e.preventDefault()
    const t = value.trim()
    if (t && !busy) onAnalyze(t)
  }

  return (
    <section className="glass rounded-3xl p-5 sm:p-6">
      <label className="mb-2 block text-sm font-medium text-white/70">
        TESS target — star name or TIC ID
      </label>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <svg className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. Pi Mensae or TIC 261136679"
            disabled={busy}
            className="w-full rounded-2xl border border-white/10 bg-space-900/70 py-3 pl-11 pr-4 text-white placeholder-white/30 outline-none transition focus:border-brand-pink/60 focus:ring-2 focus:ring-brand-pink/20 disabled:opacity-60"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-orange to-brand-pink px-6 py-3 font-semibold text-white shadow-lg shadow-brand-pink/20 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Analysing…
            </>
          ) : (
            <>
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
              Analyse
            </>
          )}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/40">Try:</span>
        {EXAMPLE_TARGETS.map((t) => (
          <button
            key={t}
            disabled={busy}
            onClick={() => { setValue(t); onAnalyze(t) }}
            className="group rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 transition hover:border-brand-blue/40 hover:bg-brand-blue/10 hover:text-white disabled:opacity-50"
            title={PRESETS[t].note}
          >
            {t}
            <span className="ml-1.5 text-white/30 group-hover:text-brand-blue">{PRESETS[t].planet}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

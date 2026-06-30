import { STAGES } from '../data/pipeline'

// Horizontal pipeline tracker. `active` = index of the stage currently running
// (-1 idle); `done` marks the whole run complete.
export default function PipelineStages({ active, done }) {
  return (
    <section className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/50">
        Pipeline
      </h2>
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {STAGES.map((s, i) => {
          const state = done || i < active ? 'done' : i === active ? 'active' : 'idle'
          return (
            <li key={s.key} className="relative">
              <div
                className={[
                  'flex h-full flex-col gap-1 rounded-2xl border p-3 transition-all duration-300',
                  state === 'done' && 'border-emerald-400/30 bg-emerald-400/5',
                  state === 'active' && 'border-brand-orange/60 bg-brand-orange/10 pulse-ring',
                  state === 'idle' && 'border-white/10 bg-white/[0.02]',
                ].filter(Boolean).join(' ')}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={[
                      'grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold',
                      state === 'done' && 'bg-emerald-400 text-space-950',
                      state === 'active' && 'bg-brand-orange text-space-950',
                      state === 'idle' && 'bg-white/10 text-white/40',
                    ].filter(Boolean).join(' ')}
                  >
                    {state === 'done' ? '✓' : i + 1}
                  </span>
                  <span className="text-xs font-semibold leading-tight text-white/90">{s.title}</span>
                </div>
                <span className="pl-8 text-[10px] leading-tight text-white/40">{s.sub}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

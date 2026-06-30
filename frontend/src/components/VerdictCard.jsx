import { CLASS_META } from '../data/pipeline'

export default function VerdictCard({ result }) {
  const { label, confidence, probs } = result.classification
  const meta = CLASS_META[label]
  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1])

  return (
    <div className="glass flex flex-col gap-5 rounded-3xl p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/50">Classification</p>
          <p className="mt-1 font-display text-3xl font-bold" style={{ color: meta.color }}>
            {meta.label}
          </p>
        </div>
        <div
          className="grid h-16 w-16 place-items-center rounded-2xl text-center"
          style={{ background: meta.glow, border: `1px solid ${meta.color}55` }}
        >
          <div>
            <p className="text-lg font-bold leading-none" style={{ color: meta.color }}>
              {(confidence * 100).toFixed(0)}%
            </p>
            <p className="text-[9px] uppercase tracking-wide text-white/50">conf.</p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {sorted.map(([cls, p]) => {
          const cm = CLASS_META[cls]
          return (
            <div key={cls}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-white/70">{cm.label}</span>
                <span className="tabular-nums text-white/50">{(p * 100).toFixed(1)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/8">
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{ width: `${p * 100}%`, backgroundColor: cm.color }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-white/60">
        {result.meta.note}
      </p>
    </div>
  )
}

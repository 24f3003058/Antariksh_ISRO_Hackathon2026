import LightCurvePlot from './LightCurvePlot'
import VerdictCard from './VerdictCard'
import ParamGrid from './ParamGrid'
import { CLASS_META } from '../data/pipeline'

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="glass rounded-3xl p-5">
      <div className="mb-3">
        <h3 className="font-display text-base font-semibold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-white/45">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export default function ResultsView({ result }) {
  const accent = CLASS_META[result.classification.label].color
  return (
    <div className="animate-fade-up space-y-4">
      {/* target banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-lg font-semibold text-white">{result.target}</span>
          <span className="text-sm text-white/45">{result.meta.tic}</span>
        </div>
        {result.meta.simulated && (
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] text-amber-300">
            simulated candidate
          </span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <VerdictCard result={result} />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <ParamGrid result={result} />
          <ChartCard title="Phase-folded transit" subtitle="data folded at the detected period, with the fitted BATMAN model">
            <LightCurvePlot
              points={result.folded}
              line={result.model}
              xLabel="Phase"
              yLabel="Normalised flux"
              xDomain={[-0.1, 0.1]}
              yDomain={result.yDomain}
              accent={accent}
            />
          </ChartCard>
        </div>
      </div>

      <ChartCard title="Detrended light curve" subtitle="full TESS sector after Wotan detrending — periodic dips are the transit events">
        <LightCurvePlot
          points={result.lightCurve}
          xLabel="Time (BTJD − 2457000, days)"
          yLabel="Normalised flux"
          yDomain={result.yDomain}
          height={300}
        />
      </ChartCard>
    </div>
  )
}

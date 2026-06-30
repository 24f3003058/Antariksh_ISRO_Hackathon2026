function Stat({ label, value, unit, sub }) {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-white">
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-white/50">{unit}</span>}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-white/40">{sub}</p>}
    </div>
  )
}

export default function ParamGrid({ result }) {
  const p = result.params
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Stat label="Orbital period" value={p.period.toFixed(4)} unit="days" sub={`± ${p.periodErr.toFixed(4)}`} />
      <Stat label="Transit depth" value={p.depthPpm.toLocaleString()} unit="ppm" sub={`± ${p.depthErrPpm} ppm`} />
      <Stat label="Duration" value={p.durationHours.toFixed(2)} unit="hrs" />
      <Stat label="Radius ratio" value={p.rprs.toFixed(4)} unit="Rₚ/R★" />
      <Stat label="Detection SNR" value={p.snr.toFixed(1)} unit="σ" />
      <Stat label="Mid-transit" value={p.t0.toFixed(2)} unit="BTJD" />
    </div>
  )
}

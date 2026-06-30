export default function Header({ live }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-orange via-brand-pink to-brand-blue shadow-lg shadow-brand-pink/20">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44" />
            <path d="m13.56 11.747 4.332-.924" /><path d="m16 21-3.105-6.21" />
            <path d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z" />
            <path d="m6.158 8.633 1.114 4.456" /><path d="m8 21 3.105-6.21" /><circle cx="12" cy="13" r="2" />
          </svg>
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Transit<span className="text-gradient">Sight</span>
          </h1>
          <p className="text-sm text-white/50">AI detection &amp; classification of exoplanet transits</p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-white/70">
          Bharatiya Antariksh Hackathon 2026 · PS7
        </span>
        {live ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 font-medium text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-ring" />
            Live · real TESS data
          </span>
        ) : (
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 font-medium text-amber-300">
            Demo mode
          </span>
        )}
      </div>
    </header>
  )
}

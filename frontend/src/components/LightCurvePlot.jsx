import { useEffect, useRef } from 'react'

// Lightweight canvas scatter plot tuned for thousands of photometric points,
// with an optional overlaid model line (the transit fit).
export default function LightCurvePlot({
  points, line, xLabel, yLabel, xDomain, yDomain,
  accent = '#e83e8c', height = 320,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas.parentElement

    const fmtX = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(1) : v.toFixed(2))
    const fmtY = (v) => v.toFixed(4)

    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const w = parent.clientWidth
      const h = height
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'

      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const m = { l: 62, r: 18, t: 12, b: 38 }
      const pw = w - m.l - m.r
      const ph = h - m.t - m.b

      const xs = points.x, ys = points.y
      let [x0, x1] = xDomain ?? [Math.min(...xs), Math.max(...xs)]
      let [y0, y1] = yDomain ?? [Math.min(...ys), Math.max(...ys)]
      if (x0 === x1) x1 = x0 + 1
      if (y0 === y1) y1 = y0 + 1

      const X = (v) => m.l + ((v - x0) / (x1 - x0)) * pw
      const Y = (v) => m.t + (1 - (v - y0) / (y1 - y0)) * ph

      // grid + tick labels
      ctx.font = '11px Inter, sans-serif'
      ctx.lineWidth = 1
      const xt = 5, yt = 5
      for (let i = 0; i <= xt; i++) {
        const v = x0 + ((x1 - x0) * i) / xt
        const px = X(v)
        ctx.strokeStyle = 'rgba(255,255,255,0.06)'
        ctx.beginPath(); ctx.moveTo(px, m.t); ctx.lineTo(px, m.t + ph); ctx.stroke()
        ctx.fillStyle = 'rgba(231,236,245,0.45)'; ctx.textAlign = 'center'
        ctx.fillText(fmtX(v), px, m.t + ph + 15)
      }
      for (let i = 0; i <= yt; i++) {
        const v = y0 + ((y1 - y0) * i) / yt
        const py = Y(v)
        ctx.strokeStyle = 'rgba(255,255,255,0.06)'
        ctx.beginPath(); ctx.moveTo(m.l, py); ctx.lineTo(m.l + pw, py); ctx.stroke()
        ctx.fillStyle = 'rgba(231,236,245,0.45)'; ctx.textAlign = 'right'
        ctx.fillText(fmtY(v), m.l - 8, py + 3)
      }

      // border
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'
      ctx.strokeRect(m.l, m.t, pw, ph)

      // data points
      ctx.fillStyle = 'rgba(176,188,212,0.5)'
      for (let i = 0; i < xs.length; i++) {
        const px = X(xs[i])
        if (px < m.l - 1 || px > m.l + pw + 1) continue
        const py = Y(ys[i])
        if (py < m.t - 1 || py > m.t + ph + 1) continue
        ctx.fillRect(px, py, 1.5, 1.5)
      }

      // model line
      if (line && line.x.length) {
        ctx.strokeStyle = accent
        ctx.lineWidth = 2.5
        ctx.shadowColor = accent
        ctx.shadowBlur = 8
        ctx.beginPath()
        let started = false
        for (let i = 0; i < line.x.length; i++) {
          const px = X(line.x[i]), py = Y(line.y[i])
          if (px < m.l || px > m.l + pw) continue
          started ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), (started = true))
        }
        ctx.stroke()
        ctx.shadowBlur = 0
      }

      // axis labels
      ctx.fillStyle = 'rgba(231,236,245,0.6)'
      ctx.font = '12px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(xLabel, m.l + pw / 2, h - 4)
      ctx.save()
      ctx.translate(15, m.t + ph / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText(yLabel, 0, 0)
      ctx.restore()
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [points, line, xDomain, yDomain, xLabel, yLabel, accent, height])

  return <canvas ref={canvasRef} />
}

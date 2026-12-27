import { useEffect, useState } from 'react'

// Draws the continuous "journey line": from the hero node, down, along, and into the target ring.
// Positions are measured, so it stays connected at every screen size and in RTL/LTR.
export default function JourneyLine({ wrapRef, fromRef, toRef, bendRef }) {
  const [geo, setGeo] = useState(null)

  // useEffect (not layout): runs after the parent's ref is attached
  useEffect(() => {
    const measure = () => {
      const w = wrapRef.current, a = fromRef.current, b = toRef.current, bend = bendRef?.current
      if (!w || !a || !b) return
      const W = w.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect()
      const sx = A.left + A.width / 2 - W.left, sy = A.top + A.height / 2 - W.top
      const ex = B.left + B.width / 2 - W.left, ey = B.top + B.height / 2 - W.top
      const mobile = W.width < 560
      const sw = mobile ? 6 : W.width < 900 ? 8 : 10
      // horizontal run sits a little below the hero, never too close to the target
      const heroBottom = bend ? bend.getBoundingClientRect().bottom - W.top : (sy + ey) / 2
      const r0 = mobile ? 36 : 64
      let my = Math.min(heroBottom + (mobile ? 40 : 80), ey - r0 - 24)
      const dx = ex - sx, dir = Math.sign(dx) || 1
      const r = Math.max(0, Math.min(r0, Math.abs(dx) / 2, (my - sy) / 2, (ey - my) / 2))
      const d = Math.abs(dx) < 2
        ? `M ${sx} ${sy} V ${ey}`
        : `M ${sx} ${sy} V ${my - r} Q ${sx} ${my} ${sx + dir * r} ${my} H ${ex - dir * r} Q ${ex} ${my} ${ex} ${my + r} V ${ey}`
      setGeo({ w: W.width, h: W.height, d, sw })
    }
    const raf = requestAnimationFrame(measure)
    const ro = new ResizeObserver(measure)
    if (wrapRef.current) ro.observe(wrapRef.current)
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    const t = setTimeout(measure, 700) // after entrance animations settle
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('resize', measure); clearTimeout(t) }
  }, [wrapRef, fromRef, toRef, bendRef])

  if (!geo) return null
  return (
    <svg className="journey-svg" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden>
      <path d={geo.d} pathLength="1" strokeWidth={geo.sw} />
    </svg>
  )
}

import { useEffect, useId, useRef, useState } from 'react'

// The page-long "journey line". It starts at the hero node and passes through every
// section's ring (points), drawing itself as the visitor scrolls. Points are measured
// live, so it stays connected at every width, in RTL/LTR, and while sections animate in.

export default function JourneyLine({ wrapRef, pointsRef, bendRef, enterLast, startTurn, fadeStart }) {
  const [geo, setGeo] = useState(null)
  const drawRef = useRef(null)
  const tipRef = useRef(null)
  const gradRef = useRef(null)
  const gid = 'jlTip' + useId().replace(/:/g, '')
  const geoRef = useRef(null)

  useEffect(() => {
    let raf = 0

    const measure = () => {
      const w = wrapRef.current
      const els = (pointsRef.current || []).filter(Boolean)
      if (!w || els.length < 2) return
      const W = w.getBoundingClientRect()
      const pts = els.map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W.left, y: r.top + r.height / 2 - W.top } })
      const mobile = W.width < 560
      const sw = mobile ? 6 : W.width < 900 ? 8 : 10
      const r0 = mobile ? 32 : 60
      let d = `M ${pts[0].x} ${pts[0].y}`
      if (startTurn) {
        // the line leaves a horizontal rule: keep going the rule's way, then round the corner downwards
        const dir = getComputedStyle(w).direction === 'rtl' ? -1 : 1
        const cx = pts[0].x + dir * r0
        d += ` Q ${cx} ${pts[0].y} ${cx} ${pts[0].y + r0}`
        pts[0] = { x: cx, y: pts[0].y + r0 }
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1]
        const dx = b.x - a.x
        if (Math.abs(dx) < 12) { d += ` L ${b.x} ${b.y}`; continue } // near-straight: no tiny S-bend
        if (enterLast && i === pts.length - 2) {
          // final approach: straight down, one curve, then horizontally into the target ring
          const dir = Math.sign(dx), r = Math.max(0, Math.min(r0, Math.abs(dx), b.y - a.y))
          d += ` V ${b.y - r} Q ${a.x} ${b.y} ${a.x + dir * r} ${b.y} H ${b.x}`
          continue
        }
        let my
        if (i === 0 && bendRef?.current) {
          const heroBottom = bendRef.current.getBoundingClientRect().bottom - W.top
          my = Math.min(heroBottom + (mobile ? 40 : 80), b.y - r0 - 24)
        } else {
          my = b.y - Math.min(mobile ? 40 : 70, (b.y - a.y) / 2)
        }
        const dir = Math.sign(dx)
        const r = Math.max(0, Math.min(r0, Math.abs(dx) / 2, my - a.y, b.y - my))
        d += ` V ${my - r} Q ${a.x} ${my} ${a.x + dir * r} ${my} H ${b.x - dir * r} Q ${b.x} ${my} ${b.x} ${my + r} V ${b.y}`
      }
      const next = { w: W.width, h: W.height, d, sw, ys: pts.map(p => p.y), xs: pts.map(p => p.x) }
      const prev = geoRef.current
      if (!prev || prev.d !== next.d || prev.w !== next.w || prev.h !== next.h) { geoRef.current = next; setGeo(next) }
      return W
    }

    // Fill along the path: the tip follows 60% of the viewport. Horizontal runs are spread over a
    // short scroll window so the fill visibly travels through the curves (in and out, both ways).
    const samples = { d: null, list: [], total: 0, rings: [] }
    const sample = () => {
      const g = geoRef.current, path = drawRef.current
      // only sample once React has put the new path into the DOM (otherwise we'd cache a stale shape)
      if (!g || !path || samples.d === g.d || path.getAttribute('d') !== g.d) return
      const total = path.getTotalLength(), step = 6, list = []
      let prev = null, eff = -Infinity
      for (let l = 0; l <= total + step; l += step) {
        const len = Math.min(l, total), p = path.getPointAtLength(len)
        const flat = prev && Math.abs(p.y - prev.y) < 0.5
        // flat runs consume a little scroll; vertical runs follow the real y again (no drift)
        eff = !prev ? p.y : flat ? eff + Math.abs(p.x - prev.x) * 0.08 : Math.max(eff, p.y)
        list.push({ len, x: p.x, y: p.y, eff }); prev = p
      }
      samples.d = g.d; samples.list = list; samples.total = total
      samples.rings = g.ys.map((y, i) => { if (i === 0) return 0; const hit = list.find(s => Math.abs(s.y - y) < 4 && Math.abs(s.x - g.xs[i]) < 4); return hit ? hit.len : total })
    }
    const paint = () => {
      raf = 0
      const W = measure()
      const g = geoRef.current
      if (!W || !g) return
      sample()
      const list = samples.list
      if (!list.length) return
      const target = window.innerHeight * 0.7 - W.top
      let i = 0
      while (i < list.length - 1 && list[i + 1].eff <= target) i++
      // interpolate between samples so the fill moves continuously, not in 6px steps
      let L = 0
      if (target > list[0].eff) {
        const a = list[i], b = list[i + 1]
        L = b && b.eff > a.eff ? a.len + (b.len - a.len) * Math.min(1, (target - a.eff) / (b.eff - a.eff)) : a.len
      }
      goal = L
      if (!anim) anim = requestAnimationFrame(step)
    }
    // ease the drawn length towards the goal, with a soft fading tip ahead of the solid fill
    const TIP_LEN = 110
    let cur = 0, goal = 0, anim = 0
    const draw = L => {
      const total = samples.total + 10
      const tipLen = TIP_LEN * Math.min(1, L / 140)
      const solid = Math.max(0, L - tipLen)
      if (drawRef.current) drawRef.current.style.strokeDasharray = `${solid} ${total}`
      const tp = tipRef.current, gr = gradRef.current
      if (tp && gr && tipLen > 1) {
        // a gradient laid along the tip's chord: solid at the fill end, clear at the very tip
        const a = tp.getPointAtLength(solid), b = tp.getPointAtLength(Math.min(L, samples.total))
        gr.setAttribute('x1', a.x); gr.setAttribute('y1', a.y); gr.setAttribute('x2', b.x + (b.x === a.x && b.y === a.y ? 0.01 : 0)); gr.setAttribute('y2', b.y)
        tp.style.strokeDasharray = `0 ${solid} ${tipLen} ${total}`
      } else if (tp) tp.style.strokeDasharray = `0 ${total}`
      ;(pointsRef.current || []).forEach((el, k) => el && el.classList.toggle('lit', k === 0 || L >= samples.rings[k] - 3))
    }
    const step = () => {
      anim = 0
      const d = goal - cur
      cur = Math.abs(d) < 0.5 ? goal : cur + d * 0.16
      draw(cur)
      if (cur !== goal) anim = requestAnimationFrame(step)
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint) }

    schedule()
    const ro = new ResizeObserver(schedule)
    if (wrapRef.current) ro.observe(wrapRef.current)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.fonts?.ready.then(schedule)
    const t1 = setTimeout(schedule, 400), t2 = setTimeout(schedule, 1200)
    return () => {
      cancelAnimationFrame(raf); cancelAnimationFrame(anim); ro.disconnect()
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule)
      clearTimeout(t1); clearTimeout(t2)
    }
  }, [wrapRef, pointsRef, bendRef, enterLast, startTurn])

  useEffect(() => { // after the path re-renders, re-apply the clip
    if (!geo) return
    window.dispatchEvent(new Event('scroll'))
  }, [geo])

  if (!geo) return null
  // a line that begins at a section edge fades in instead of starting with a hard cap
  const fade = y0 => `linear-gradient(to bottom, transparent ${Math.max(0, y0 - 4)}px, #000 ${y0 + 110}px)`
  return (
    <svg className="journey-svg" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden
      style={fadeStart ? { WebkitMaskImage: fade(geo.ys[0]), maskImage: fade(geo.ys[0]) } : undefined}>
      <path className="jl-track" d={geo.d} strokeWidth={geo.sw} />
      <path ref={drawRef} className="jl-draw" d={geo.d} strokeWidth={geo.sw} style={{ strokeDasharray: '0 100000' }} />
      <defs>
        <linearGradient id={gid} ref={gradRef} gradientUnits="userSpaceOnUse">
          <stop offset="0" className="jl-stop" stopOpacity="1" /><stop offset="1" className="jl-stop" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path ref={tipRef} className="jl-tip" d={geo.d} strokeWidth={geo.sw}
        style={{ stroke: `url(#${gid})`, strokeDasharray: '0 100000', strokeLinecap: 'butt', fill: 'none' }} />
    </svg>
  )
}

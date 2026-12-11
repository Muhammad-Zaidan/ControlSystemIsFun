/**
 * Lightweight, theme-aware canvas plot with a crosshair tooltip.
 * Handles time series, Bode (log-x), and complex-plane (equal aspect) views.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export interface Series {
  x: ArrayLike<number>
  y: ArrayLike<number>
  color: string // css var name like 's1' or any css color
  label?: string
  width?: number
  dash?: number[]
  unit?: string
  /** draw as step (zero-order hold) */
  step?: boolean
  /** hide from tooltip / legend */
  quiet?: boolean
  points?: boolean
}

export interface Marker {
  x: number
  y: number
  shape: 'x' | 'o' | 'dot' | 'square' | 'diamond'
  color: string
  size?: number
  label?: string
}

export interface RefLine {
  value: number
  axis: 'x' | 'y'
  color?: string
  dash?: number[]
  label?: string
}

export interface Band {
  axis: 'x' | 'y'
  from: number
  to: number
  color: string
  alpha?: number
}

export interface PlotProps {
  series?: Series[]
  markers?: Marker[]
  lines?: RefLine[]
  bands?: Band[]
  xDomain?: [number, number]
  yDomain?: [number, number]
  /** fit y to data but always include this range */
  yInclude?: [number, number]
  xLog?: boolean
  equal?: boolean
  height?: number
  xLabel?: string
  yLabel?: string
  legend?: boolean
  tooltip?: boolean
  title?: ReactNode
  xUnit?: string
  /** pointer interaction in data coordinates (for draggable widgets) */
  onPointer?: (e: { x: number; y: number; type: 'down' | 'move' | 'up' }) => void
  /** overlay drawn after everything (data coords helpers given) */
  overlay?: (ctx: CanvasRenderingContext2D, h: Helpers) => void
  ariaLabel?: string
  formatX?: (v: number) => string
  formatY?: (v: number) => string
  /** draw imaginary/real axes through the origin (s-plane) */
  originAxes?: boolean
  /** shade the right half plane */
  rhp?: boolean
  className?: string
}

export interface Helpers {
  sx: (x: number) => number
  sy: (y: number) => number
  color: (c: string) => string
  plot: { left: number; top: number; width: number; height: number }
}

const css = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim()

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!isFinite(min) || !isFinite(max)) return []
  if (min === max) {
    min -= 1
    max += 1
  }
  const span = max - min
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const norm = raw / mag
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v)
  return out
}

export function fmtNum(v: number): string {
  if (!isFinite(v)) return '—'
  const a = Math.abs(v)
  if (a === 0) return '0'
  if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e')
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return (+v.toFixed(1)).toString()
  if (a >= 1) return (+v.toFixed(2)).toString()
  return (+v.toPrecision(2)).toString()
}

export default function Plot(props: PlotProps) {
  const {
    series: rawSeries = [],
    markers = [],
    lines = [],
    bands = [],
    height = 220,
    xLog = false,
    equal = false,
    legend = true,
    tooltip = true,
  } = props
  const series = rawSeries.filter((s) => s.x && s.y)
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<{ px: number; py: number } | null>(null)
  const helpersRef = useRef<Helpers | null>(null)
  const dragging = useRef(false)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    setWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  // theme changes -> redraw
  const [themeTick, setThemeTick] = useState(0)
  useEffect(() => {
    const mo = new MutationObserver(() => setThemeTick((t) => t + 1))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  const draw = useCallback(() => {
    const cv = canvasRef.current
    if (!cv || width <= 0) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    cv.width = Math.round(width * dpr)
    cv.height = Math.round(height * dpr)
    cv.style.height = `${height}px`
    const ctx = cv.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    const color = (c: string) => (/^s\d$|^sp$|^text|^primary|^accent|^danger|^ok|^warn|^grid|^axis|^border/.test(c) ? css(cv, `--${c}`) : c)
    const textC = css(cv, '--text-3')
    const gridC = css(cv, '--grid')
    const axisC = css(cv, '--axis')

    // ---- domains
    const tx = (v: number) => (xLog ? Math.log10(Math.max(v, 1e-300)) : v)
    let [x0, x1] = props.xDomain ?? [Infinity, -Infinity]
    let [y0, y1] = props.yDomain ?? [Infinity, -Infinity]
    if (!props.xDomain || !props.yDomain) {
      const scan = (xs: ArrayLike<number>, ys: ArrayLike<number>) => {
        for (let i = 0; i < xs.length; i++) {
          const xv = xs[i]
          const yv = ys[i]
          if (!isFinite(xv) || !isFinite(yv)) continue
          if (!props.xDomain) {
            x0 = Math.min(x0, tx(xv))
            x1 = Math.max(x1, tx(xv))
          }
          if (!props.yDomain) {
            y0 = Math.min(y0, yv)
            y1 = Math.max(y1, yv)
          }
        }
      }
      series.forEach((s) => scan(s.x, s.y))
      markers.forEach((m) => scan([m.x], [m.y]))
      if (!props.yDomain) {
        lines.filter((l) => l.axis === 'y').forEach((l) => {
          y0 = Math.min(y0, l.value)
          y1 = Math.max(y1, l.value)
        })
        if (props.yInclude) {
          y0 = Math.min(y0, props.yInclude[0])
          y1 = Math.max(y1, props.yInclude[1])
        }
        const pad = (y1 - y0 || Math.abs(y1) || 1) * 0.08
        y0 -= pad
        y1 += pad
      }
    } else {
      if (xLog) {
        x0 = tx(x0)
        x1 = tx(x1)
      }
    }
    if (props.xDomain && xLog) {
      x0 = tx(props.xDomain[0])
      x1 = tx(props.xDomain[1])
    }
    if (!isFinite(x0) || !isFinite(x1)) {
      x0 = 0
      x1 = 1
    }
    if (!isFinite(y0) || !isFinite(y1)) {
      y0 = -1
      y1 = 1
    }
    if (x1 - x0 < 1e-12) {
      x0 -= 1
      x1 += 1
    }
    if (y1 - y0 < 1e-12) {
      y0 -= 1
      y1 += 1
    }

    // ---- layout
    ctx.font = `11px ${css(cv, '--font') || 'sans-serif'}`
    const yTicksPre = niceTicks(y0, y1, Math.max(3, Math.round(height / 50)))
    const fy = props.formatY ?? fmtNum
    const labelW = Math.max(...yTicksPre.map((v) => ctx.measureText(fy(v)).width), 10)
    const left = Math.ceil(labelW + 12 + (props.yLabel ? 14 : 0))
    const right = 12
    const top = 8
    const bottom = 22 + (props.xLabel ? 14 : 0)
    const pw = Math.max(10, width - left - right)
    const ph = Math.max(10, height - top - bottom)

    if (equal) {
      // equal aspect: expand the smaller span
      const sx = (x1 - x0) / pw
      const sy = (y1 - y0) / ph
      if (sx > sy) {
        const c = (y0 + y1) / 2
        const half = (sx * ph) / 2
        y0 = c - half
        y1 = c + half
      } else {
        const c = (x0 + x1) / 2
        const half = (sy * pw) / 2
        x0 = c - half
        x1 = c + half
      }
    }
    const sx = (v: number) => left + ((tx(v) - x0) / (x1 - x0)) * pw
    const sxRaw = (tv: number) => left + ((tv - x0) / (x1 - x0)) * pw
    const sy = (v: number) => top + (1 - (v - y0) / (y1 - y0)) * ph
    helpersRef.current = { sx, sy, color, plot: { left, top, width: pw, height: ph } }
    ;(helpersRef.current as Helpers & { inv?: unknown }).inv = {
      x: (px: number) => {
        const t = x0 + ((px - left) / pw) * (x1 - x0)
        return xLog ? 10 ** t : t
      },
      y: (py: number) => y0 + (1 - (py - top) / ph) * (y1 - y0),
    }

    // ---- bands & RHP
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, pw, ph)
    ctx.clip()
    if (props.rhp && x1 > 0) {
      ctx.fillStyle = color('danger')
      ctx.globalAlpha = 0.06
      const xs = Math.max(left, sx(0))
      ctx.fillRect(xs, top, left + pw - xs, ph)
      ctx.globalAlpha = 1
    }
    for (const b of bands) {
      ctx.fillStyle = color(b.color)
      ctx.globalAlpha = b.alpha ?? 0.1
      if (b.axis === 'y') {
        const a = sy(b.to)
        const z = sy(b.from)
        ctx.fillRect(left, a, pw, z - a)
      } else {
        const a = sx(b.from)
        const z = sx(b.to)
        ctx.fillRect(a, top, z - a, ph)
      }
      ctx.globalAlpha = 1
    }
    ctx.restore()

    // ---- grid & ticks
    ctx.lineWidth = 1
    ctx.strokeStyle = gridC
    ctx.fillStyle = textC
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'right'
    const yTicks = equal ? niceTicks(y0, y1, Math.max(3, Math.round(height / 50))) : yTicksPre
    for (const v of yTicks) {
      const y = Math.round(sy(v)) + 0.5
      if (y < top - 1 || y > top + ph + 1) continue
      ctx.beginPath()
      ctx.moveTo(left, y)
      ctx.lineTo(left + pw, y)
      ctx.stroke()
      ctx.fillText(fy(v), left - 6, y)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    const fx = props.formatX ?? fmtNum
    if (xLog) {
      for (let d = Math.floor(x0); d <= Math.ceil(x1); d++) {
        for (let m = 1; m < 10; m++) {
          const tv = d + Math.log10(m)
          if (tv < x0 || tv > x1) continue
          const x = Math.round(sxRaw(tv)) + 0.5
          ctx.strokeStyle = gridC
          ctx.globalAlpha = m === 1 ? 1 : 0.45
          ctx.beginPath()
          ctx.moveTo(x, top)
          ctx.lineTo(x, top + ph)
          ctx.stroke()
          ctx.globalAlpha = 1
          if (m === 1) ctx.fillText(d >= 0 && d < 4 ? `${10 ** d}` : `10${sup(d)}`, x, top + ph + 6)
        }
      }
    } else {
      const xt = niceTicks(x0, x1, Math.max(3, Math.round(pw / 80)))
      for (const v of xt) {
        const x = Math.round(sxRaw(v)) + 0.5
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x, top + ph)
        ctx.stroke()
        ctx.fillText(fx(v), x, top + ph + 6)
      }
    }
    // axis frame (bottom/left)
    ctx.strokeStyle = axisC
    ctx.beginPath()
    ctx.moveTo(left + 0.5, top)
    ctx.lineTo(left + 0.5, top + ph + 0.5)
    ctx.lineTo(left + pw, top + ph + 0.5)
    ctx.stroke()
    if (props.originAxes) {
      ctx.strokeStyle = axisC
      ctx.setLineDash([])
      if (y0 < 0 && y1 > 0) {
        ctx.beginPath()
        ctx.moveTo(left, Math.round(sy(0)) + 0.5)
        ctx.lineTo(left + pw, Math.round(sy(0)) + 0.5)
        ctx.stroke()
      }
      if (x0 < 0 && x1 > 0) {
        ctx.beginPath()
        ctx.moveTo(Math.round(sxRaw(0)) + 0.5, top)
        ctx.lineTo(Math.round(sxRaw(0)) + 0.5, top + ph)
        ctx.stroke()
      }
    }
    if (props.xLabel) {
      ctx.fillStyle = textC
      ctx.textAlign = 'right'
      ctx.fillText(props.xLabel, left + pw, top + ph + 22)
    }
    if (props.yLabel) {
      ctx.save()
      ctx.translate(10, top + ph / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = textC
      ctx.fillText(props.yLabel, 0, 0)
      ctx.restore()
    }

    // ---- data
    ctx.save()
    ctx.beginPath()
    ctx.rect(left - 1, top - 1, pw + 2, ph + 2)
    ctx.clip()
    for (const l of lines) {
      ctx.strokeStyle = color(l.color ?? 'sp')
      ctx.setLineDash(l.dash ?? [4, 4])
      ctx.lineWidth = 1.25
      ctx.beginPath()
      if (l.axis === 'y') {
        const y = Math.round(sy(l.value)) + 0.5
        ctx.moveTo(left, y)
        ctx.lineTo(left + pw, y)
      } else {
        const x = Math.round(sx(l.value)) + 0.5
        ctx.moveTo(x, top)
        ctx.lineTo(x, top + ph)
      }
      ctx.stroke()
      if (l.label) {
        ctx.setLineDash([])
        ctx.fillStyle = color(l.color ?? 'sp')
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        if (l.axis === 'y') ctx.fillText(l.label, left + 4, sy(l.value) - 2)
        else ctx.fillText(l.label, sx(l.value) + 4, top + 12)
      }
    }
    ctx.setLineDash([])
    for (const s of series) {
      const n = Math.min(s.x.length, s.y.length)
      if (n === 0) continue
      ctx.strokeStyle = color(s.color)
      ctx.lineWidth = s.width ?? 2
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.setLineDash(s.dash ?? [])
      ctx.beginPath()
      let pen = false
      let prevY = 0
      // decimate to ~2 points per pixel for long buffers
      const stride = Math.max(1, Math.floor(n / (pw * 2)))
      const visit = (i: number) => {
        const xv = s.x[i]
        const yv = s.y[i]
        if (!isFinite(xv) || !isFinite(yv) || (xLog && xv <= 0)) {
          pen = false
          return
        }
        const X = sx(xv)
        const Y = sy(Math.max(Math.min(yv, y1 + (y1 - y0) * 4), y0 - (y1 - y0) * 4))
        if (!pen) {
          ctx.moveTo(X, Y)
          pen = true
        } else {
          if (s.step) ctx.lineTo(X, prevY)
          ctx.lineTo(X, Y)
        }
        prevY = Y
      }
      for (let i = 0; i < n; i += stride) visit(i)
      if ((n - 1) % stride !== 0) visit(n - 1)
      ctx.stroke()
      if (s.points) {
        ctx.fillStyle = color(s.color)
        for (let i = 0; i < n; i++) {
          ctx.beginPath()
          ctx.arc(sx(s.x[i]), sy(s.y[i]), 3, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.setLineDash([])
    const surface = css(cv, '--surface')
    for (const m of markers) {
      const X = sx(m.x)
      const Y = sy(m.y)
      const r = m.size ?? 5
      ctx.strokeStyle = color(m.color)
      ctx.fillStyle = color(m.color)
      ctx.lineWidth = 2
      ctx.beginPath()
      if (m.shape === 'x') {
        ctx.moveTo(X - r, Y - r)
        ctx.lineTo(X + r, Y + r)
        ctx.moveTo(X + r, Y - r)
        ctx.lineTo(X - r, Y + r)
        ctx.stroke()
      } else if (m.shape === 'o') {
        ctx.fillStyle = surface
        ctx.arc(X, Y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      } else if (m.shape === 'square') {
        ctx.rect(X - r, Y - r, 2 * r, 2 * r)
        ctx.fill()
      } else if (m.shape === 'diamond') {
        ctx.moveTo(X, Y - r - 1)
        ctx.lineTo(X + r + 1, Y)
        ctx.lineTo(X, Y + r + 1)
        ctx.lineTo(X - r - 1, Y)
        ctx.closePath()
        ctx.lineWidth = 2
        ctx.strokeStyle = surface
        ctx.fill()
        ctx.stroke()
      } else {
        ctx.arc(X, Y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = surface
        ctx.stroke()
      }
      if (m.label) {
        ctx.fillStyle = textC
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillText(m.label, X + r + 3, Y - 2)
      }
    }
    if (props.overlay && helpersRef.current) props.overlay(ctx, helpersRef.current)
    ctx.restore()

    // ---- crosshair
    if (hover && tooltip && series.some((s) => !s.quiet)) {
      const hx = Math.min(Math.max(hover.px, left), left + pw)
      ctx.strokeStyle = axisC
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(Math.round(hx) + 0.5, top)
      ctx.lineTo(Math.round(hx) + 0.5, top + ph)
      ctx.stroke()
      ctx.setLineDash([])
      const inv = (helpersRef.current as unknown as { inv: { x: (p: number) => number } }).inv
      const xv = inv.x(hx)
      for (const s of series) {
        if (s.quiet) continue
        const i = nearestIndex(s.x, xv)
        if (i < 0) continue
        ctx.fillStyle = color(s.color)
        ctx.strokeStyle = surface
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(sx(s.x[i]), sy(s.y[i]), 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props, width, height, hover, themeTick])

  useLayoutEffect(draw, [draw])

  const toLocal = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { px: e.clientX - r.left, py: e.clientY - r.top }
  }
  const dataCoords = (px: number, py: number) => {
    const inv = (helpersRef.current as unknown as { inv?: { x: (p: number) => number; y: (p: number) => number } })?.inv
    return inv ? { x: inv.x(px), y: inv.y(py) } : { x: 0, y: 0 }
  }

  // tooltip content
  let tip: ReactNode = null
  if (hover && tooltip && helpersRef.current) {
    const { plot } = helpersRef.current
    const inv = (helpersRef.current as unknown as { inv: { x: (p: number) => number } }).inv
    const hx = Math.min(Math.max(hover.px, plot.left), plot.left + plot.width)
    const xv = inv.x(hx)
    const rows = series
      .filter((s) => !s.quiet)
      .map((s) => {
        const i = nearestIndex(s.x, xv)
        return i < 0 ? null : { s, x: s.x[i], y: s.y[i] }
      })
      .filter(Boolean) as { s: Series; x: number; y: number }[]
    if (rows.length) {
      const leftSide = hx > plot.left + plot.width * 0.6
      tip = (
        <div className="plot-tip" style={{ top: Math.max(4, hover.py - 10), left: leftSide ? undefined : hx + 12, right: leftSide ? width - hx + 12 : undefined }}>
          <div className="subtle">
            {(props.formatX ?? fmtNum)(rows[0].x)}
            {props.xUnit ? ` ${props.xUnit}` : ''}
          </div>
          {rows.map(({ s, y }) => (
            <div key={s.label ?? s.color}>
              <span className="sw" style={{ background: resolveColor(wrapRef.current, s.color) }} />
              {s.label ? `${s.label}: ` : ''}
              <b>{(props.formatY ?? fmtNum)(y)}</b>
              {s.unit ? ` ${s.unit}` : ''}
            </div>
          ))}
        </div>
      )
    }
  }

  const legendItems = series.filter((s) => s.label && !s.quiet)
  return (
    <div className={`plot ${props.className ?? ''}`} ref={wrapRef}>
      {props.title && <div className="plot-title">{props.title}</div>}
      {legend && legendItems.length >= 2 && (
        <div className="plot-legend" aria-hidden>
          {legendItems.map((s) => (
            <span key={s.label}>
              <i style={{ borderColor: resolveColor(wrapRef.current, s.color), borderTopStyle: s.dash ? 'dashed' : 'solid' }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={props.ariaLabel ?? (typeof props.title === 'string' ? props.title : 'plot')}
        style={{ cursor: props.onPointer ? 'crosshair' : undefined, touchAction: props.onPointer ? 'none' : 'pan-y' }}
        onPointerMove={(e) => {
          const l = toLocal(e)
          if (tooltip) setHover(l)
          if (props.onPointer && dragging.current) props.onPointer({ ...dataCoords(l.px, l.py), type: 'move' })
        }}
        onPointerDown={(e) => {
          const l = toLocal(e)
          if (tooltip) setHover(l)
          if (props.onPointer) {
            dragging.current = true
            ;(e.target as Element).setPointerCapture(e.pointerId)
            props.onPointer({ ...dataCoords(l.px, l.py), type: 'down' })
          }
        }}
        onPointerUp={(e) => {
          if (props.onPointer && dragging.current) {
            dragging.current = false
            const l = toLocal(e)
            props.onPointer({ ...dataCoords(l.px, l.py), type: 'up' })
          }
          if (e.pointerType !== 'mouse') setHover(null)
        }}
        onPointerLeave={() => setHover(null)}
      />
      {tip}
    </div>
  )
}

function resolveColor(el: Element | null, c: string): string {
  if (!el) return c
  if (/^s\d$|^sp$|^text|^primary|^accent|^danger|^ok|^warn/.test(c)) return getComputedStyle(el).getPropertyValue(`--${c}`).trim()
  return c
}

function nearestIndex(xs: ArrayLike<number>, x: number): number {
  const n = xs.length
  if (!n) return -1
  // assume ascending when it looks ascending; otherwise linear scan
  if (xs[n - 1] >= xs[0]) {
    let lo = 0
    let hi = n - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (xs[mid] < x) lo = mid
      else hi = mid
    }
    return Math.abs(xs[lo] - x) <= Math.abs(xs[hi] - x) ? lo : hi
  }
  let best = 0
  for (let i = 1; i < n; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i
  return best
}

function sup(n: number): string {
  const map: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
  return String(n).split('').map((ch) => map[ch] ?? ch).join('')
}

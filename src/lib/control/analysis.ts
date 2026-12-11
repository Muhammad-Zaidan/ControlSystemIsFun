/** Time- and frequency-domain analysis: step metrics, Bode, margins, root locus, Routh. */
import { type C, c, cabs, carg } from './complex'
import { type Poly, padd, pscale, roots, trim } from './poly'
import { type TF, evalTF, withPade } from './tf'

// ---------------- step metrics ----------------
export interface StepInfo {
  final: number
  riseTime: number | null
  peak: number
  peakTime: number
  overshoot: number // percent
  settlingTime: number | null
  undershoot: number
}

/**
 * Standard step-response metrics.
 * @param ref value considered "100%" (defaults to the final value)
 * @param band settling band as a fraction (0.02 = 2%)
 */
export function stepInfo(t: number[], y: number[], opts: { ref?: number; y0?: number; band?: number } = {}): StepInfo {
  const n = y.length
  const y0 = opts.y0 ?? y[0]
  const tailN = Math.max(3, Math.floor(n * 0.03))
  const final = opts.ref ?? y.slice(n - tailN).reduce((a, b) => a + b, 0) / tailN
  const span = final - y0
  const band = opts.band ?? 0.02
  const sgn = span >= 0 ? 1 : -1
  let peak = y[0]
  let peakTime = t[0]
  let under = 0
  for (let i = 0; i < n; i++) {
    if (sgn * (y[i] - peak) > 0) {
      peak = y[i]
      peakTime = t[i]
    }
    under = Math.max(under, -sgn * (y[i] - y0))
  }
  const cross = (frac: number): number | null => {
    const lvl = y0 + frac * span
    for (let i = 1; i < n; i++) {
      if (sgn * (y[i] - lvl) >= 0) {
        const a = y[i - 1]
        const b = y[i]
        const f = b === a ? 0 : (lvl - a) / (b - a)
        return t[i - 1] + f * (t[i] - t[i - 1])
      }
    }
    return null
  }
  const t10 = cross(0.1)
  const t90 = cross(0.9)
  const riseTime = t10 !== null && t90 !== null ? t90 - t10 : null
  const overshoot = Math.abs(span) < 1e-12 ? 0 : Math.max(0, (sgn * (peak - final)) / Math.abs(span)) * 100
  let settlingTime: number | null = null
  const tol = Math.abs(span) * band
  if (Math.abs(span) > 1e-12) {
    let last = -1
    for (let i = n - 1; i >= 0; i--) {
      if (Math.abs(y[i] - final) > tol) {
        last = i
        break
      }
    }
    if (last === -1) settlingTime = t[0]
    else if (last < n - 1) settlingTime = t[last + 1]
    // still outside the band at the end -> not settled
    if (Math.abs(y[n - 1] - final) > tol) settlingTime = null
  }
  return { final, riseTime, peak, peakTime, overshoot, settlingTime, undershoot: Math.abs(span) > 0 ? (under / Math.abs(span)) * 100 : 0 }
}

// ---------------- frequency response ----------------
export interface Bode {
  w: number[]
  mag: number[] // dB
  phase: number[] // degrees, unwrapped
}

export const logspace = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)))

export function bode(G: TF, wMin = 1e-2, wMax = 1e3, n = 400): Bode {
  const w = logspace(Math.log10(wMin), Math.log10(wMax), n)
  const mag: number[] = []
  const phase: number[] = []
  let prev = 0
  let offset = 0
  w.forEach((wi, i) => {
    const v = evalTF(G, c(0, wi))
    mag.push(20 * Math.log10(Math.max(cabs(v), 1e-300)))
    let ph = (carg(v) * 180) / Math.PI
    if (i > 0) {
      while (ph + offset - prev > 180) offset -= 360
      while (ph + offset - prev < -180) offset += 360
    }
    ph += offset
    prev = ph
    phase.push(ph)
  })
  // shift so the low-frequency phase starts in (-270, 90] like textbooks
  if (phase.length && phase[0] > 90) {
    const k = Math.ceil((phase[0] - 90) / 360)
    for (let i = 0; i < phase.length; i++) phase[i] -= 360 * k
  }
  if (phase.length && phase[0] <= -270) {
    const k = Math.ceil((-270 - phase[0]) / 360)
    for (let i = 0; i < phase.length; i++) phase[i] += 360 * k
  }
  return { w, mag, phase }
}

/** Sensible frequency range from pole/zero locations. */
export function autoFreqRange(G: TF): [number, number] {
  const pts = [...roots(G.den), ...roots(G.num)].map(cabs).filter((v) => v > 1e-6)
  if (G.delay) pts.push(1 / G.delay)
  if (!pts.length) return [1e-2, 1e2]
  const lo = Math.min(...pts)
  const hi = Math.max(...pts)
  return [10 ** Math.floor(Math.log10(lo) - 1), 10 ** Math.ceil(Math.log10(hi) + 1)]
}

export interface Margins {
  gm: number | null // dB
  pm: number | null // deg
  wcg: number | null // gain crossover (|L|=1)
  wcp: number | null // phase crossover (∠L=-180)
}

export function margins(L: TF): Margins {
  const [lo, hi] = autoFreqRange(L)
  const b = bode(L, lo / 10, hi * 10, 2000)
  let wcg: number | null = null
  let pm: number | null = null
  let wcp: number | null = null
  let gm: number | null = null
  for (let i = 1; i < b.w.length; i++) {
    if (wcg === null && b.mag[i - 1] >= 0 && b.mag[i] < 0) {
      const f = b.mag[i - 1] / (b.mag[i - 1] - b.mag[i])
      wcg = b.w[i - 1] * (b.w[i] / b.w[i - 1]) ** f
      const ph = b.phase[i - 1] + f * (b.phase[i] - b.phase[i - 1])
      pm = 180 + ph
      pm = ((((pm + 180) % 360) + 360) % 360) - 180
    }
    // phase crossover at any odd multiple of -180
    if (wcp === null) {
      const k0 = Math.floor((b.phase[i - 1] + 180) / 360)
      const k1 = Math.floor((b.phase[i] + 180) / 360)
      if (k0 !== k1 && b.phase[i] < b.phase[i - 1]) {
        const target = k0 * 360 - 180
        const f = (b.phase[i - 1] - target) / (b.phase[i - 1] - b.phase[i])
        wcp = b.w[i - 1] * (b.w[i] / b.w[i - 1]) ** f
        const m = b.mag[i - 1] + f * (b.mag[i] - b.mag[i - 1])
        gm = -m
      }
    }
  }
  return { gm, pm, wcg, wcp }
}

// ---------------- root locus ----------------
export interface RootLocus {
  k: number[]
  branches: C[][] // branches[b][i] closed-loop root of branch b at gain k[i]
  openPoles: C[]
  openZeros: C[]
}

/** Roots of den + k*num as k sweeps 0 -> ∞ (logarithmic), tracked into continuous branches. */
export function rootLocus(Lin: TF, kMin = 1e-4, kMax = 1e4, n = 260): RootLocus {
  const L = withPade(Lin, 2)
  const num = trim(L.num)
  const den = trim(L.den)
  const ks = [0, ...Array.from({ length: n }, (_, i) => kMin * (kMax / kMin) ** (i / (n - 1)))]
  const openPoles = roots(den)
  const openZeros = roots(num)
  const order = den.length - 1
  const branches: C[][] = Array.from({ length: order }, () => [])
  let prev: C[] | null = null
  for (const k of ks) {
    const cp: Poly = padd(den, pscale(num, k))
    let r = roots(cp)
    while (r.length < order) r.push(c(-1e6, 0))
    if (prev) {
      // greedy nearest-neighbour assignment to keep branches continuous
      const used = new Array(r.length).fill(false)
      const assigned: C[] = new Array(order)
      const pairs: [number, number, number][] = []
      prev.forEach((p, i) => r.forEach((q, j) => pairs.push([Math.hypot(p.re - q.re, p.im - q.im), i, j])))
      pairs.sort((a, b) => a[0] - b[0])
      const done = new Array(order).fill(false)
      for (const [, i, j] of pairs) {
        if (done[i] || used[j]) continue
        assigned[i] = r[j]
        done[i] = true
        used[j] = true
      }
      r = assigned
    }
    r.forEach((z, b) => branches[b].push(z))
    prev = r
  }
  return { k: ks, branches, openPoles, openZeros }
}

// ---------------- Routh–Hurwitz ----------------
export interface Routh {
  table: number[][]
  signChanges: number
  stable: boolean
  notes: string[]
}

export function routh(pIn: Poly): Routh {
  const p = trim(pIn)
  const n = p.length - 1
  const cols = Math.ceil((n + 1) / 2)
  const table: number[][] = []
  const notes: string[] = []
  const r0 = new Array(cols).fill(0)
  const r1 = new Array(cols).fill(0)
  p.forEach((a, i) => (i % 2 === 0 ? (r0[i / 2] = a) : (r1[(i - 1) / 2] = a)))
  table.push(r0, r1)
  const eps = 1e-6
  for (let row = 2; row <= n; row++) {
    const a = table[row - 2]
    const b = table[row - 1].slice()
    if (b.every((v) => Math.abs(v) < 1e-12)) {
      // row of zeros: use derivative of auxiliary polynomial
      const order = n - row + 2
      for (let j = 0; j < cols; j++) b[j] = a[j] * (order - 2 * j)
      table[row - 1] = b
      notes.push('zero-row')
    }
    if (Math.abs(b[0]) < 1e-12) {
      b[0] = eps
      table[row - 1] = b
      notes.push('epsilon')
    }
    const next = new Array(cols).fill(0)
    for (let j = 0; j < cols - 1; j++) next[j] = (b[0] * a[j + 1] - a[0] * b[j + 1]) / b[0]
    table.push(next)
  }
  let changes = 0
  for (let i = 1; i < table.length; i++) if (Math.sign(table[i][0]) !== Math.sign(table[i - 1][0]) && table[i][0] !== 0) changes++
  const s0 = Math.sign(table[0][0])
  const stable = changes === 0 && !notes.length && table.every((r) => Math.sign(r[0]) === s0)
  return { table, signChanges: changes, stable, notes }
}

/** Damping ratio and natural frequency of a complex pole. */
export function poleDamping(p: C): { zeta: number; wn: number } {
  const wn = cabs(p)
  return { wn, zeta: wn === 0 ? 1 : -p.re / wn }
}

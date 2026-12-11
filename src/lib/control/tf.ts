/** Transfer functions and state-space models (SISO). */
import { type C, c, cdiv, cmul, cexp } from './complex'
import { type Poly, padd, pmul, pscale, polyvalC, roots, trim } from './poly'
import { type Mat, eye, expm, faddeev, mmul, mvec, zeros } from './matrix'

export interface TF {
  num: Poly
  den: Poly
  /** pure input delay in seconds (handled exactly in frequency domain) */
  delay?: number
}

export const tf = (num: Poly, den: Poly, delay = 0): TF => normalize({ num, den, delay })

/** Remove common factors of s and scale so the leading denominator coefficient is 1. */
export function normalize(G: TF): TF {
  let num = trim(G.num)
  let den = trim(G.den)
  while (num.length > 1 && den.length > 1 && Math.abs(num[num.length - 1]) < 1e-14 && Math.abs(den[den.length - 1]) < 1e-14) {
    num = num.slice(0, -1)
    den = den.slice(0, -1)
  }
  const k = den[0]
  return { num: num.map((v) => v / k), den: den.map((v) => v / k), delay: G.delay ?? 0 }
}

export const series = (...Gs: TF[]): TF =>
  Gs.reduce((a, b) => normalize({ num: pmul(a.num, b.num), den: pmul(a.den, b.den), delay: (a.delay ?? 0) + (b.delay ?? 0) }))

export const parallel = (a: TF, b: TF): TF =>
  normalize({ num: padd(pmul(a.num, b.den), pmul(b.num, a.den)), den: pmul(a.den, b.den) })

/** Closed loop G/(1 ± GH). sign = -1 for negative feedback. Delays must be approximated beforehand. */
export function feedback(G: TF, H: TF = tf([1], [1]), sign = -1): TF {
  const num = pmul(G.num, H.den)
  const den = padd(pmul(G.den, H.den), pscale(pmul(G.num, H.num), -sign))
  return normalize({ num, den })
}

export const gain = (G: TF, k: number): TF => ({ ...G, num: pscale(G.num, k) })

export function evalTF(G: TF, s: C): C {
  let v = cdiv(polyvalC(G.num, s), polyvalC(G.den, s))
  if (G.delay) v = cmul(v, cexp(c(-s.re * G.delay, -s.im * G.delay)))
  return v
}

export const poles = (G: TF): C[] => roots(G.den)
export const zerosOf = (G: TF): C[] => roots(G.num)

export function dcGain(G: TF): number {
  const n = G.num[G.num.length - 1]
  const d = G.den[G.den.length - 1]
  if (Math.abs(d) < 1e-14) return n === 0 ? 0 : Infinity
  return n / d
}

/** Padé approximation of e^{-θs}. */
export function pade(theta: number, order = 2): TF {
  if (theta <= 0) return tf([1], [1])
  if (order === 1) return tf([-theta / 2, 1], [theta / 2, 1])
  if (order === 2) return tf([theta * theta / 12, -theta / 2, 1], [theta * theta / 12, theta / 2, 1])
  const t = theta
  return tf([-(t ** 3) / 120, t * t / 10, -t / 2, 1], [t ** 3 / 120, t * t / 10, t / 2, 1])
}

/** Replace the exact delay by a rational Padé approximation (for root locus / closed loop). */
export function withPade(G: TF, order = 2): TF {
  if (!G.delay) return G
  return series({ num: G.num, den: G.den }, pade(G.delay, order))
}

// ---------------- state space ----------------
export interface SS {
  A: Mat
  B: Mat // n x 1
  C: Mat // 1 x n
  D: number
}

/** Controllable canonical form. Requires a proper TF. */
export function tf2ss(Gin: TF): SS {
  const G = normalize(Gin)
  const n = G.den.length - 1
  const num = new Array(n + 1 - G.num.length).fill(0).concat(G.num)
  if (n === 0) return { A: [[0]], B: [[0]], C: [[0]], D: num[0] / G.den[0] }
  const D = num[0]
  const A = zeros(n, n)
  for (let i = 0; i < n - 1; i++) A[i][i + 1] = 1
  for (let j = 0; j < n; j++) A[n - 1][j] = -G.den[n - j]
  const B = zeros(n, 1)
  B[n - 1][0] = 1
  const Cm = zeros(1, n)
  for (let j = 0; j < n; j++) Cm[0][j] = num[n - j] - G.den[n - j] * D
  return { A, B, C: Cm, D }
}

/** SISO state space -> transfer function using Faddeev–LeVerrier. */
export function ss2tf(sys: SS): TF {
  const { charPoly, adj } = faddeev(sys.A)
  const n = sys.A.length
  // C adj(sI-A) B = sum_k C M_k B s^{n-1-k}
  const num = new Array(n + 1).fill(0)
  for (let k = 0; k < n; k++) {
    const MB = mmul(adj[k], sys.B)
    num[k + 1] = mmul(sys.C, MB)[0][0]
  }
  const full = padd(num, pscale(charPoly, sys.D))
  return normalize({ num: full.map((v) => (Math.abs(v) < 1e-10 * Math.max(...full.map(Math.abs)) ? 0 : v)), den: charPoly })
}

/** Exact zero-order-hold discretization. */
export function c2d(sys: SS, h: number): { Ad: Mat; Bd: Mat } {
  const n = sys.A.length
  const m = sys.B[0].length
  const M = zeros(n + m, n + m)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) M[i][j] = sys.A[i][j] * h
    for (let j = 0; j < m; j++) M[i][n + j] = sys.B[i][j] * h
  }
  const E = expm(M)
  return {
    Ad: E.slice(0, n).map((r) => r.slice(0, n)),
    Bd: E.slice(0, n).map((r) => r.slice(n)),
  }
}

export interface TimeResponse {
  t: number[]
  y: number[]
}

/** Response of a TF to an arbitrary input u(t) sampled on a uniform grid (ZOH between samples). */
export function lsim(G: TF, u: (t: number) => number, tEnd: number, N = 600): TimeResponse {
  const Gr = withPade(G, 3)
  const sys = tf2ss(Gr)
  const h = tEnd / N
  const { Ad, Bd } = c2d(sys, h)
  let x = new Array(sys.A.length).fill(0)
  const t: number[] = []
  const y: number[] = []
  for (let k = 0; k <= N; k++) {
    const tk = k * h
    const uk = u(tk)
    t.push(tk)
    y.push(mmul(sys.C, x.map((v) => [v]))[0][0] + sys.D * uk)
    const ax = mvec(Ad, x)
    x = ax.map((v, i) => v + Bd[i][0] * uk)
  }
  return { t, y }
}

export const step = (G: TF, tEnd: number, N = 600, amp = 1) => lsim(G, (t) => (t >= 0 ? amp : 0), tEnd, N)
export const impulse = (G: TF, tEnd: number, N = 600): TimeResponse => {
  // impulse = derivative of step response -> s G(s) step; use G*s when proper enough, otherwise numerical diff
  const r = step(G, tEnd, N)
  const h = tEnd / N
  const y = r.y.map((_, i) => (i === 0 ? (r.y[1] - r.y[0]) / h : (r.y[i] - r.y[i - 1]) / h))
  return { t: r.t, y }
}

/** Heuristic simulation horizon: ~ 5 slowest time constants, bounded. */
export function autoHorizon(G: TF, fallback = 10): number {
  const p = poles(withPade(G, 2))
  const stable = p.filter((z) => z.re < -1e-9)
  if (!stable.length) return fallback
  const slow = Math.min(...stable.map((z) => -z.re))
  const osc = Math.max(...p.map((z) => Math.abs(z.im)), 0)
  let T = 6 / slow
  if (osc > 0) T = Math.max(T, (4 * Math.PI) / osc)
  return Math.min(Math.max(T, 0.05), 2000)
}

export const identity = (n: number) => eye(n)

/** Pretty-print a polynomial in s as LaTeX. */
export function polyTex(p: Poly, v = 's', digits = 3): string {
  const q = trim(p)
  const n = q.length - 1
  const parts: string[] = []
  q.forEach((a, i) => {
    if (Math.abs(a) < 1e-12) return
    const pow = n - i
    const abs = Math.abs(a)
    let coef = +abs.toPrecision(digits) + ''
    if (abs >= 1e5 || (abs < 1e-3 && abs > 0)) {
      const [m, e] = abs.toExponential(2).split('e')
      coef = `${+m}\\times10^{${+e}}`
    }
    if (pow > 0 && coef === '1') coef = ''
    const term = pow === 0 ? coef || '1' : pow === 1 ? `${coef}${v}` : `${coef}${v}^{${pow}}`
    parts.push((a < 0 ? '-' : parts.length ? '+' : '') + term)
  })
  return parts.length ? parts.join(' ') : '0'
}

export function tfTex(G: TF, v = 's'): string {
  const body = `\\dfrac{${polyTex(G.num, v)}}{${polyTex(G.den, v)}}`
  return G.delay ? `${body}\\,e^{-${+G.delay.toPrecision(3)}${v}}` : body
}

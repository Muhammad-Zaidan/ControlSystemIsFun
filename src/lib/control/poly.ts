/**
 * Polynomials are stored as coefficient arrays, highest power first:
 *   [a0, a1, ..., an]  ->  a0 s^n + a1 s^(n-1) + ... + an
 */
import { type C, c, cadd, cmul, cdiv, csub, cabs } from './complex'

export type Poly = number[]

const EPS = 1e-12

export function trim(p: Poly): Poly {
  let i = 0
  while (i < p.length - 1 && Math.abs(p[i]) < EPS) i++
  return p.slice(i)
}

export function degree(p: Poly): number {
  return trim(p).length - 1
}

export function padd(a: Poly, b: Poly): Poly {
  const n = Math.max(a.length, b.length)
  const out = new Array(n).fill(0)
  for (let i = 0; i < a.length; i++) out[n - a.length + i] += a[i]
  for (let i = 0; i < b.length; i++) out[n - b.length + i] += b[i]
  return trim(out)
}

export function pscale(a: Poly, k: number): Poly {
  return a.map((v) => v * k)
}

export function psub(a: Poly, b: Poly): Poly {
  return padd(a, pscale(b, -1))
}

export function pmul(a: Poly, b: Poly): Poly {
  const out = new Array(a.length + b.length - 1).fill(0)
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j]
  return trim(out)
}

/** Build a monic polynomial from its roots (complex-conjugate pairs give real coefficients). */
export function fromRoots(roots: C[]): Poly {
  let p: C[] = [c(1)]
  for (const r of roots) {
    const next: C[] = new Array(p.length + 1).fill(0).map(() => c(0))
    for (let i = 0; i < p.length; i++) {
      next[i] = cadd(next[i], p[i])
      next[i + 1] = csub(next[i + 1], cmul(p[i], r))
    }
    p = next
  }
  return p.map((z) => z.re)
}

export function polyval(p: Poly, s: number): number {
  let acc = 0
  for (const a of p) acc = acc * s + a
  return acc
}

export function polyvalC(p: Poly, s: C): C {
  let acc = c(0)
  for (const a of p) acc = cadd(cmul(acc, s), c(a))
  return acc
}

export function pderiv(p: Poly): Poly {
  const n = p.length - 1
  if (n <= 0) return [0]
  return p.slice(0, n).map((a, i) => a * (n - i))
}

/**
 * Roots by the Aberth–Ehrlich method (simultaneous, cubically convergent).
 * Exact zero roots are factored out first for accuracy.
 */
export function roots(pIn: Poly): C[] {
  let p = trim(pIn)
  const out: C[] = []
  // factor out roots at the origin
  while (p.length > 1 && Math.abs(p[p.length - 1]) < EPS * Math.max(1, Math.abs(p[0]))) {
    out.push(c(0))
    p = p.slice(0, -1)
  }
  const n = p.length - 1
  if (n < 1) return out
  const a0 = p[0]
  const q = p.map((v) => v / a0)
  if (n === 1) return [...out, c(-q[1])]
  if (n === 2) {
    const [, b, cc] = q
    const disc = b * b - 4 * cc
    if (disc >= 0) {
      const sq = Math.sqrt(disc)
      // numerically stable quadratic formula
      const r1 = (-b - Math.sign(b || 1) * sq) / 2
      const r2 = r1 !== 0 ? cc / r1 : -b - r1
      return [...out, c(r1), c(r2)]
    }
    const sq = Math.sqrt(-disc) / 2
    return [...out, c(-b / 2, sq), c(-b / 2, -sq)]
  }
  // Cauchy-style bound for initial radius
  let radius = 0
  for (let i = 1; i <= n; i++) radius = Math.max(radius, Math.abs(q[i]) ** (1 / i))
  radius = Math.max(radius, 1e-3) * 1.1
  let z: C[] = []
  for (let k = 0; k < n; k++) {
    const th = (2 * Math.PI * k) / n + 0.4
    z.push(c(radius * Math.cos(th), radius * Math.sin(th)))
  }
  const dq = pderiv(q)
  for (let iter = 0; iter < 500; iter++) {
    let maxStep = 0
    const next = z.slice()
    for (let k = 0; k < n; k++) {
      const pv = polyvalC(q, z[k])
      const dv = polyvalC(dq, z[k])
      if (cabs(pv) === 0) continue
      const ratio = cdiv(pv, dv)
      let sum = c(0)
      for (let j = 0; j < n; j++) {
        if (j === k) continue
        const diff = csub(z[k], z[j])
        if (cabs(diff) < 1e-300) continue
        sum = cadd(sum, cdiv(c(1), diff))
      }
      const denom = csub(c(1), cmul(ratio, sum))
      const w = cabs(denom) < 1e-300 ? ratio : cdiv(ratio, denom)
      next[k] = csub(z[k], w)
      maxStep = Math.max(maxStep, cabs(w) / Math.max(1, cabs(z[k])))
    }
    z = next
    if (maxStep < 1e-14) break
  }
  // clean tiny imaginary parts so real roots read as real
  const scale = Math.max(1, radius)
  for (const r of z) {
    if (Math.abs(r.im) < 1e-9 * scale) r.im = 0
    if (Math.abs(r.re) < 1e-12 * scale) r.re = 0
  }
  return [...out, ...z].sort((a, b) => b.re - a.re || b.im - a.im)
}

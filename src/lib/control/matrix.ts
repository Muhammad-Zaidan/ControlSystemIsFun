/** Small dense-matrix utilities (row-major number[][]). Sized for control problems (n <= ~10). */
export type Mat = number[][]
export type Vec = number[]

export const zeros = (r: number, c: number): Mat => Array.from({ length: r }, () => new Array(c).fill(0))
export const eye = (n: number): Mat => zeros(n, n).map((row, i) => row.map((_, j) => (i === j ? 1 : 0)))
export const clone = (A: Mat): Mat => A.map((r) => r.slice())
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]))

export function mmul(A: Mat, B: Mat): Mat {
  const n = A.length
  const m = B[0].length
  const k = B.length
  const out = zeros(n, m)
  for (let i = 0; i < n; i++)
    for (let p = 0; p < k; p++) {
      const a = A[i][p]
      if (a === 0) continue
      for (let j = 0; j < m; j++) out[i][j] += a * B[p][j]
    }
  return out
}

export const madd = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((v, j) => v + B[i][j]))
export const msub = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((v, j) => v - B[i][j]))
export const mscale = (A: Mat, k: number): Mat => A.map((r) => r.map((v) => v * k))
export const mvec = (A: Mat, x: Vec): Vec => A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0))
export const colVec = (x: Vec): Mat => x.map((v) => [v])
export const trace = (A: Mat): number => A.reduce((s, r, i) => s + r[i], 0)
export const normInf = (A: Mat): number => Math.max(...A.map((r) => r.reduce((s, v) => s + Math.abs(v), 0)))

/** Solve A X = B by Gaussian elimination with partial pivoting. */
export function solve(A: Mat, B: Mat): Mat {
  const n = A.length
  const M = A.map((r, i) => [...r, ...B[i]])
  const m = B[0].length
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    if (Math.abs(M[piv][col]) < 1e-14) throw new Error('Matriks singular')
    ;[M[col], M[piv]] = [M[piv], M[col]]
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col] / M[col][col]
      if (f === 0) continue
      for (let j = col; j < n + m; j++) M[r][j] -= f * M[col][j]
    }
  }
  return M.map((r, i) => r.slice(n).map((v) => v / M[i][i]))
}

export const inv = (A: Mat): Mat => solve(A, eye(A.length))

/** Matrix exponential: scaling & squaring with a degree-8 Taylor/Padé-like series. */
export function expm(A: Mat): Mat {
  const n = A.length
  const nrm = normInf(A)
  let s = 0
  if (nrm > 0.5) s = Math.max(0, Math.ceil(Math.log2(nrm / 0.5)))
  const As = mscale(A, 1 / 2 ** s)
  // Padé (6,6)
  const coef = [1, 1 / 2, 5 / 44, 1 / 66, 1 / 792, 1 / 15840, 1 / 665280]
  let X = eye(n)
  let N = eye(n)
  let D = eye(n)
  for (let k = 1; k < coef.length; k++) {
    X = mmul(As, X)
    const term = mscale(X, coef[k])
    N = madd(N, term)
    D = k % 2 === 0 ? madd(D, term) : msub(D, term)
  }
  let E = solve(D, N)
  for (let k = 0; k < s; k++) E = mmul(E, E)
  return E
}

/** Characteristic polynomial and adjugate coefficients via Faddeev–LeVerrier. */
export function faddeev(A: Mat): { charPoly: number[]; adj: Mat[] } {
  const n = A.length
  const coeffs = [1]
  const adj: Mat[] = []
  let M = eye(n)
  for (let k = 1; k <= n; k++) {
    adj.push(M)
    const AM = mmul(A, M)
    const ck = -trace(AM) / k
    coeffs.push(ck)
    M = madd(AM, mscale(eye(n), ck))
  }
  return { charPoly: coeffs, adj }
}

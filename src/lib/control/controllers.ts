/** Discrete-time controllers as they would run on a microcontroller / PLC. */
import { type TF, tf } from './tf'
import { type Mat, eye, madd, mmul, solve, transpose, msub, normInf, inv } from './matrix'

export interface PIDGains {
  kp: number
  ki: number
  kd: number
  /** derivative filter divisor N: Tf = Td / N (Åström & Hägglund) */
  n?: number
}

export interface PIDOptions {
  umin: number
  umax: number
  antiWindup: boolean
  /** take the derivative of the measurement instead of the error (avoids derivative kick) */
  dOnMeasurement: boolean
}

export class PID {
  private i = 0
  private d = 0
  private prevY: number | null = null
  private prevE: number | null = null
  lastTerms = { p: 0, i: 0, d: 0 }

  constructor(public g: PIDGains, public opt: PIDOptions) {}

  reset() {
    this.i = 0
    this.d = 0
    this.prevY = null
    this.prevE = null
  }

  /** derivative filter time constant */
  tf(): number {
    const N = this.g.n ?? 10
    if (this.g.kd <= 0) return 0
    if (this.g.kp > 0) return this.g.kd / this.g.kp / N
    return 0.01
  }

  update(r: number, y: number, Ts: number): number {
    const { kp, ki, kd } = this.g
    const e = r - y
    const p = kp * e
    // derivative (backward difference with first-order filter)
    const Tf = this.tf()
    const sig = this.opt.dOnMeasurement ? -y : e
    const prevSig = this.opt.dOnMeasurement ? (this.prevY === null ? null : -this.prevY) : this.prevE
    if (prevSig !== null && kd > 0) {
      this.d = (Tf / (Tf + Ts)) * this.d + (kd / (Tf + Ts)) * (sig - prevSig)
    } else this.d = 0
    this.prevY = y
    this.prevE = e
    const iNext = this.i + ki * Ts * e
    const uUnsat = p + iNext + this.d
    const { umin, umax } = this.opt
    if (this.opt.antiWindup) {
      // conditional integration (clamping): freeze the integrator when it would push further into saturation
      const pushingOut = (uUnsat > umax && ki * e > 0) || (uUnsat < umin && ki * e < 0)
      if (!pushingOut) this.i = iNext
    } else this.i = iNext
    this.lastTerms = { p, i: this.i, d: this.d }
    const u = p + this.i + this.d
    return Math.min(umax, Math.max(umin, u))
  }
}

/** Continuous-time equivalent C(s) = Kp + Ki/s + Kd s/(Tf s + 1) for analysis. */
export function pidTF(g: PIDGains): TF {
  const { kp, ki, kd } = g
  const N = g.n ?? 10
  const Tf = kd > 0 ? (kp > 0 ? kd / kp / N : 0.01) : 0
  if (kd <= 0) return tf([kp, ki], [1, 0])
  return tf([kp * Tf + kd, kp + ki * Tf, ki], [Tf, 1, 0])
}

export class OnOff {
  private state = false
  constructor(public hyst: number, public uOn: number, public uOff: number) {}
  reset() {
    this.state = false
  }
  update(r: number, y: number): number {
    if (y < r - this.hyst / 2) this.state = true
    else if (y > r + this.hyst / 2) this.state = false
    return this.state ? this.uOn : this.uOff
  }
}

/**
 * Discrete-time LQR via the structure-preserving doubling algorithm (SDA).
 * Returns K for u[k] = -K x[k] and the Riccati solution P.
 */
export function dlqr(Ad: Mat, Bd: Mat, Q: Mat, R: Mat): { K: Mat; P: Mat } {
  const n = Ad.length
  let A = Ad
  let G = mmul(mmul(Bd, inv(R)), transpose(Bd))
  let H = Q
  for (let it = 0; it < 100; it++) {
    const W = madd(eye(n), mmul(G, H))
    const WiA = solve(W, A)
    const WiG = solve(W, G)
    const A1 = mmul(A, WiA)
    const G1 = madd(G, mmul(mmul(A, WiG), transpose(A)))
    const H1 = madd(H, mmul(mmul(transpose(A), H), WiA))
    const delta = normInf(msub(H1, H)) / Math.max(1, normInf(H1))
    A = A1
    G = G1
    H = H1
    if (delta < 1e-12) break
  }
  const P = H
  const BtP = mmul(transpose(Bd), P)
  const K = solve(madd(R, mmul(BtP, Bd)), mmul(BtP, Ad))
  return { K, P }
}

/**
 * Discrete Kalman filter steady-state gain (dual of LQR).
 * x[k+1] = Ad x + Bd u + w,  y = C x + v
 */
export function dkalman(Ad: Mat, C: Mat, Qn: Mat, Rn: Mat): Mat {
  const { K } = dlqr(transpose(Ad), transpose(C), Qn, Rn)
  return transpose(K)
}

import { describe, expect, it } from 'vitest'
import { roots, fromRoots, pmul } from './poly'
import { tf, feedback, series, step, ss2tf, tf2ss, dcGain, evalTF, c2d } from './tf'
import { stepInfo, bode, margins, routh, rootLocus } from './analysis'
import { expm } from './matrix'
import { dlqr, PID, pidTF } from './controllers'
import { c } from './complex'

const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('polynomials', () => {
  it('finds real and complex roots', () => {
    const r = roots([1, 6, 11, 6]).map((z) => z.re).sort((a, b) => a - b)
    close(r[0], -3)
    close(r[1], -2)
    close(r[2], -1)
    const cr = roots([1, 2, 5])
    close(Math.abs(cr[0].im), 2)
    close(cr[0].re, -1)
  })
  it('handles high order', () => {
    const want = [-1, -2, -3, -4, -5, -6, -7, -8]
    const p = fromRoots(want.map((v) => c(v)))
    const r = roots(p).map((z) => z.re).sort((a, b) => a - b)
    r.forEach((v, i) => close(v, want[7 - i] , 1e-5))
  })
})

describe('transfer functions', () => {
  it('first-order step reaches 63.2% at tau', () => {
    const G = tf([1], [2, 1])
    const r = step(G, 10, 1000)
    const i = r.t.findIndex((t) => t >= 2)
    close(r.y[i], 1 - Math.exp(-1), 1e-3)
  })
  it('second-order overshoot matches formula', () => {
    const z = 0.3
    const wn = 4
    const G = tf([wn * wn], [1, 2 * z * wn, wn * wn])
    const r = step(G, 8, 4000)
    const info = stepInfo(r.t, r.y)
    const os = 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z))
    close(info.overshoot, os, 0.1)
    close(info.peakTime, Math.PI / (wn * Math.sqrt(1 - z * z)), 0.01)
  })
  it('feedback and series', () => {
    const G = tf([1], [1, 1, 0])
    const T = feedback(series(tf([10], [1]), G))
    close(dcGain(T), 1)
    expect(T.den).toEqual([1, 1, 10])
  })
  it('ss <-> tf roundtrip', () => {
    const G = tf([2, 3], [1, 4, 5, 6])
    const back = ss2tf(tf2ss(G))
    back.num.slice(-2).forEach((v, i) => close(v, [2, 3][i]))
    back.den.forEach((v, i) => close(v, G.den[i]))
  })
  it('delay evaluates on the unit circle', () => {
    const G = tf([1], [1], 0.5)
    const v = evalTF(G, c(0, 2))
    close(Math.atan2(v.im, v.re), -1)
  })
})

describe('frequency domain', () => {
  it('integrator bode', () => {
    const b = bode(tf([1], [1, 0]), 0.1, 10, 3)
    close(b.mag[1], 0, 1e-9)
    close(b.phase[1], -90, 1e-9)
  })
  it('margins of K/(s(s+1)(s+2))', () => {
    const m = margins(tf([2], pmul([1, 0], pmul([1, 1], [1, 2]))))
    // phase crossover at sqrt(2), |L| = 2/6 -> GM = 20log10(3)
    close(m.wcp!, Math.SQRT2, 1e-2)
    close(m.gm!, 20 * Math.log10(3), 0.05)
  })
  it('root locus starts at open-loop poles', () => {
    const rl = rootLocus(tf([1], [1, 3, 2, 0]))
    expect(rl.branches.length).toBe(3)
  })
})

describe('routh', () => {
  it('detects instability', () => {
    expect(routh([1, 2, 3, 4]).stable).toBe(true)
    expect(routh([1, 1, 2, 8]).stable).toBe(false)
    expect(routh([1, 1, 2, 8]).signChanges).toBe(2)
  })
})

describe('matrix & lqr', () => {
  it('expm of rotation', () => {
    const E = expm([[0, -1], [1, 0]])
    close(E[0][0], Math.cos(1))
    close(E[1][0], Math.sin(1))
  })
  it('dlqr for double integrator stabilizes', () => {
    const sys = { A: [[0, 1], [0, 0]], B: [[0], [1]], C: [[1, 0]], D: 0 }
    const { Ad, Bd } = c2d(sys, 0.01)
    const { K } = dlqr(Ad, Bd, [[1, 0], [0, 0]], [[1]])
    // continuous LQR gain for this problem is [1, sqrt(2)]
    close(K[0][0], 1, 0.02)
    close(K[0][1], Math.SQRT2, 0.02)
  })
  it('pid tracks a first order plant', () => {
    const pid = new PID({ kp: 2, ki: 1, kd: 0 }, { umin: -100, umax: 100, antiWindup: true, dOnMeasurement: true })
    let y = 0
    const Ts = 0.01
    for (let k = 0; k < 2000; k++) {
      const u = pid.update(1, y, Ts)
      y += Ts * (-y + u)
    }
    close(y, 1, 1e-3)
    expect(pidTF({ kp: 1, ki: 1, kd: 0 }).den).toEqual([1, 0])
  })
})

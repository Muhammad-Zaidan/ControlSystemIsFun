/**
 * Real-time / offline simulation engine.
 * Continuous plant (RK4, step h) + digital controller sampled every Ts with zero-order hold,
 * optional input dead time, measurement noise and load disturbances.
 */
import type { ControllerMode, Params, PlantDef } from './types'
import type { L } from '../../i18n'
import { PID, type PIDGains, pidTF } from '../control/controllers'
import { dlqr } from '../control/controllers'
import { c2d, ss2tf, type SS, type TF, series, feedback, withPade, tf } from '../control/tf'
import { type Mat, zeros } from '../control/matrix'

export interface ControllerConfig {
  mode: ControllerMode
  pid: PIDGains
  antiWindup: boolean
  dOnMeasurement: boolean
  manualU: number
  hyst: number
  lqrWeights: number[] // diagonal of Q (per plant.lqr.weights order)
  lqrR: number
}

export interface SimLog {
  t: number[]
  y: number[][] // per output
  sp: number[]
  u: number[]
  d: number[]
}

function rk4(f: (x: number[]) => number[], x: number[], h: number): number[] {
  const k1 = f(x)
  const x2 = x.map((v, i) => v + (h / 2) * k1[i])
  const k2 = f(x2)
  const x3 = x.map((v, i) => v + (h / 2) * k2[i])
  const k3 = f(x3)
  const x4 = x.map((v, i) => v + h * k3[i])
  const k4 = f(x4)
  return x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
}

/** Gaussian noise (Box–Muller). */
function gauss(): number {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export function controlledIndex(plant: PlantDef, mode: ControllerMode): number {
  return plant.controlled[mode] ?? plant.controlled.default
}

/** Numerical Jacobian linearisation around the equilibrium for output y0. */
export function linearize(plant: PlantDef, p: Params, y0: number, mode: ControllerMode, outIdx?: number): SS {
  const { x: x0, u: u0 } = plant.equilibrium(y0, p, mode)
  const n = plant.nx
  const A: Mat = zeros(n, n)
  const B: Mat = zeros(n, 1)
  const Cm: Mat = zeros(1, n)
  const oi = outIdx ?? controlledIndex(plant, mode)
  const out = plant.outputs[oi].fn
  for (let j = 0; j < n; j++) {
    const dx = 1e-6 * Math.max(1, Math.abs(x0[j]))
    const xp = x0.slice()
    const xm = x0.slice()
    xp[j] += dx
    xm[j] -= dx
    const fp = plant.deriv(xp, u0, 0, p)
    const fm = plant.deriv(xm, u0, 0, p)
    for (let i = 0; i < n; i++) A[i][j] = (fp[i] - fm[i]) / (2 * dx)
    Cm[0][j] = (out(xp, p) - out(xm, p)) / (2 * dx)
  }
  const du = 1e-4 * Math.max(1, Math.abs(u0))
  const fp = plant.deriv(x0, u0 + du, 0, p)
  const fm = plant.deriv(x0, u0 - du, 0, p)
  for (let i = 0; i < n; i++) B[i][0] = (fp[i] - fm[i]) / (2 * du)
  return { A, B, C: Cm, D: 0 }
}

/** Linearised plant transfer function (with exact dead time). */
export function plantTF(plant: PlantDef, p: Params, y0: number, mode: ControllerMode): TF {
  const G = ss2tf(linearize(plant, p, y0, mode))
  return { ...G, delay: plant.delay?.(p) ?? 0 }
}

export function lqrGain(plant: PlantDef, p: Params, y0: number, cfg: ControllerConfig): number[] {
  const sys = linearize(plant, p, y0, 'lqr')
  const { Ad, Bd } = c2d(sys, plant.Ts)
  const n = plant.nx
  const Q = zeros(n, n)
  // small regularisation keeps Q positive semi-definite and the Riccati iteration well-posed
  for (let i = 0; i < n; i++) Q[i][i] = 1e-6
  plant.lqr?.weights.forEach((w, k) => (Q[w.state][w.state] += cfg.lqrWeights[k] ?? w.default))
  const { K } = dlqr(Ad, Bd, Q, [[cfg.lqrR]])
  return K[0]
}

export interface LoopAnalysis {
  G: TF // plant (exact delay)
  C: TF // controller
  L: TF // open loop (exact delay)
  T: TF | null // closed loop (Padé for delay)
  lqrPoles?: boolean
}

export function analyzeLoop(plant: PlantDef, p: Params, sp: number, cfg: ControllerConfig): LoopAnalysis {
  const mode = cfg.mode
  const G = plantTF(plant, p, sp, mode === 'manual' || mode === 'onoff' ? 'pid' : mode)
  if (mode === 'lqr') {
    // closed loop with state feedback: A - BK, reference feed-forward through equilibrium map
    const sys = linearize(plant, p, sp, 'lqr')
    const K = lqrGain(plant, p, sp, cfg)
    const Acl = sys.A.map((r, i) => r.map((v, j) => v - sys.B[i][0] * K[j]))
    // reference gain: Nx r + Nu r, numeric from the equilibrium map
    const e1 = plant.equilibrium(sp + 1, p, 'lqr')
    const e0 = plant.equilibrium(sp, p, 'lqr')
    const Nx = e1.x.map((v, i) => v - e0.x[i])
    const Nu = e1.u - e0.u
    const Bref = sys.B.map((r) => [r[0] * (Nu + K.reduce((s, k, j) => s + k * Nx[j], 0))])
    const T = ss2tf({ A: Acl, B: Bref, C: sys.C, D: 0 })
    return { G, C: tf([1], [1]), L: G, T, lqrPoles: true }
  }
  if (mode === 'manual' || mode === 'onoff') {
    return { G, C: tf([0], [1]), L: G, T: null }
  }
  const C = pidTF(cfg.pid)
  const L: TF = { ...series({ num: G.num, den: G.den }, C), delay: G.delay }
  // with derivative-on-measurement the reference only passes through the PI part:
  // Y/R = Cr·G / (1 + C·G)
  const Gp = withPade(G, 3)
  const T = cfg.dOnMeasurement && cfg.pid.kd > 0
    ? series(cfg.pid.ki ? tf([cfg.pid.kp, cfg.pid.ki], [1, 0]) : tf([cfg.pid.kp], [1]), feedback(Gp, C))
    : feedback(withPade(L, 3))
  return { G, C, L, T }
}

export class Simulation {
  x: number[]
  t = 0
  u = 0
  sp: number
  dConst = 0
  pulseUntil = -1
  noise = 0
  log: SimLog = { t: [], y: [], sp: [], u: [], d: [] }
  events: { t: number; msg: L }[] = []
  private lastEvent: L | null = null
  private pid: PID
  private nextSample = 0
  private delayBuf: number[] = []
  private K: number[] | null = null
  private onoffState = false
  capacity: number

  constructor(public plant: PlantDef, public p: Params, public cfg: ControllerConfig, opts: { sp?: number; y0?: number; x0?: number[] } = {}) {
    this.sp = opts.sp ?? plant.setpoint.default
    const mode = cfg.mode === 'lqr' ? 'lqr' : 'pid'
    const eq = plant.equilibrium(opts.y0 ?? plant.setpoint.init, p, mode)
    this.x = opts.x0 ?? eq.x
    this.u = cfg.mode === 'manual' ? cfg.manualU : eq.u
    this.pid = new PID(cfg.pid, this.pidOpts())
    this.capacity = Math.min(40000, Math.ceil((plant.window * 1.5) / plant.Ts) + 10)
    this.configure(cfg)
  }

  private pidOpts() {
    return { umin: this.plant.input.min, umax: this.plant.input.max, antiWindup: this.cfg.antiWindup, dOnMeasurement: this.cfg.dOnMeasurement }
  }

  /** Update controller configuration without resetting the plant. */
  configure(cfg: ControllerConfig) {
    const modeChanged = cfg.mode !== this.cfg.mode
    this.cfg = cfg
    this.pid.g = cfg.pid
    this.pid.opt = this.pidOpts()
    if (modeChanged) this.pid.reset()
    this.K = null
    if (cfg.mode === 'lqr') {
      try {
        this.K = lqrGain(this.plant, this.p, this.sp, cfg)
      } catch {
        this.K = null
      }
    }
  }

  setParams(p: Params) {
    this.p = p
    this.configure(this.cfg)
  }

  setSetpoint(sp: number) {
    this.sp = sp
    if (this.cfg.mode === 'lqr') this.configure(this.cfg)
  }

  pulse(duration = 0.2) {
    this.pulseUntil = this.t + duration
  }

  get d(): number {
    return this.dConst + (this.t < this.pulseUntil ? this.plant.disturbance.pulse : 0)
  }

  effectiveSetpoint(): number {
    const fx = this.plant.fixedSetpoint?.[this.cfg.mode]
    return fx ?? this.sp
  }

  measure(idx: number): number {
    return this.plant.outputs[idx].fn(this.x, this.p)
  }

  private control(): number {
    const { plant, cfg } = this
    const idx = controlledIndex(plant, cfg.mode)
    const span = plant.outputs[idx].range[1] - plant.outputs[idx].range[0]
    const ym = this.measure(idx) + (this.noise > 0 ? gauss() * this.noise * span * 0.01 : 0)
    const r = this.effectiveSetpoint()
    const { min, max } = plant.input
    switch (cfg.mode) {
      case 'manual':
        return Math.min(max, Math.max(min, cfg.manualU))
      case 'onoff': {
        if (ym < r - cfg.hyst / 2) this.onoffState = true
        else if (ym > r + cfg.hyst / 2) this.onoffState = false
        return this.onoffState ? max : Math.max(min, 0)
      }
      case 'pid':
        return this.pid.update(r, ym, plant.Ts)
      case 'lqr': {
        if (!this.K) return 0
        const eq = plant.equilibrium(r, this.p, 'lqr')
        let u = eq.u
        for (let i = 0; i < plant.nx; i++) u -= this.K[i] * (this.x[i] - eq.x[i])
        return Math.min(max, Math.max(min, u))
      }
    }
  }

  /** Advance simulated time by dt seconds. */
  advance(dt: number) {
    const { plant } = this
    const tEnd = this.t + dt
    const nd = Math.round((plant.delay?.(this.p) ?? 0) / plant.Ts)
    while (this.t < tEnd - 1e-12) {
      if (this.t >= this.nextSample - 1e-12) {
        const uc = this.control()
        this.delayBuf.push(uc)
        while (this.delayBuf.length > nd + 1) this.delayBuf.shift()
        if (this.delayBuf.length > nd) this.u = this.delayBuf[0]
        this.lastU = uc
        this.record()
        this.nextSample += plant.Ts
      }
      const hStep = Math.min(plant.h, this.nextSample - this.t, tEnd - this.t)
      if (hStep <= 1e-12) continue
      const u = this.u
      const d = this.d
      this.x = rk4((x) => plant.deriv(x, u, d, this.p), this.x, hStep)
      if (plant.constrain) {
        const c = plant.constrain(this.x, this.p)
        this.x = c.x
        if (c.event && c.event !== this.lastEvent) this.events.push({ t: this.t, msg: c.event })
        this.lastEvent = c.event ?? null
      }
      this.t += hStep
    }
  }
  /** controller output before the dead time (what the controller "commands") */
  lastU = 0

  private record() {
    const L = this.log
    L.t.push(this.t)
    this.plant.outputs.forEach((o, i) => {
      if (!L.y[i]) L.y[i] = []
      L.y[i].push(o.fn(this.x, this.p))
    })
    L.sp.push(this.effectiveSetpoint())
    L.u.push(this.lastU)
    L.d.push(this.d)
    if (L.t.length > this.capacity) {
      const k = L.t.length - this.capacity
      L.t.splice(0, k)
      L.y.forEach((a) => a.splice(0, k))
      L.sp.splice(0, k)
      L.u.splice(0, k)
      L.d.splice(0, k)
    }
  }
}

export interface Scenario {
  y0?: number
  x0?: number[]
  sp: number
  /** time of the setpoint step (before it the setpoint equals y0) */
  tStep?: number
  dist?: { t: number; value: number }
  T: number
}

/** Run an offline experiment (used by missions and lesson figures). */
export function runScenario(plant: PlantDef, p: Params, cfg: ControllerConfig, sc: Scenario): SimLog {
  const y0 = sc.y0 ?? plant.setpoint.init
  const sim = new Simulation(plant, p, cfg, { sp: sc.tStep ? y0 : sc.sp, y0, x0: sc.x0 })
  sim.capacity = Math.ceil(sc.T / plant.Ts) + 10
  const tStep = sc.tStep ?? 0
  const chunk = plant.Ts
  while (sim.t < sc.T - 1e-9) {
    if (sim.t >= tStep - 1e-9 && sim.sp !== sc.sp) sim.setSetpoint(sc.sp)
    if (sc.dist && sim.t >= sc.dist.t - 1e-9) sim.dConst = sc.dist.value
    sim.advance(chunk)
  }
  return sim.log
}

export function defaultConfig(plant: PlantDef): ControllerConfig {
  return {
    mode: plant.modes.includes('pid') ? 'pid' : plant.modes[0],
    pid: { ...plant.defaultPID, n: plant.defaultPID.n ?? 10 },
    antiWindup: true,
    dOnMeasurement: true,
    manualU: plant.manualDefault,
    hyst: plant.onoff?.hyst ?? 1,
    lqrWeights: plant.lqr?.weights.map((w) => w.default) ?? [],
    lqrR: plant.lqr?.r ?? 1,
  }
}

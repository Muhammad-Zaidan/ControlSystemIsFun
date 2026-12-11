import type { L } from '../../i18n'

export interface ParamDef {
  key: string
  label: L
  unit: string
  min: number
  max: number
  step: number
  default: number
}

export interface OutputDef {
  key: string
  label: L
  unit: string
  /** plot range */
  range: [number, number]
  fn: (x: number[], p: Params) => number
}

export type Params = Record<string, number>

export type ControllerMode = 'manual' | 'onoff' | 'pid' | 'lqr'

export interface PlantDef {
  id: string
  name: L
  short: L
  category: 'motion' | 'process' | 'unstable'
  /** one-paragraph story / analogy for the trainer intro */
  story: L
  equation: string // LaTeX of the governing model
  params: ParamDef[]
  input: { label: L; unit: string; min: number; max: number }
  disturbance: { label: L; unit: string; min: number; max: number; step: number; pulse: number }
  outputs: OutputDef[]
  /** which output index each controller mode regulates */
  controlled: Partial<Record<ControllerMode, number>> & { default: number }
  setpoint: { min: number; max: number; step: number; default: number; init: number }
  /** setpoint used when the controlled output is fixed (e.g. pendulum angle = 0) */
  fixedSetpoint?: Partial<Record<ControllerMode, number>>
  nx: number
  stateLabels: string[]
  /** equilibrium state and input that holds the controlled output at y (for linearisation & LQR feed-forward) */
  equilibrium: (y: number, p: Params, mode: ControllerMode) => { x: number[]; u: number }
  deriv: (x: number[], u: number, d: number, p: Params) => number[]
  /** optional hard constraints (walls, empty tank...) applied after each integration step */
  constrain?: (x: number[], p: Params) => { x: number[]; event?: L }
  delay?: (p: Params) => number
  /** integration step (s), controller sample time (s), plot window (s), default time scale */
  h: number
  Ts: number
  window: number
  timeScale: number
  modes: ControllerMode[]
  defaultPID: { kp: number; ki: number; kd: number; n?: number }
  onoff?: { hyst: number }
  lqr?: { weights: { label: L; state: number; default: number; max: number }[]; r: number }
  /** manual (open-loop) default actuator value */
  manualDefault: number
}

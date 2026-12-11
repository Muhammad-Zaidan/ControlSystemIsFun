/**
 * Physical plant models for the e-trainer.
 * Each model is nonlinear where the physics is (Torricelli outflow, pendulum sin/cos, saturations),
 * and is linearised numerically around the operating point for analysis.
 */
import type { PlantDef, Params } from './types'

const G = 9.81
const RPM = 60 / (2 * Math.PI)
const DEG = 180 / Math.PI

// ------------------------------------------------------------------ DC motor
const motorParams = [
  { key: 'R', label: { id: 'Resistansi jangkar R', en: 'Armature resistance R' }, unit: 'Ω', min: 0.5, max: 10, step: 0.1, default: 2 },
  { key: 'L', label: { id: 'Induktansi L', en: 'Inductance L' }, unit: 'H', min: 0.005, max: 0.5, step: 0.005, default: 0.05 },
  { key: 'K', label: { id: 'Konstanta motor K', en: 'Motor constant K' }, unit: 'N·m/A', min: 0.01, max: 0.2, step: 0.005, default: 0.05 },
  { key: 'J', label: { id: 'Inersia rotor J', en: 'Rotor inertia J' }, unit: 'kg·m²', min: 0.0001, max: 0.005, step: 0.0001, default: 0.0005 },
  { key: 'b', label: { id: 'Gesekan viskos b', en: 'Viscous friction b' }, unit: 'N·m·s', min: 0.0001, max: 0.005, step: 0.0001, default: 0.0005 },
]

const motorDeriv = (x: number[], V: number, TL: number, p: Params) => {
  const [i, w] = x
  return [(V - p.R * i - p.K * w) / p.L, (p.K * i - p.b * w - TL) / p.J]
}

export const motorSpeed: PlantDef = {
  id: 'motor-speed',
  name: { id: 'Motor DC — Kecepatan', en: 'DC Motor — Speed' },
  short: { id: 'Kecepatan motor', en: 'Motor speed' },
  category: 'motion',
  story: {
    id: 'Seperti menjaga laju sepeda di jalan menanjak: beban berubah, tetapi putaran harus tetap. Tegangan jangkar (V) adalah "kayuhan", kecepatan (rpm) adalah hasilnya, dan torsi beban adalah tanjakan yang tiba-tiba datang.',
    en: 'Like holding a bicycle at constant speed on a hill: the load changes but the speed must not. Armature voltage (V) is the pedalling, speed (rpm) is the result, and load torque is the sudden hill.',
  },
  equation: 'L\\dot i = V - Ri - K\\omega,\\quad J\\dot\\omega = Ki - b\\omega - T_L',
  params: motorParams,
  input: { label: { id: 'Tegangan V', en: 'Voltage V' }, unit: 'V', min: -12, max: 12 },
  disturbance: { label: { id: 'Torsi beban', en: 'Load torque' }, unit: 'N·m', min: 0, max: 0.1, step: 0.005, pulse: 0.08 },
  outputs: [{ key: 'w', label: { id: 'Kecepatan', en: 'Speed' }, unit: 'rpm', range: [0, 1600], fn: (x) => x[1] * RPM }],
  controlled: { default: 0 },
  setpoint: { min: 0, max: 1500, step: 10, default: 1000, init: 0 },
  nx: 2,
  stateLabels: ['i', 'ω'],
  equilibrium: (y, p) => {
    const w = y / RPM
    const i = (p.b * w) / p.K
    return { x: [i, w], u: p.R * i + p.K * w }
  },
  deriv: motorDeriv,
  h: 0.0005,
  Ts: 0.005,
  window: 4,
  timeScale: 1,
  modes: ['manual', 'onoff', 'pid'],
  defaultPID: { kp: 0.02, ki: 0.1, kd: 0 },
  onoff: { hyst: 40 },
  manualDefault: 6,
}

export const motorPosition: PlantDef = {
  ...motorSpeed,
  id: 'motor-position',
  name: { id: 'Motor DC — Posisi', en: 'DC Motor — Position' },
  short: { id: 'Posisi motor', en: 'Motor position' },
  story: {
    id: 'Seperti lengan robot yang harus berhenti tepat di sudut tertentu. Terlalu agresif, ia melewati target lalu berayun; terlalu lembut, ia lambat dan tidak sampai. Inilah plant klasik untuk memahami peran P, I, dan D.',
    en: 'Like a robot arm that must stop exactly at an angle. Too aggressive and it overshoots and swings; too gentle and it is slow and falls short. The classic plant for understanding P, I and D.',
  },
  equation: 'L\\dot i = V - Ri - K\\omega,\\quad J\\dot\\omega = Ki - b\\omega - T_L,\\quad \\dot\\theta=\\omega',
  disturbance: { label: { id: 'Torsi beban', en: 'Load torque' }, unit: 'N·m', min: -0.1, max: 0.1, step: 0.005, pulse: 0.1 },
  outputs: [{ key: 'th', label: { id: 'Sudut poros', en: 'Shaft angle' }, unit: '°', range: [-30, 120], fn: (x) => x[2] * DEG }],
  setpoint: { min: -180, max: 180, step: 5, default: 90, init: 0 },
  nx: 3,
  stateLabels: ['i', 'ω', 'θ'],
  equilibrium: (y) => ({ x: [0, 0, y / DEG], u: 0 }),
  deriv: (x, V, TL, p) => [...motorDeriv(x, V, TL, p), x[1]],
  window: 4,
  modes: ['manual', 'pid', 'lqr'],
  defaultPID: { kp: 0.08, ki: 0, kd: 0.006 },
  lqr: {
    weights: [
      { label: { id: 'Bobot sudut θ', en: 'Angle weight θ' }, state: 2, default: 100, max: 2000 },
      { label: { id: 'Bobot kecepatan ω', en: 'Speed weight ω' }, state: 1, default: 0.1, max: 10 },
    ],
    r: 1,
  },
  manualDefault: 1,
}

// ------------------------------------------------------------------ mass–spring–damper
export const massSpring: PlantDef = {
  id: 'mass-spring',
  name: { id: 'Massa–Pegas–Peredam', en: 'Mass–Spring–Damper' },
  short: { id: 'Suspensi', en: 'Suspension' },
  category: 'motion',
  story: {
    id: 'Model dasar suspensi mobil, bangunan tahan gempa, hingga jarum timbangan. Pegas ingin mengembalikan posisi, massa ingin terus bergerak, dan peredam membuang energi. Gaya F dari aktuator menggeser posisi keseimbangan.',
    en: 'The basic model of car suspensions, earthquake-resistant buildings and weighing scales. The spring pulls back, the mass wants to keep moving, the damper dissipates energy. The actuator force F shifts the equilibrium.',
  },
  equation: 'm\\ddot x + c\\dot x + kx = F + F_d',
  params: [
    { key: 'm', label: { id: 'Massa m', en: 'Mass m' }, unit: 'kg', min: 0.2, max: 5, step: 0.1, default: 1 },
    { key: 'c', label: { id: 'Redaman c', en: 'Damping c' }, unit: 'N·s/m', min: 0, max: 20, step: 0.1, default: 2 },
    { key: 'k', label: { id: 'Kekakuan pegas k', en: 'Spring stiffness k' }, unit: 'N/m', min: 1, max: 100, step: 1, default: 20 },
  ],
  input: { label: { id: 'Gaya aktuator F', en: 'Actuator force F' }, unit: 'N', min: -50, max: 50 },
  disturbance: { label: { id: 'Gaya luar', en: 'External force' }, unit: 'N', min: -20, max: 20, step: 0.5, pulse: 20 },
  outputs: [{ key: 'x', label: { id: 'Posisi', en: 'Position' }, unit: 'cm', range: [-5, 15], fn: (x) => x[0] * 100 }],
  controlled: { default: 0 },
  setpoint: { min: -20, max: 20, step: 0.5, default: 10, init: 0 },
  nx: 2,
  stateLabels: ['x', 'v'],
  equilibrium: (y, p) => ({ x: [y / 100, 0], u: (p.k * y) / 100 }),
  deriv: (x, F, d, p) => [x[1], (F + d - p.c * x[1] - p.k * x[0]) / p.m],
  h: 0.001,
  Ts: 0.01,
  window: 6,
  timeScale: 1,
  modes: ['manual', 'pid', 'lqr'],
  defaultPID: { kp: 1, ki: 2, kd: 0.1 },
  lqr: {
    weights: [
      { label: { id: 'Bobot posisi x', en: 'Position weight x' }, state: 0, default: 2000, max: 20000 },
      { label: { id: 'Bobot kecepatan v', en: 'Velocity weight v' }, state: 1, default: 10, max: 500 },
    ],
    r: 0.01,
  },
  manualDefault: 2,
}

// ------------------------------------------------------------------ tank level
export const tankLevel: PlantDef = {
  id: 'tank-level',
  name: { id: 'Tangki — Level Air', en: 'Tank — Water Level' },
  short: { id: 'Level tangki', en: 'Tank level' },
  category: 'process',
  story: {
    id: 'Seperti mengisi bak mandi yang bocor di bawah: makin tinggi air, makin deras air keluar (hukum Torricelli). Pompa (0–100%) mengisi, dan katup bocor tambahan adalah gangguan. Ini sistem nonlinear — perilakunya berbeda di level rendah dan tinggi.',
    en: 'Like filling a bathtub with a hole at the bottom: the higher the water, the faster it drains (Torricelli’s law). The pump (0–100%) fills, an extra leak valve is the disturbance. The system is nonlinear — it behaves differently at low and high levels.',
  },
  equation: 'A\\dot h = q_{\\max}\\tfrac{u}{100} - a\\sqrt{2gh} - q_d',
  params: [
    { key: 'A', label: { id: 'Luas penampang A', en: 'Cross-section A' }, unit: 'm²', min: 0.001, max: 0.02, step: 0.0005, default: 0.005 },
    { key: 'a', label: { id: 'Luas lubang keluar a', en: 'Outlet area a' }, unit: 'cm²', min: 0.3, max: 2, step: 0.05, default: 0.9 },
    { key: 'qmax', label: { id: 'Debit pompa maks', en: 'Max pump flow' }, unit: 'L/s', min: 0.1, max: 1, step: 0.05, default: 0.4 },
  ],
  input: { label: { id: 'Bukaan pompa', en: 'Pump command' }, unit: '%', min: 0, max: 100 },
  disturbance: { label: { id: 'Kebocoran', en: 'Leak' }, unit: '%', min: 0, max: 40, step: 1, pulse: 30 },
  outputs: [{ key: 'h', label: { id: 'Level', en: 'Level' }, unit: 'cm', range: [0, 100], fn: (x) => x[0] * 100 }],
  controlled: { default: 0 },
  setpoint: { min: 5, max: 100, step: 1, default: 50, init: 20 },
  nx: 1,
  stateLabels: ['h'],
  equilibrium: (y, p) => {
    const h = Math.max(y / 100, 1e-4)
    const qout = p.a * 1e-4 * Math.sqrt(2 * G * h)
    return { x: [h], u: (qout / (p.qmax * 1e-3)) * 100 }
  },
  deriv: (x, u, d, p) => {
    const h = Math.max(x[0], 0)
    const qmax = p.qmax * 1e-3
    const qin = (qmax * Math.min(100, Math.max(0, u))) / 100
    const qout = p.a * 1e-4 * Math.sqrt(2 * G * h) + (h > 0 ? (qmax * d) / 100 : 0)
    return [(qin - qout) / p.A]
  },
  constrain: (x) => {
    if (x[0] < 0) return { x: [0], event: { id: 'Tangki kosong', en: 'Tank empty' } }
    if (x[0] > 1.2) return { x: [1.2], event: { id: 'Tangki meluap!', en: 'Tank overflowing!' } }
    return { x }
  },
  h: 0.01,
  Ts: 0.1,
  window: 120,
  timeScale: 5,
  modes: ['manual', 'onoff', 'pid'],
  defaultPID: { kp: 5, ki: 0.3, kd: 0 },
  onoff: { hyst: 4 },
  manualDefault: 60,
}

// ------------------------------------------------------------------ oven temperature
export const oven: PlantDef = {
  id: 'oven',
  name: { id: 'Oven — Suhu', en: 'Oven — Temperature' },
  short: { id: 'Suhu oven', en: 'Oven temperature' },
  category: 'process',
  story: {
    id: 'Seperti memanaskan oven kue: elemen pemanas panas dulu, baru udara di ruang oven, dan sensor baru "merasakannya" beberapa detik kemudian (waktu tunda). Pemanas hanya bisa memanaskan, tidak bisa mendinginkan — itulah tantangannya.',
    en: 'Like preheating a baking oven: the heating element warms first, then the chamber air, and the sensor only "feels" it seconds later (dead time). The heater can only heat, never cool — that is the challenge.',
  },
  equation: 'C_1\\dot T_h = P - \\tfrac{T_h-T}{R_1},\\quad C_2\\dot T = \\tfrac{T_h-T}{R_1} - \\tfrac{T-T_a}{R_2} - P_d',
  params: [
    { key: 'C1', label: { id: 'Kapasitas panas elemen C₁', en: 'Element heat capacity C₁' }, unit: 'J/K', min: 10, max: 200, step: 5, default: 40 },
    { key: 'R1', label: { id: 'Hambatan termal elemen R₁', en: 'Element thermal resistance R₁' }, unit: 'K/W', min: 0.02, max: 0.5, step: 0.01, default: 0.1 },
    { key: 'C2', label: { id: 'Kapasitas panas ruang C₂', en: 'Chamber heat capacity C₂' }, unit: 'J/K', min: 100, max: 2000, step: 50, default: 600 },
    { key: 'R2', label: { id: 'Isolasi R₂', en: 'Insulation R₂' }, unit: 'K/W', min: 0.1, max: 0.6, step: 0.01, default: 0.25 },
    { key: 'theta', label: { id: 'Waktu tunda sensor', en: 'Sensor dead time' }, unit: 's', min: 0, max: 20, step: 0.5, default: 3 },
  ],
  input: { label: { id: 'Daya pemanas', en: 'Heater power' }, unit: '%', min: 0, max: 100 },
  disturbance: { label: { id: 'Pintu terbuka (rugi panas)', en: 'Door open (heat loss)' }, unit: 'W', min: 0, max: 400, step: 10, pulse: 300 },
  outputs: [{ key: 'T', label: { id: 'Suhu', en: 'Temperature' }, unit: '°C', range: [20, 200], fn: (x) => x[1] }],
  controlled: { default: 0 },
  setpoint: { min: 30, max: 250, step: 1, default: 150, init: 25 },
  nx: 2,
  stateLabels: ['T_h', 'T'],
  equilibrium: (y, p) => {
    const P = (y - 25) / p.R2
    return { x: [y + P * p.R1, y], u: (P / 1000) * 100 }
  },
  deriv: (x, u, d, p) => {
    const [Th, T] = x
    const P = (1000 * Math.min(100, Math.max(0, u))) / 100
    return [(P - (Th - T) / p.R1) / p.C1, ((Th - T) / p.R1 - (T - 25) / p.R2 - d) / p.C2]
  },
  delay: (p) => p.theta,
  h: 0.05,
  Ts: 0.5,
  window: 600,
  timeScale: 20,
  modes: ['manual', 'onoff', 'pid'],
  defaultPID: { kp: 3, ki: 0.04, kd: 10 },
  onoff: { hyst: 4 },
  manualDefault: 50,
}

// ------------------------------------------------------------------ ball & beam
export const ballBeam: PlantDef = {
  id: 'ball-beam',
  name: { id: 'Bola dan Balok', en: 'Ball and Beam' },
  short: { id: 'Bola–balok', en: 'Ball–beam' },
  category: 'unstable',
  story: {
    id: 'Seperti menyeimbangkan kelereng di atas penggaris dengan memiringkannya. Kemiringan sedikit saja membuat bola terus mengelinding makin cepat — sistem ini tidak stabil secara alami (integrator ganda). Kendali P saja akan membuat bola berayun tanpa henti.',
    en: 'Like balancing a marble on a ruler by tilting it. The slightest tilt makes the ball roll ever faster — the system is naturally unstable (a double integrator). P control alone makes the ball swing forever.',
  },
  equation: '\\ddot r = \\tfrac{5}{7}\\left(g\\sin\\alpha - r\\dot\\alpha^2\\right),\\quad \\tau\\dot\\alpha = \\alpha_{cmd}-\\alpha',
  params: [
    { key: 'tau', label: { id: 'Konstanta waktu servo τ', en: 'Servo time constant τ' }, unit: 's', min: 0.01, max: 0.3, step: 0.01, default: 0.05 },
  ],
  input: { label: { id: 'Sudut balok', en: 'Beam angle' }, unit: '°', min: -15, max: 15 },
  disturbance: { label: { id: 'Dorongan pada bola', en: 'Push on the ball' }, unit: 'm/s²', min: -1, max: 1, step: 0.05, pulse: 1.5 },
  outputs: [{ key: 'r', label: { id: 'Posisi bola', en: 'Ball position' }, unit: 'cm', range: [-40, 40], fn: (x) => x[0] * 100 }],
  controlled: { default: 0 },
  setpoint: { min: -30, max: 30, step: 1, default: 15, init: 0 },
  nx: 3,
  stateLabels: ['r', 'ṙ', 'α'],
  equilibrium: (y) => ({ x: [y / 100, 0, 0], u: 0 }),
  deriv: (x, u, d, p) => {
    const [r, v, a] = x
    const ad = (u / DEG - a) / p.tau
    return [v, (5 / 7) * (G * Math.sin(a) - r * ad * ad) + d, ad]
  },
  constrain: (x) => {
    if (Math.abs(x[0]) > 0.4) {
      return { x: [Math.sign(x[0]) * 0.4, 0, x[2]], event: { id: 'Bola mentok di ujung balok', en: 'Ball hit the end of the beam' } }
    }
    return { x }
  },
  h: 0.001,
  Ts: 0.01,
  window: 10,
  timeScale: 1,
  modes: ['manual', 'pid', 'lqr'],
  defaultPID: { kp: 0.3, ki: 0, kd: 0.25 },
  lqr: {
    weights: [
      { label: { id: 'Bobot posisi r', en: 'Position weight r' }, state: 0, default: 100, max: 2000 },
      { label: { id: 'Bobot kecepatan ṙ', en: 'Velocity weight ṙ' }, state: 1, default: 1, max: 100 },
    ],
    r: 1,
  },
  manualDefault: 0,
}

// ------------------------------------------------------------------ inverted pendulum on a cart
const pend = (x: number[], F: number, d: number, p: Params) => {
  const [, xd, th, thd] = x
  // th: counter-clockwise angle from upright (positive = leaning left)
  const phi = -th
  const phid = -thd
  const ml = p.m * p.l
  const Mt = p.M + p.m
  const J = p.I + p.m * p.l * p.l
  const cp = Math.cos(phi)
  const sp = Math.sin(phi)
  // generalised forces of a horizontal push d applied at the pendulum's centre of mass
  const r1 = F + d - p.b * xd + ml * sp * phid * phid
  const r2 = ml * G * sp + d * p.l * cp - 0.002 * phid
  const det = Mt * J - ml * ml * cp * cp
  const xdd = (J * r1 - ml * cp * r2) / det
  const phidd = (Mt * r2 - ml * cp * r1) / det
  return [xd, xdd, thd, -phidd]
}

export const pendulum: PlantDef = {
  id: 'pendulum',
  name: { id: 'Pendulum Terbalik', en: 'Inverted Pendulum' },
  short: { id: 'Pendulum', en: 'Pendulum' },
  category: 'unstable',
  story: {
    id: 'Seperti menyeimbangkan sapu tegak di telapak tangan: Anda harus terus menggeser tangan ke arah sapu condong. Inilah plant favorit riset kendali — tidak stabil, nonlinear, dan punya 4 state. PID bisa menegakkan batang, tetapi kereta akan "kabur"; kendali state-feedback (LQR) menjaga keduanya.',
    en: 'Like balancing a broom upright on your palm: you must keep moving your hand toward where it leans. The favourite plant of control research — unstable, nonlinear, with 4 states. PID can keep the rod upright, but the cart drifts away; state feedback (LQR) holds both.',
  },
  equation: '\\begin{bmatrix}M+m & ml\\cos\\phi\\\\ ml\\cos\\phi & I+ml^2\\end{bmatrix}\\begin{bmatrix}\\ddot x\\\\ \\ddot\\phi\\end{bmatrix}=\\begin{bmatrix}F-b\\dot x+ml\\dot\\phi^2\\sin\\phi\\\\ mgl\\sin\\phi\\end{bmatrix}',
  params: [
    { key: 'M', label: { id: 'Massa kereta M', en: 'Cart mass M' }, unit: 'kg', min: 0.2, max: 3, step: 0.1, default: 0.5 },
    { key: 'm', label: { id: 'Massa batang m', en: 'Rod mass m' }, unit: 'kg', min: 0.05, max: 1, step: 0.05, default: 0.2 },
    { key: 'l', label: { id: 'Jarak poros–pusat massa l', en: 'Pivot–COM distance l' }, unit: 'm', min: 0.1, max: 0.8, step: 0.05, default: 0.3 },
    { key: 'I', label: { id: 'Inersia batang I', en: 'Rod inertia I' }, unit: 'kg·m²', min: 0.001, max: 0.05, step: 0.001, default: 0.006 },
    { key: 'b', label: { id: 'Gesekan kereta b', en: 'Cart friction b' }, unit: 'N·s/m', min: 0, max: 1, step: 0.05, default: 0.1 },
  ],
  input: { label: { id: 'Gaya dorong F', en: 'Push force F' }, unit: 'N', min: -15, max: 15 },
  disturbance: { label: { id: 'Tiupan pada batang', en: 'Push on the rod' }, unit: 'N', min: -1, max: 1, step: 0.05, pulse: 2 },
  outputs: [
    { key: 'x', label: { id: 'Posisi kereta', en: 'Cart position' }, unit: 'cm', range: [-60, 60], fn: (x) => x[0] * 100 },
    { key: 'th', label: { id: 'Sudut batang θ', en: 'Rod angle θ' }, unit: '°', range: [-10, 10], fn: (x) => x[2] * DEG },
  ],
  controlled: { default: 1, pid: 1, manual: 1, lqr: 0 },
  fixedSetpoint: { pid: 0, manual: 0 },
  setpoint: { min: -50, max: 50, step: 1, default: 0, init: 0 },
  nx: 4,
  stateLabels: ['x', 'ẋ', 'θ', 'θ̇'],
  equilibrium: (y, _p, mode) => ({ x: mode === 'lqr' ? [y / 100, 0, 0, 0] : [0, 0, y / DEG, 0], u: 0 }),
  deriv: pend,
  constrain: (x) => {
    if (Math.abs(x[0]) > 1) return { x: [Math.sign(x[0]), 0, x[2], x[3]], event: { id: 'Kereta menabrak ujung rel', en: 'Cart hit the end of the rail' } }
    if (Math.abs(x[2]) > Math.PI / 2) return { x, event: { id: 'Batang jatuh', en: 'The rod fell' } }
    return { x }
  },
  h: 0.001,
  Ts: 0.01,
  window: 10,
  timeScale: 1,
  modes: ['manual', 'pid', 'lqr'],
  defaultPID: { kp: 0.7, ki: 0.3, kd: 0.05 },
  lqr: {
    weights: [
      { label: { id: 'Bobot posisi kereta x', en: 'Cart position weight x' }, state: 0, default: 50, max: 1000 },
      { label: { id: 'Bobot sudut θ', en: 'Angle weight θ' }, state: 2, default: 200, max: 5000 },
    ],
    r: 0.1,
  },
  manualDefault: 0,
}

export const plants: PlantDef[] = [motorSpeed, motorPosition, massSpring, tankLevel, oven, ballBeam, pendulum]
export const plantById = (id: string) => plants.find((p) => p.id === id) ?? plants[0]
export const defaultParams = (pl: PlantDef): Params => Object.fromEntries(pl.params.map((d) => [d.key, d.default]))

import type { L } from '../i18n'
import type { ControllerMode } from '../lib/sim/types'
import type { Scenario, SimLog } from '../lib/sim/engine'
import { stepInfo } from '../lib/control/analysis'

export type CriterionKind = 'overshoot' | 'settling' | 'rise' | 'ess' | 'umax' | 'distDev' | 'maxAbsOut' | 'finalAbsOut'

export interface Criterion {
  kind: CriterionKind
  max: number
  /** for maxAbsOut / finalAbsOut */
  output?: number
  bonus?: boolean
}

export interface Mission {
  id: string
  plant: string
  level: 1 | 2 | 3
  title: L
  brief: L
  mode: ControllerMode
  knobs?: ('kp' | 'ki' | 'kd')[]
  scenario: Scenario
  criteria: Criterion[]
  hint: L
}

export const missions: Mission[] = [
  {
    id: 'm-speed-p',
    plant: 'motor-speed',
    level: 1,
    title: { id: 'Kendali P: cepat tapi meleset', en: 'P control: fast but off-target' },
    brief: {
      id: 'Gunakan hanya Kp. Bawa motor dari diam ke 1000 rpm dengan galat akhir di bawah 10%. Perhatikan: makin besar Kp, galat mengecil — tetapi tidak pernah nol.',
      en: 'Use Kp only. Bring the motor from rest to 1000 rpm with a final error below 10%. Notice: a larger Kp shrinks the error — but never to zero.',
    },
    mode: 'pid',
    knobs: ['kp'],
    scenario: { sp: 1000, y0: 0, T: 3 },
    criteria: [
      { kind: 'ess', max: 100 },
      { kind: 'overshoot', max: 5, bonus: true },
      { kind: 'rise', max: 0.25, bonus: true },
    ],
    hint: {
      id: 'Galat tunak kendali P pada plant tipe-0 adalah 1/(1+K·Kp). Plant ini punya penguatan DC ≈ 136 rpm/V, jadi Kp ≈ 0.07 sudah memberi galat < 10%.',
      en: 'The steady-state error of P control on a type-0 plant is 1/(1+K·Kp). This plant has a DC gain ≈ 136 rpm/V, so Kp ≈ 0.07 already gives < 10% error.',
    },
  },
  {
    id: 'm-speed-pi',
    plant: 'motor-speed',
    level: 1,
    title: { id: 'Hapus galat dengan aksi Integral', en: 'Kill the error with Integral action' },
    brief: {
      id: 'Sekarang Kp dan Ki boleh dipakai. Capai 1000 rpm dengan galat ≤ 5 rpm dan overshoot ≤ 10%. Bonus: tahan torsi beban 0,05 N·m yang datang di t = 2 s.',
      en: 'Now Kp and Ki are allowed. Reach 1000 rpm with error ≤ 5 rpm and overshoot ≤ 10%. Bonus: withstand a 0.05 N·m load torque arriving at t = 2 s.',
    },
    mode: 'pid',
    knobs: ['kp', 'ki'],
    scenario: { sp: 1000, y0: 0, T: 4, dist: { t: 2, value: 0.05 } },
    criteria: [
      { kind: 'ess', max: 5 },
      { kind: 'overshoot', max: 10 },
      { kind: 'distDev', max: 120, bonus: true },
      { kind: 'settling', max: 0.6, bonus: true },
    ],
    hint: {
      id: 'Coba Ki/Kp ≈ 4 (sama dengan kutub mekanik plant ≈ 3,8 rad/s) — zero PI akan "menghapus" kutub lambat itu.',
      en: 'Try Ki/Kp ≈ 4 (equal to the plant’s mechanical pole ≈ 3.8 rad/s) — the PI zero then "cancels" that slow pole.',
    },
  },
  {
    id: 'm-pos-pd',
    plant: 'motor-position',
    level: 2,
    title: { id: 'Berhenti tepat tanpa berayun', en: 'Stop exactly, no swinging' },
    brief: {
      id: 'Putar poros ke 90° dengan overshoot ≤ 5% dan waktu tunak ≤ 0,6 s (bonus ≤ 0,5 s). Kp sendirian membuatnya berayun — gunakan Kd sebagai "rem".',
      en: 'Turn the shaft to 90° with overshoot ≤ 5% and settling ≤ 0.6 s (bonus ≤ 0.5 s). Kp alone makes it swing — use Kd as a "brake".',
    },
    mode: 'pid',
    knobs: ['kp', 'kd'],
    scenario: { sp: 90, y0: 0, T: 2 },
    criteria: [
      { kind: 'overshoot', max: 5 },
      { kind: 'settling', max: 0.6 },
      { kind: 'ess', max: 0.5 },
      { kind: 'settling', max: 0.5, bonus: true },
    ],
    hint: {
      id: 'Naikkan Kd sampai overshoot hilang, lalu naikkan Kp untuk mempercepat. Ulangi. Awas saturasi tegangan ±12 V.',
      en: 'Raise Kd until the overshoot disappears, then raise Kp to speed up. Repeat. Watch out for ±12 V saturation.',
    },
  },
  {
    id: 'm-msd',
    plant: 'mass-spring',
    level: 2,
    title: { id: 'Redam suspensi', en: 'Damp the suspension' },
    brief: {
      id: 'Pindahkan massa ke 10 cm dengan overshoot ≤ 2% dan tunak dalam 1 s. Bonus: gaya aktuator tidak melebihi 30 N.',
      en: 'Move the mass to 10 cm with overshoot ≤ 2% and settle within 1 s. Bonus: actuator force never exceeds 30 N.',
    },
    mode: 'pid',
    scenario: { sp: 10, y0: 0, T: 4 },
    criteria: [
      { kind: 'overshoot', max: 2 },
      { kind: 'settling', max: 1 },
      { kind: 'ess', max: 0.2 },
      { kind: 'umax', max: 30, bonus: true },
    ],
    hint: {
      id: 'Kd menambah redaman efektif (c + 100·Kd), Kp menambah kekakuan (k + 100·Kp). Ki menghapus galat tapi menambah overshoot.',
      en: 'Kd adds effective damping (c + 100·Kd), Kp adds stiffness (k + 100·Kp). Ki removes the error but adds overshoot.',
    },
  },
  {
    id: 'm-tank',
    plant: 'tank-level',
    level: 1,
    title: { id: 'Isi tangki tanpa meluap', en: 'Fill the tank without overflowing' },
    brief: {
      id: 'Naikkan level dari 20 cm ke 70 cm, overshoot ≤ 5%, tunak ≤ 60 s. Bonus: saat kebocoran 20% muncul (t = 100 s), penyimpangan ≤ 6 cm.',
      en: 'Raise the level from 20 cm to 70 cm, overshoot ≤ 5%, settle ≤ 60 s. Bonus: when a 20% leak appears (t = 100 s), deviation ≤ 6 cm.',
    },
    mode: 'pid',
    scenario: { sp: 70, y0: 20, T: 200, dist: { t: 100, value: 20 } },
    criteria: [
      { kind: 'overshoot', max: 5 },
      { kind: 'settling', max: 60 },
      { kind: 'ess', max: 0.5 },
      { kind: 'distDev', max: 6, bonus: true },
    ],
    hint: {
      id: 'Pompa jenuh di 100% — Kp besar hanya membuat pompa lebih lama di 100%. Aktifkan anti-windup agar integral tidak "menumpuk" saat jenuh.',
      en: 'The pump saturates at 100% — a large Kp only keeps it there longer. Enable anti-windup so the integral does not "pile up" while saturated.',
    },
  },
  {
    id: 'm-oven',
    plant: 'oven',
    level: 2,
    title: { id: 'Panggang tanpa gosong', en: 'Bake without burning' },
    brief: {
      id: 'Panaskan oven dari 25 °C ke 180 °C. Overshoot ≤ 2% (oven tidak bisa didinginkan aktif!) dan tunak ≤ 250 s. Bonus: pintu dibuka (300 W) di t = 400 s, penyimpangan ≤ 6 °C.',
      en: 'Heat the oven from 25 °C to 180 °C. Overshoot ≤ 2% (it cannot be actively cooled!) and settle ≤ 250 s. Bonus: the door opens (300 W) at t = 400 s, deviation ≤ 6 °C.',
    },
    mode: 'pid',
    scenario: { sp: 180, y0: 25, T: 700, dist: { t: 400, value: 300 } },
    criteria: [
      { kind: 'overshoot', max: 2 },
      { kind: 'settling', max: 250 },
      { kind: 'ess', max: 1 },
      { kind: 'distDev', max: 6, bonus: true },
    ],
    hint: {
      id: 'Waktu tunda 3 s membatasi seberapa agresif Anda bisa. Kd membantu "melihat ke depan" melawan tunda; anti-windup mencegah overshoot besar setelah pemanas jenuh 100%.',
      en: 'The 3 s dead time limits how aggressive you can be. Kd helps "look ahead" against the delay; anti-windup prevents a big overshoot after the heater sat at 100%.',
    },
  },
  {
    id: 'm-ballbeam',
    plant: 'ball-beam',
    level: 2,
    title: { id: 'Bola di titik target', en: 'Ball on target' },
    brief: {
      id: 'Gulirkan bola ke 15 cm dengan overshoot ≤ 10% dan tunak ≤ 3 s. Coba dulu Kd = 0 — bola akan berayun selamanya. Mengapa?',
      en: 'Roll the ball to 15 cm with overshoot ≤ 10% and settle ≤ 3 s. Try Kd = 0 first — the ball swings forever. Why?',
    },
    mode: 'pid',
    knobs: ['kp', 'ki', 'kd'],
    scenario: { sp: 15, y0: 0, T: 8 },
    criteria: [
      { kind: 'overshoot', max: 10 },
      { kind: 'settling', max: 3 },
      { kind: 'settling', max: 2, bonus: true },
      { kind: 'umax', max: 8, bonus: true },
    ],
    hint: {
      id: 'Plant ini integrator ganda (1/s²): fasa sudah −180°. Hanya aksi D (lead) yang bisa menambah fasa sehingga sistem stabil.',
      en: 'This plant is a double integrator (1/s²): its phase is already −180°. Only D (lead) action adds the phase needed for stability.',
    },
  },
  {
    id: 'm-pend-pid',
    plant: 'pendulum',
    level: 3,
    title: { id: 'Tegakkan batang dengan PID', en: 'Keep the rod upright with PID' },
    brief: {
      id: 'Batang dimulai miring 5°. Jaga |θ| ≤ 8° dan kembalikan ke tegak (|θ| ≤ 0,5° di akhir). Bonus: kereta tidak bergeser lebih dari 50 cm — sulit dengan PID! Di sinilah state-feedback dibutuhkan.',
      en: 'The rod starts 5° off vertical. Keep |θ| ≤ 8° and bring it upright (|θ| ≤ 0.5° at the end). Bonus: the cart stays within 50 cm — hard with PID! This is where state feedback is needed.',
    },
    mode: 'pid',
    scenario: { sp: 0, x0: [0, 0, 5 / 57.2958, 0], T: 8 },
    criteria: [
      { kind: 'maxAbsOut', output: 1, max: 8 },
      { kind: 'finalAbsOut', output: 1, max: 0.5 },
      { kind: 'maxAbsOut', output: 0, max: 50, bonus: true },
    ],
    hint: {
      id: 'Kp harus cukup besar untuk mengalahkan gravitasi (≈ 0,12 N/° minimum). Kd meredam ayunan. PID hanya melihat sudut, jadi kereta bebas melaju.',
      en: 'Kp must be large enough to beat gravity (≈ 0.12 N/° minimum). Kd damps the swing. PID only sees the angle, so the cart is free to wander.',
    },
  },
  {
    id: 'm-pend-lqr',
    plant: 'pendulum',
    level: 3,
    title: { id: 'Pindahkan kereta, batang tetap tegak (LQR)', en: 'Move the cart, keep the rod up (LQR)' },
    brief: {
      id: 'Dengan regulator kuadratik linear (LQR), pindahkan kereta ke 30 cm dalam ≤ 4 s tanpa batang miring lebih dari 10°. Atur bobot Q dan R — bukan gain langsung.',
      en: 'With the linear-quadratic regulator (LQR), move the cart to 30 cm within ≤ 4 s without the rod tilting more than 10°. Tune the Q and R weights — not the gains directly.',
    },
    mode: 'lqr',
    scenario: { sp: 30, y0: 0, T: 8 },
    criteria: [
      { kind: 'settling', max: 4 },
      { kind: 'maxAbsOut', output: 1, max: 10 },
      { kind: 'ess', max: 0.5 },
      { kind: 'umax', max: 8, bonus: true },
    ],
    hint: {
      id: 'Bobot posisi besar → kereta cepat (tapi batang lebih miring). R besar → gaya lebih hemat, respons lebih lambat. Cari keseimbangannya.',
      en: 'A large position weight → a fast cart (but more rod tilt). A large R → gentler force, slower response. Find the balance.',
    },
  },
]

export interface CriterionResult {
  c: Criterion
  value: number | null
  pass: boolean
}

export function evaluate(m: Mission, log: SimLog, controlled: number): { results: CriterionResult[]; stars: number; complete: boolean } {
  const y = log.y[controlled]
  const sp = m.scenario.sp
  const y0 = y[0]
  const tStepIdx = 0
  const info = stepInfo(log.t.slice(tStepIdx), y.slice(tStepIdx), { ref: sp, y0 })
  const distT = m.scenario.dist?.t
  const results = m.criteria.map((c): CriterionResult => {
    let value: number | null = null
    switch (c.kind) {
      case 'overshoot':
        value = info.overshoot
        break
      case 'settling': {
        // settle before the disturbance arrives
        const end = distT ? log.t.findIndex((t) => t >= distT) : -1
        const ii = end > 0 ? stepInfo(log.t.slice(0, end), y.slice(0, end), { ref: sp, y0 }) : info
        value = ii.settlingTime
        break
      }
      case 'rise':
        value = info.riseTime
        break
      case 'ess': {
        const end = distT ? log.t.findIndex((t) => t >= distT) - 1 : y.length - 1
        value = Math.abs(y[Math.max(0, end)] - sp)
        break
      }
      case 'umax':
        value = Math.max(...log.u.map(Math.abs))
        break
      case 'distDev': {
        if (distT === undefined) break
        let dev = 0
        log.t.forEach((t, i) => {
          if (t >= distT) dev = Math.max(dev, Math.abs(y[i] - sp))
        })
        value = dev
        break
      }
      case 'maxAbsOut':
        value = Math.max(...log.y[c.output ?? 0].map(Math.abs))
        break
      case 'finalAbsOut': {
        const arr = log.y[c.output ?? 0]
        value = Math.abs(arr[arr.length - 1])
        break
      }
    }
    return { c, value, pass: value !== null && isFinite(value) && value <= c.max }
  })
  const core = results.filter((r) => !r.c.bonus)
  const bonus = results.filter((r) => r.c.bonus)
  const complete = core.every((r) => r.pass)
  let stars = 0
  if (complete) {
    stars = 1
    const passedBonus = bonus.filter((r) => r.pass).length
    if (bonus.length === 1) stars += passedBonus * 2
    else stars += Math.min(2, passedBonus)
  }
  return { results, stars, complete }
}

export const criterionLabel: Record<CriterionKind, L> = {
  overshoot: { id: 'Overshoot', en: 'Overshoot' },
  settling: { id: 'Waktu tunak (2%)', en: 'Settling time (2%)' },
  rise: { id: 'Waktu naik', en: 'Rise time' },
  ess: { id: 'Galat keadaan tunak', en: 'Steady-state error' },
  umax: { id: 'Sinyal kendali maks |u|', en: 'Peak control |u|' },
  distDev: { id: 'Penyimpangan akibat gangguan', en: 'Deviation under disturbance' },
  maxAbsOut: { id: 'Nilai mutlak maks', en: 'Max absolute value' },
  finalAbsOut: { id: 'Nilai mutlak akhir', en: 'Final absolute value' },
}

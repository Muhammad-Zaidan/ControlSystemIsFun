import type { L } from '../i18n'
import type { Lesson, Level } from './types'
import { l0 } from './lessons/l0'
import { l1 } from './lessons/l1'
import { l2 } from './lessons/l2'
import { l3 } from './lessons/l3'

const soon = (id: string, t: L) => ({ id, title: t, soon: true as const })

export const levels: Level[] = [
  {
    id: 'l0',
    num: 0,
    title: { id: 'Intuisi Kendali', en: 'Control Intuition' },
    summary: { id: 'Tanpa rumus: apa itu umpan balik, mengapa ia bekerja, dan mengapa bisa gagal.', en: 'No formulas: what feedback is, why it works, and why it can fail.' },
    lessons: l0,
  },
  {
    id: 'l1',
    num: 1,
    title: { id: 'Matematika Sistem Dinamik', en: 'Mathematics of Dynamic Systems' },
    summary: { id: 'Bilangan kompleks, persamaan diferensial, Laplace, fungsi alih.', en: 'Complex numbers, differential equations, Laplace, transfer functions.' },
    lessons: l1,
  },
  {
    id: 'l2',
    num: 2,
    title: { id: 'Pemodelan Sistem Fisik', en: 'Modelling Physical Systems' },
    summary: { id: 'Mekanik, listrik, motor DC, fluida, termal, linearisasi, diagram blok.', en: 'Mechanical, electrical, DC motor, fluid, thermal, linearisation, block diagrams.' },
    lessons: l2,
  },
  {
    id: 'l3',
    num: 3,
    title: { id: 'Respons Waktu', en: 'Time Response' },
    summary: { id: 'Orde satu, orde dua, spesifikasi transien, kutub dominan, galat tunak.', en: 'First order, second order, transient specs, dominant poles, steady-state error.' },
    lessons: l3,
  },
  {
    id: 'l4',
    num: 4,
    title: { id: 'Kestabilan & Root Locus', en: 'Stability & Root Locus' },
    summary: { id: 'Kriteria Routh–Hurwitz, aturan sketsa root locus, desain dengan root locus.', en: 'Routh–Hurwitz criterion, root-locus sketching rules, design by root locus.' },
    lessons: [
      soon('l4-1', { id: 'Kestabilan BIBO dan letak kutub', en: 'BIBO stability and pole locations' }),
      soon('l4-2', { id: 'Kriteria Routh–Hurwitz', en: 'The Routh–Hurwitz criterion' }),
      soon('l4-3', { id: 'Root locus: aturan sketsa', en: 'Root locus: sketching rules' }),
      soon('l4-4', { id: 'Desain penguatan dengan root locus', en: 'Gain design with the root locus' }),
    ],
  },
  {
    id: 'l5',
    num: 5,
    title: { id: 'Respons Frekuensi', en: 'Frequency Response' },
    summary: { id: 'Diagram Bode, Nyquist, margin penguatan & fasa, loop shaping.', en: 'Bode plots, Nyquist, gain & phase margins, loop shaping.' },
    lessons: [
      soon('l5-1', { id: 'Respons sinusoidal & diagram Bode', en: 'Sinusoidal response & Bode plots' }),
      soon('l5-2', { id: 'Kriteria kestabilan Nyquist', en: 'The Nyquist stability criterion' }),
      soon('l5-3', { id: 'Margin penguatan & fasa', en: 'Gain & phase margins' }),
      soon('l5-4', { id: 'Loop shaping & sensitivitas', en: 'Loop shaping & sensitivity' }),
    ],
  },
  {
    id: 'l6',
    num: 6,
    title: { id: 'PID & Kompensator', en: 'PID & Compensators' },
    summary: { id: 'Aksi P, I, D; penalaan Ziegler–Nichols, Cohen–Coon, IMC; lead–lag; anti-windup.', en: 'P, I, D actions; Ziegler–Nichols, Cohen–Coon, IMC tuning; lead–lag; anti-windup.' },
    lessons: [
      soon('l6-1', { id: 'Anatomi PID: masa kini, masa lalu, masa depan', en: 'PID anatomy: present, past, future' }),
      soon('l6-2', { id: 'Penalaan empiris: Ziegler–Nichols & Cohen–Coon', en: 'Empirical tuning: Ziegler–Nichols & Cohen–Coon' }),
      soon('l6-3', { id: 'Penalaan berbasis model: IMC/lambda', en: 'Model-based tuning: IMC/lambda' }),
      soon('l6-4', { id: 'Kompensator lead, lag, lead–lag', en: 'Lead, lag, lead–lag compensators' }),
      soon('l6-5', { id: 'Masalah praktis: windup, derivative kick, derau', en: 'Practical issues: windup, derivative kick, noise' }),
    ],
  },
  {
    id: 'l7',
    num: 7,
    title: { id: 'Kendali Digital & Implementasi Mikrokontroler', en: 'Digital Control & Microcontroller Implementation' },
    summary: { id: 'Sampling, transformasi-Z, diskritisasi, PID di C, PWM/ADC/encoder, timer real-time.', en: 'Sampling, Z-transform, discretisation, PID in C, PWM/ADC/encoders, real-time timers.' },
    lessons: [
      soon('l7-1', { id: 'Sampling, aliasing & ZOH', en: 'Sampling, aliasing & ZOH' }),
      soon('l7-2', { id: 'Transformasi-Z & kestabilan diskrit', en: 'Z-transform & discrete stability' }),
      soon('l7-3', { id: 'Diskritisasi: Euler, Tustin, ZOH', en: 'Discretisation: Euler, Tustin, ZOH' }),
      soon('l7-4', { id: 'Menuangkan PID ke kode C', en: 'Pouring PID into C code' }),
      soon('l7-5', { id: 'Antarmuka: PWM, ADC, encoder, timer interrupt', en: 'Interfaces: PWM, ADC, encoders, timer interrupts' }),
    ],
  },
  {
    id: 'l8',
    num: 8,
    title: { id: 'Ruang Keadaan', en: 'State Space' },
    summary: { id: 'Model state-space, keterkendalian, keteramatan, penempatan kutub, observer.', en: 'State-space models, controllability, observability, pole placement, observers.' },
    lessons: [
      soon('l8-1', { id: 'Dari fungsi alih ke ruang keadaan', en: 'From transfer functions to state space' }),
      soon('l8-2', { id: 'Keterkendalian & keteramatan', en: 'Controllability & observability' }),
      soon('l8-3', { id: 'Penempatan kutub (Ackermann)', en: 'Pole placement (Ackermann)' }),
      soon('l8-4', { id: 'Observer Luenberger', en: 'The Luenberger observer' }),
      soon('l8-5', { id: 'Aksi integral pada state feedback', en: 'Integral action with state feedback' }),
    ],
  },
  {
    id: 'l9',
    num: 9,
    title: { id: 'Kendali Optimal & Estimasi', en: 'Optimal Control & Estimation' },
    summary: { id: 'LQR & persamaan Riccati, filter Kalman, LQG, sistem orde tinggi & MIMO.', en: 'LQR & the Riccati equation, Kalman filter, LQG, high-order & MIMO systems.' },
    lessons: [
      soon('l9-1', { id: 'Regulator kuadratik linear (LQR)', en: 'The linear-quadratic regulator (LQR)' }),
      soon('l9-2', { id: 'Memilih bobot Q dan R', en: 'Choosing the Q and R weights' }),
      soon('l9-3', { id: 'Filter Kalman', en: 'The Kalman filter' }),
      soon('l9-4', { id: 'LQG & prinsip separasi', en: 'LQG & the separation principle' }),
      soon('l9-5', { id: 'LQR untuk sistem orde tinggi & MIMO', en: 'LQR for high-order & MIMO systems' }),
    ],
  },
  {
    id: 'l10',
    num: 10,
    title: { id: 'Kendali Industri', en: 'Industrial Control' },
    summary: { id: 'Instrumentasi & P&ID, PLC & IEC 61131-3, cascade, feedforward, ratio, SCADA/DCS.', en: 'Instrumentation & P&ID, PLC & IEC 61131-3, cascade, feedforward, ratio, SCADA/DCS.' },
    lessons: [
      soon('l10-1', { id: 'Instrumentasi & P&ID (ISA-5.1)', en: 'Instrumentation & P&ID (ISA-5.1)' }),
      soon('l10-2', { id: 'PLC & IEC 61131-3: ladder dan ST', en: 'PLC & IEC 61131-3: ladder and ST' }),
      soon('l10-3', { id: 'Cascade, feedforward, ratio, split-range', en: 'Cascade, feedforward, ratio, split-range' }),
      soon('l10-4', { id: 'SCADA, HMI, DCS & protokol industri', en: 'SCADA, HMI, DCS & industrial protocols' }),
      soon('l10-5', { id: 'Keselamatan proses & SIS', en: 'Process safety & SIS' }),
    ],
  },
  {
    id: 'l11',
    num: 11,
    title: { id: 'Kendali Lanjut', en: 'Advanced Control' },
    summary: { id: 'MPC & pemrograman kuadratik, kendali nonlinear & Lyapunov, adaptif, robust H∞.', en: 'MPC & quadratic programming, nonlinear control & Lyapunov, adaptive, robust H∞.' },
    lessons: [
      soon('l11-1', { id: 'Model Predictive Control (MPC)', en: 'Model Predictive Control (MPC)' }),
      soon('l11-2', { id: 'Pemrograman kuadratik untuk MPC', en: 'Quadratic programming for MPC' }),
      soon('l11-3', { id: 'Kestabilan Lyapunov & kendali nonlinear', en: 'Lyapunov stability & nonlinear control' }),
      soon('l11-4', { id: 'Kendali adaptif (MRAC)', en: 'Adaptive control (MRAC)' }),
      soon('l11-5', { id: 'Kendali robust & H∞', en: 'Robust control & H∞' }),
    ],
  },
]

export const allLessons: Lesson[] = levels.flatMap((lv) => lv.lessons.filter((l): l is Lesson => !('soon' in l)))
export const lessonById = (id: string) => allLessons.find((l) => l.id === id)
export const levelOf = (id: string) => levels.find((lv) => lv.lessons.some((l) => l.id === id))

/** Schematic, physically-driven SVG animations of each plant. */
import { useRef } from 'react'
import type { Params } from '../../lib/sim/types'

export interface AnimProps {
  x: number[]
  u: number
  sp: number
  d: number
  p: Params
  t: number
  mode: string
  umin: number
  umax: number
  lang: 'id' | 'en'
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const DEG = 180 / Math.PI

function Arrow({ x, y, len, color, label, vertical = false }: { x: number; y: number; len: number; color: string; label?: string; vertical?: boolean }) {
  if (Math.abs(len) < 2) return null
  const s = Math.sign(len)
  const L = Math.abs(len)
  const head = Math.min(9, L * 0.6)
  const path = vertical
    ? `M${x},${y} v${-s * (L - head)} M${x - 6},${y - s * (L - head)} L${x},${y - s * L} L${x + 6},${y - s * (L - head)} Z`
    : `M${x},${y} h${s * (L - head)} M${x + s * (L - head)},${y - 6} L${x + s * L},${y} L${x + s * (L - head)},${y + 6} Z`
  return (
    <g>
      <path d={path} stroke={color} strokeWidth={3} fill={color} strokeLinejoin="round" strokeLinecap="round" />
      {label && (
        <text x={vertical ? x + 10 : x + (s * L) / 2} y={vertical ? y - (s * L) / 2 : y - 10} fontSize={11} fill="var(--text-2)" textAnchor={vertical ? 'start' : 'middle'}>
          {label}
        </text>
      )}
    </g>
  )
}

// ---------------------------------------------------------------- motor speed
export function MotorSpeedAnim({ x, u, sp, d, t, umax, lang }: AnimProps) {
  const w = x[1]
  const rpm = (w * 60) / (2 * Math.PI)
  const visAngle = useRef({ a: 0, t })
  const dt = clamp(t - visAngle.current.t, 0, 0.1)
  // visual slow-motion so rotation reads as rotation (avoids stroboscopic aliasing)
  visAngle.current.a = (visAngle.current.a + ((w * dt) / 25) * DEG) % 360
  visAngle.current.t = t
  const gauge = (v: number) => -120 + (clamp(v, 0, 1600) / 1600) * 240
  const needle = gauge(rpm)
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="DC motor">
      {/* motor body */}
      <rect x={30} y={70} width={120} height={90} rx={14} fill="var(--surface-3)" stroke="var(--border-strong)" />
      <rect x={42} y={82} width={96} height={66} rx={8} fill="none" stroke="var(--border-strong)" strokeDasharray="3 5" />
      <text x={90} y={120} textAnchor="middle" fontSize={12} fill="var(--text-2)" fontWeight={600}>
        {u.toFixed(1)} V
      </text>
      <rect x={150} y={108} width={34} height={14} rx={3} fill="var(--axis)" />
      {/* rotating disc */}
      <g transform={`translate(214 115) rotate(${visAngle.current.a})`}>
        <circle r={44} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={2} />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x={-4} y={-40} width={8} height={22} rx={3} fill={a === 0 ? 'var(--s2)' : 'var(--s1)'} opacity={a === 0 ? 1 : 0.55} transform={`rotate(${a})`} />
        ))}
        <circle r={7} fill="var(--axis)" />
      </g>
      {/* load torque */}
      {d > 0.001 && (
        <g>
          <path d="M 262 72 A 50 50 0 0 1 262 158" fill="none" stroke="var(--s8)" strokeWidth={3} markerEnd="" />
          <text x={258} y={66} fontSize={11} fill="var(--s8)" textAnchor="middle">
            T<tspan fontSize={8}>L</tspan>
          </text>
        </g>
      )}
      {/* gauge */}
      <g transform="translate(345 120)">
        <path d={arcPath(52, -120, 120)} stroke="var(--surface-3)" strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d={arcPath(52, -120, needle)} stroke="var(--s1)" strokeWidth={10} fill="none" strokeLinecap="round" />
        <line x1={0} y1={0} x2={0} y2={-58} transform={`rotate(${gauge(sp)})`} stroke="var(--sp)" strokeWidth={2} strokeDasharray="3 3" />
        <line x1={0} y1={6} x2={0} y2={-44} transform={`rotate(${needle})`} stroke="var(--text)" strokeWidth={3} strokeLinecap="round" />
        <circle r={6} fill="var(--text)" />
        <text y={30} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--text)" className="tnum">
          {Math.round(rpm)}
        </text>
        <text y={46} textAnchor="middle" fontSize={11} fill="var(--text-3)">
          rpm
        </text>
      </g>
      <text x={214} y={190} textAnchor="middle" fontSize={10} fill="var(--text-3)">
        {Math.abs(u / umax) > 0.99 ? (lang === 'id' ? '⚠ aktuator jenuh (saturasi)' : '⚠ actuator saturated') : ''}
      </text>
    </svg>
  )
}

function arcPath(r: number, a0: number, a1: number) {
  const p = (a: number) => [r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)]
  const [x0, y0] = p(a0)
  const [x1, y1] = p(Math.max(a1, a0 + 0.01))
  const large = a1 - a0 > 180 ? 1 : 0
  return `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1}`
}

// ---------------------------------------------------------------- motor position
export function MotorPositionAnim({ x, u, sp }: AnimProps) {
  const th = x[2] * DEG
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Servo position">
      <g transform="translate(210 118)">
        <circle r={92} fill="var(--surface-2)" stroke="var(--border)" />
        {Array.from({ length: 24 }, (_, i) => i * 15).map((a) => (
          <line key={a} x1={0} y1={-92} x2={0} y2={a % 90 === 0 ? -80 : -86} transform={`rotate(${a})`} stroke="var(--axis)" strokeWidth={a % 90 === 0 ? 2 : 1} />
        ))}
        {[0, 90, 180, 270].map((a) => (
          <text key={a} x={Math.sin((a * Math.PI) / 180) * 68} y={-Math.cos((a * Math.PI) / 180) * 68 + 4} fontSize={10} textAnchor="middle" fill="var(--text-3)">
            {a === 270 ? '−90°' : a === 180 ? '180°' : `${a}°`}
          </text>
        ))}
        {/* target ghost arm (0° = up, positive = clockwise for readability) */}
        <g transform={`rotate(${sp})`} opacity={0.6}>
          <line x1={0} y1={0} x2={0} y2={-84} stroke="var(--sp)" strokeWidth={3} strokeDasharray="5 5" />
          <circle cy={-84} r={6} fill="none" stroke="var(--sp)" strokeWidth={2} />
        </g>
        <g transform={`rotate(${th})`}>
          <rect x={-8} y={-84} width={16} height={92} rx={8} fill="var(--s1)" />
          <circle cy={-76} r={4} fill="var(--surface)" />
        </g>
        <circle r={12} fill="var(--text)" />
      </g>
      <text x={18} y={30} fontSize={12} fill="var(--text-2)">
        θ = <tspan fontWeight={700} fill="var(--text)" className="tnum">{th.toFixed(1)}°</tspan>
      </text>
      <text x={18} y={48} fontSize={12} fill="var(--text-2)">
        V = <tspan fontWeight={700} fill="var(--text)" className="tnum">{u.toFixed(2)} V</tspan>
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- mass–spring–damper
export function MassSpringAnim({ x, u, sp, d, umax }: AnimProps) {
  const scale = 6 // px per cm
  const x0 = 210
  const pos = x0 + clamp(x[0] * 100, -28, 28) * scale
  const massW = 64
  const wallX = 30
  const springEnd = pos - massW / 2
  const zig = (from: number, to: number, y: number, n = 10, amp = 10) => {
    const L = to - from
    let dpath = `M${from},${y} h${L * 0.08}`
    for (let i = 0; i < n; i++) dpath += ` l${(L * 0.84) / n / 2},${i % 2 ? amp : -amp} l${(L * 0.84) / n / 2},${i % 2 ? -amp : amp}`
    return dpath + ` h${L * 0.08}`
  }
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Mass spring damper">
      <rect x={wallX - 14} y={50} width={14} height={140} fill="var(--surface-3)" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={wallX - 14} y1={60 + i * 15} x2={wallX - 4} y2={50 + i * 15} stroke="var(--axis)" />
      ))}
      <line x1={10} y1={190} x2={410} y2={190} stroke="var(--axis)" strokeWidth={2} />
      <path d={zig(wallX, springEnd, 100)} fill="none" stroke="var(--s1)" strokeWidth={2.5} strokeLinejoin="round" />
      {/* damper */}
      <line x1={wallX} y1={150} x2={wallX + 60} y2={150} stroke="var(--text-2)" strokeWidth={2.5} />
      <path d={`M${wallX + 60},136 h40 M${wallX + 60},164 h40 M${wallX + 60},136 v28`} stroke="var(--text-2)" strokeWidth={2.5} fill="none" />
      <line x1={Math.max(wallX + 72, springEnd - 50)} y1={140} x2={Math.max(wallX + 72, springEnd - 50)} y2={160} stroke="var(--text-2)" strokeWidth={4} />
      <line x1={Math.max(wallX + 72, springEnd - 50)} y1={150} x2={springEnd} y2={150} stroke="var(--text-2)" strokeWidth={2.5} />
      {/* setpoint */}
      <line x1={x0 + sp * scale} y1={40} x2={x0 + sp * scale} y2={196} stroke="var(--sp)" strokeDasharray="4 4" strokeWidth={1.5} />
      <text x={x0 + sp * scale} y={34} fontSize={10} textAnchor="middle" fill="var(--text-3)">
        r
      </text>
      <line x1={x0} y1={192} x2={x0} y2={202} stroke="var(--axis)" />
      <text x={x0} y={214} fontSize={10} textAnchor="middle" fill="var(--text-3)">
        0
      </text>
      <rect x={pos - massW / 2} y={78} width={massW} height={108} rx={10} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
      <text x={pos} y={137} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--text)">
        m
      </text>
      <Arrow x={pos + massW / 2 + 4} y={120} len={(u / umax) * 70} color="var(--s2)" label="F" />
      <Arrow x={pos - massW / 2 - 4} y={70} len={(d / 20) * 60} color="var(--s8)" label="Fd" />
    </svg>
  )
}

// ---------------------------------------------------------------- tank
export function TankAnim({ x, u, sp, d, p }: AnimProps) {
  const h = clamp(x[0], 0, 1.2)
  const top = 34
  const bottom = 200
  const H = bottom - top
  const yOf = (m: number) => bottom - (m / 1.2) * H
  const outFlow = Math.sqrt(2 * 9.81 * h) * (p.a ?? 0.9)
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Tank">
      <defs>
        <linearGradient id="water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--s1)" stopOpacity={0.55} />
          <stop offset="1" stopColor="var(--s1)" stopOpacity={0.85} />
        </linearGradient>
      </defs>
      {/* pump & pipe */}
      <circle cx={60} cy={60} r={22} fill="var(--surface)" stroke="var(--text-2)" strokeWidth={2} />
      <path d="M50 70 L60 48 L70 70 Z" fill="var(--s2)" opacity={0.3 + (u / 100) * 0.7} />
      <text x={60} y={100} fontSize={11} textAnchor="middle" fill="var(--text-2)">
        {u.toFixed(0)}%
      </text>
      <path d="M82 60 H176 V28" stroke="var(--text-2)" strokeWidth={8} fill="none" strokeLinejoin="round" />
      {u > 0.5 && <rect x={176 - Math.max(1, u / 25)} y={28} width={Math.max(2, u / 12.5)} height={Math.max(0, yOf(h) - 28)} fill="var(--s1)" opacity={0.6} rx={1} />}
      {/* tank */}
      <rect x={140} y={yOf(h)} width={140} height={bottom - yOf(h)} fill="url(#water)" />
      <path d={`M140 ${top} V${bottom} H280 V${top}`} stroke="var(--text)" strokeWidth={3} fill="none" />
      {/* scale */}
      {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((m) => (
        <g key={m}>
          <line x1={280} y1={yOf(m)} x2={290} y2={yOf(m)} stroke="var(--axis)" />
          <text x={294} y={yOf(m) + 4} fontSize={10} fill="var(--text-3)">
            {m * 100}
          </text>
        </g>
      ))}
      <line x1={134} y1={yOf(sp / 100)} x2={286} y2={yOf(sp / 100)} stroke="var(--sp)" strokeDasharray="5 4" strokeWidth={1.5} />
      <text x={128} y={yOf(sp / 100) + 4} fontSize={10} textAnchor="end" fill="var(--text-3)">
        r
      </text>
      {/* outlet */}
      <path d={`M280 ${bottom - 8} H330`} stroke="var(--text-2)" strokeWidth={6} />
      {h > 0.001 && <path d={`M330 ${bottom - 8} q ${8 + outFlow * 4} 0 ${10 + outFlow * 6} 26`} stroke="var(--s1)" strokeWidth={Math.max(1.5, outFlow * 1.6)} fill="none" opacity={0.7} />}
      {/* leak */}
      {d > 0.5 && h > 0.001 && (
        <g>
          <circle cx={200} cy={bottom + 4} r={3} fill="var(--s8)" />
          <path d={`M200 ${bottom + 6} v ${8 + d / 4}`} stroke="var(--s1)" strokeWidth={2 + d / 15} strokeDasharray="3 3" />
          <text x={210} y={bottom + 20} fontSize={10} fill="var(--s8)">
            {d.toFixed(0)}%
          </text>
        </g>
      )}
      <text x={350} y={40} fontSize={12} fill="var(--text-2)">
        h =
      </text>
      <text x={350} y={58} fontSize={18} fontWeight={700} fill="var(--text)" className="tnum">
        {(h * 100).toFixed(1)}
      </text>
      <text x={350} y={74} fontSize={11} fill="var(--text-3)">
        cm
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- oven
export function OvenAnim({ x, u, sp, d, lang }: AnimProps) {
  const T = x[1]
  const Th = x[0]
  const f = clamp((T - 25) / 225, 0, 1)
  const glow = clamp((Th - 25) / 300, 0, 1)
  const chamber = `color-mix(in srgb, var(--s2) ${Math.round(f * 85)}%, var(--surface-2))`
  const thermo = (v: number) => 196 - (clamp(v, 0, 275) / 275) * 150
  const doorOpen = d > 5
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Oven">
      <rect x={40} y={30} width={250} height={170} rx={14} fill="var(--surface-3)" stroke="var(--border-strong)" />
      <rect x={58} y={50} width={214} height={120} rx={8} fill={chamber} stroke="var(--border-strong)" />
      {/* heating element */}
      <path
        d="M70 155 h20 q8 0 8 -8 q0 -8 8 -8 h16 q8 0 8 8 q0 8 8 8 h16 q8 0 8 -8 q0 -8 8 -8 h16 q8 0 8 8 q0 8 8 8 h16 q8 0 8 -8 q0 -8 8 -8 h20"
        fill="none"
        stroke={`color-mix(in srgb, #ff4b1f ${Math.round(glow * 100)}%, var(--text-3))`}
        strokeWidth={4}
        strokeLinecap="round"
        style={{ filter: glow > 0.2 ? `drop-shadow(0 0 ${4 + glow * 8}px rgba(255,90,30,${glow}))` : undefined }}
      />
      {/* heat shimmer */}
      {u > 5 &&
        [0, 1, 2].map((i) => (
          <path key={i} d={`M${110 + i * 55} 130 q 6 -10 0 -20 q -6 -10 0 -20`} stroke="var(--s2)" strokeOpacity={0.25 + (u / 100) * 0.5} strokeWidth={2} fill="none" />
        ))}
      {/* door: closed glass pane, or dropped open */}
      {doorOpen ? (
        <g>
          <path d="M58 200 L272 200 L300 222 L30 222 Z" fill="var(--surface-3)" stroke="var(--border-strong)" />
          <text x={165} y={92} textAnchor="middle" fontSize={11} fill="var(--s8)" fontWeight={600}>
            {lang === 'id' ? 'pintu terbuka' : 'door open'} · {d.toFixed(0)} W
          </text>
        </g>
      ) : (
        <rect x={58} y={50} width={214} height={120} rx={8} fill="none" stroke="var(--text-2)" strokeWidth={2} opacity={0.5} />
      )}
      <circle cx={260} cy={186} r={5} fill={u > 1 ? '#ff4b1f' : 'var(--axis)'} />
      <text x={70} y={190} fontSize={11} fill="var(--text-2)">
        P = {u.toFixed(0)}%
      </text>
      {/* thermometer */}
      <rect x={328} y={40} width={16} height={160} rx={8} fill="var(--surface)" stroke="var(--border-strong)" />
      <rect x={332} y={thermo(T)} width={8} height={196 - thermo(T)} rx={4} fill="var(--s8)" />
      <circle cx={336} cy={200} r={11} fill="var(--s8)" />
      <line x1={322} y1={thermo(sp)} x2={352} y2={thermo(sp)} stroke="var(--sp)" strokeWidth={2} strokeDasharray="3 3" />
      <text x={358} y={thermo(sp) + 4} fontSize={10} fill="var(--text-3)">
        r
      </text>
      <text x={356} y={thermo(T) + 4} fontSize={13} fontWeight={700} fill="var(--text)" className="tnum">
        {T.toFixed(1)}°
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- ball & beam
export function BallBeamAnim({ x, sp, u }: AnimProps) {
  const a = x[2] * DEG
  const r = clamp(x[0], -0.4, 0.4)
  const scale = 400 // px per m
  const cx = 210
  const cy = 130
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Ball and beam">
      <path d={`M${cx - 24} 210 L${cx} ${cy + 6} L${cx + 24} 210 Z`} fill="var(--surface-3)" stroke="var(--border-strong)" />
      <line x1={20} y1={210} x2={400} y2={210} stroke="var(--axis)" strokeWidth={2} />
      {/* servo linkage */}
      <circle cx={cx + 150} cy={195} r={12} fill="var(--surface-3)" stroke="var(--border-strong)" />
      <line x1={cx + 150} y1={195} x2={cx + 150 * Math.cos(x[2])} y2={cy + 150 * Math.sin(x[2]) + 5} stroke="var(--text-3)" strokeWidth={3} />
      <g transform={`rotate(${a} ${cx} ${cy})`}>
        <rect x={cx - 170} y={cy} width={340} height={10} rx={3} fill="var(--text-2)" />
        <line x1={cx + sp * 4} y1={cy - 30} x2={cx + sp * 4} y2={cy} stroke="var(--sp)" strokeDasharray="4 3" strokeWidth={1.5} />
        <text x={cx + sp * 4} y={cy - 34} fontSize={10} textAnchor="middle" fill="var(--text-3)">
          r
        </text>
        <circle cx={cx + r * scale} cy={cy - 13} r={13} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
        <circle cx={cx + r * scale - 4} cy={cy - 17} r={3.5} fill="#fff" opacity={0.6} />
      </g>
      <circle cx={cx} cy={cy + 5} r={5} fill="var(--text)" />
      <text x={18} y={30} fontSize={12} fill="var(--text-2)">
        α = <tspan fontWeight={700} fill="var(--text)" className="tnum">{a.toFixed(1)}°</tspan> (cmd {u.toFixed(1)}°)
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- inverted pendulum
export function PendulumAnim({ x, u, sp, d, p, mode, umax }: AnimProps) {
  const scale = 170 // px per m
  const cx = 210 + clamp(x[0], -1, 1) * scale
  const railY = 175
  const th = x[2]
  const L = (p.l ?? 0.3) * 2 * scale * 0.55
  const tipX = cx - L * Math.sin(th)
  const tipY = railY - 22 - L * Math.cos(th)
  return (
    <svg viewBox="0 0 420 230" className="anim-svg" role="img" aria-label="Inverted pendulum">
      <line x1={210 - scale} y1={railY + 16} x2={210 + scale} y2={railY + 16} stroke="var(--axis)" strokeWidth={4} strokeLinecap="round" />
      <rect x={210 - scale - 8} y={railY - 10} width={6} height={32} fill="var(--danger)" opacity={0.6} />
      <rect x={210 + scale + 2} y={railY - 10} width={6} height={32} fill="var(--danger)" opacity={0.6} />
      {mode === 'lqr' && (
        <g>
          <line x1={210 + (sp / 100) * scale} y1={railY + 8} x2={210 + (sp / 100) * scale} y2={railY + 30} stroke="var(--sp)" strokeWidth={2} />
          <text x={210 + (sp / 100) * scale} y={railY + 42} fontSize={10} textAnchor="middle" fill="var(--text-3)">
            r
          </text>
        </g>
      )}
      <line x1={210} y1={railY + 20} x2={210} y2={railY + 26} stroke="var(--axis)" />
      {/* vertical reference */}
      <line x1={cx} y1={railY - 22} x2={cx} y2={railY - 22 - L - 10} stroke="var(--axis)" strokeDasharray="3 4" />
      <rect x={cx - 34} y={railY - 22} width={68} height={32} rx={6} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
      <circle cx={cx - 20} cy={railY + 14} r={6} fill="var(--text-2)" />
      <circle cx={cx + 20} cy={railY + 14} r={6} fill="var(--text-2)" />
      <line x1={cx} y1={railY - 22} x2={tipX} y2={tipY} stroke="var(--s1)" strokeWidth={7} strokeLinecap="round" />
      <circle cx={tipX} cy={tipY} r={10} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
      <circle cx={cx} cy={railY - 22} r={4} fill="var(--text)" />
      <Arrow x={cx + Math.sign(u) * 36} y={railY - 6} len={(u / umax) * 60} color="var(--s2)" label="F" />
      {Math.abs(d) > 0.01 && <Arrow x={tipX - d * 22 - Math.sign(d) * 14} y={tipY} len={d * 22} color="var(--s8)" />}
      <text x={18} y={26} fontSize={12} fill="var(--text-2)">
        θ = <tspan fontWeight={700} fill="var(--text)" className="tnum">{(th * DEG).toFixed(1)}°</tspan>
      </text>
      <text x={18} y={44} fontSize={12} fill="var(--text-2)">
        x = <tspan fontWeight={700} fill="var(--text)" className="tnum">{(x[0] * 100).toFixed(1)} cm</tspan>
      </text>
    </svg>
  )
}

export const animFor: Record<string, (p: AnimProps) => React.ReactElement> = {
  'motor-speed': MotorSpeedAnim,
  'motor-position': MotorPositionAnim,
  'mass-spring': MassSpringAnim,
  'tank-level': TankAnim,
  oven: OvenAnim,
  'ball-beam': BallBeamAnim,
  pendulum: PendulumAnim,
}

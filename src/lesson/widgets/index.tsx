/** Interactive figures embedded in lessons. Each is self-contained and computed live. */
import { useMemo, useState, type ReactElement } from 'react'
import { useLang } from '../../i18n'
import Plot, { fmtNum, type Marker, type Series } from '../../components/plot/Plot'
import { SliderField, Segmented } from '../../components/ui/controls'
import { M } from '../../components/ui/Math'
import { tf, step, lsim, poles, feedback, tfTex } from '../../lib/control/tf'
import { stepInfo } from '../../lib/control/analysis'
import { pmul, polyval } from '../../lib/control/poly'
import { motorSpeed, tankLevel, defaultParams } from '../../lib/sim/plants'
import { runScenario, defaultConfig, plantTF } from '../../lib/sim/engine'
import { fmtC } from '../../lib/control/complex'
import LoopDiagram from './LoopDiagram'

function Box({ children, controls }: { children: React.ReactNode; controls?: React.ReactNode }) {
  return (
    <div className="wg">
      {controls && <div className="wg-controls">{controls}</div>}
      <div className="wg-view">{children}</div>
    </div>
  )
}

function Stat({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="wg-stat">
      <span>{k}</span>
      <b className="tnum">{v}</b>
    </div>
  )
}

// ------------------------------------------------------------------ shower (human controller with dead time)
function Shower({ compact }: { compact?: boolean }) {
  const { t } = useLang()
  const [k, setK] = useState(0.08)
  const [theta, setTheta] = useState(1.5)
  const sim = useMemo(() => {
    const dt = 0.02
    const T = 40
    const N = Math.round(T / dt)
    const nd = Math.round(theta / dt)
    const buf: number[] = new Array(nd + 1).fill(15)
    let v = 0
    let Tw = 15
    const ts: number[] = []
    const ys: number[] = []
    const vs: number[] = []
    for (let i = 0; i <= N; i++) {
      const Tmix = 15 + 45 * v
      buf.push(Tmix)
      const Tin = buf.shift()!
      Tw += (dt / 0.5) * (Tin - Tw)
      v = Math.min(1, Math.max(0, v + dt * k * (38 - Tw) / 45 * 4))
      ts.push(i * dt)
      ys.push(Tw)
      vs.push(v * 100)
    }
    return { ts, ys, vs, info: stepInfo(ts, ys, { ref: 38, y0: 15 }) }
  }, [k, theta])
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Kepekaan Anda memutar keran', en: 'Your tap-turning sensitivity' })} value={k} min={0.02} max={1.5} step={0.01} log onChange={setK} />
          <SliderField label={t({ id: 'Panjang pipa (waktu tunda)', en: 'Pipe length (dead time)' })} value={theta} min={0} max={4} step={0.1} unit="s" onChange={setTheta} />
          <div className="wg-stats">
            <Stat k="Overshoot" v={`${sim.info.overshoot.toFixed(0)}%`} />
            <Stat k={t({ id: 'Nyaman setelah', en: 'Comfortable after' })} v={sim.info.settlingTime === null ? t({ id: 'tidak pernah', en: 'never' }) : `${sim.info.settlingTime.toFixed(1)} s`} />
          </div>
        </>
      }
    >
      <Plot
        series={[
          { x: sim.ts, y: sim.ts.map(() => 38), color: 'sp', label: t({ id: 'Suhu diinginkan', en: 'Desired' }), dash: [5, 4], width: 1.5, unit: '°C' },
          { x: sim.ts, y: sim.ys, color: 's1', label: t({ id: 'Suhu air di kulit', en: 'Water at your skin' }), unit: '°C' },
        ]}
        yDomain={[10, 65]}
        height={compact ? 180 : 220}
        xUnit="s"
        yLabel="°C"
        xLabel={t({ id: 'waktu (s)', en: 'time (s)' })}
        bands={[{ axis: 'y', from: 36, to: 40, color: 'ok', alpha: 0.12 }]}
      />
      {!compact && (
        <Plot series={[{ x: sim.ts, y: sim.vs, color: 's2', label: t({ id: 'Bukaan keran panas', en: 'Hot tap opening' }), unit: '%' }]} yDomain={[0, 100]} height={90} xUnit="s" title={t({ id: 'Bukaan keran panas (%)', en: 'Hot tap opening (%)' })} />
      )}
    </Box>
  )
}

// ------------------------------------------------------------------ cruise control: open vs closed loop on a hill
function Cruise() {
  const { t } = useLang()
  const [slope, setSlope] = useState(5)
  const [kp, setKp] = useState(0.15)
  const sim = useMemo(() => {
    const m = 1200
    const Fmax = 5000
    const drag = (v: number) => 0.45 * v * v + 150
    const vref = 80 / 3.6
    const u0 = drag(vref) / Fmax
    const dt = 0.05
    const T = 60
    const ts: number[] = []
    const vo: number[] = []
    const vc: number[] = []
    let v1 = vref
    let v2 = vref
    let integ = 0
    for (let i = 0; i * dt <= T; i++) {
      const tt = i * dt
      const hill = tt > 10 && tt < 40 ? m * 9.81 * Math.sin(Math.atan(slope / 100)) : 0
      const u1 = u0
      const e = vref - v2
      integ += e * dt
      const u2 = Math.min(1, Math.max(0, u0 + kp * e + 0.03 * integ))
      v1 += (dt / m) * (u1 * Fmax - drag(v1) - hill)
      v2 += (dt / m) * (u2 * Fmax - drag(v2) - hill)
      ts.push(tt)
      vo.push(v1 * 3.6)
      vc.push(v2 * 3.6)
    }
    return { ts, vo, vc }
  }, [slope, kp])
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Kemiringan tanjakan', en: 'Hill slope' })} value={slope} min={0} max={10} step={0.5} unit="%" onChange={setSlope} />
          <SliderField label={t({ id: 'Kepekaan cruise control', en: 'Cruise-control gain' })} value={kp} min={0} max={1} step={0.01} onChange={setKp} />
          <div className="wg-stats">
            <Stat k={t({ id: 'Mobil A terendah', en: 'Car A lowest' })} v={`${Math.min(...sim.vo).toFixed(0)} km/h`} />
            <Stat k={t({ id: 'Mobil B terendah', en: 'Car B lowest' })} v={`${Math.min(...sim.vc).toFixed(0)} km/h`} />
          </div>
        </>
      }
    >
      <Plot
        series={[
          { x: sim.ts, y: sim.ts.map(() => 80), color: 'sp', dash: [5, 4], width: 1.5, label: 'Setpoint', unit: 'km/h' },
          { x: sim.ts, y: sim.vo, color: 's2', label: t({ id: 'A: loop terbuka (gas tetap)', en: 'A: open loop (fixed throttle)' }), unit: 'km/h' },
          { x: sim.ts, y: sim.vc, color: 's1', label: t({ id: 'B: loop tertutup (cruise control)', en: 'B: closed loop (cruise control)' }), unit: 'km/h' },
        ]}
        bands={[{ axis: 'x', from: 10, to: 40, color: 'text-3', alpha: 0.07 }]}
        yInclude={[40, 90]}
        height={230}
        xUnit="s"
        yLabel="km/h"
        xLabel={t({ id: 'waktu (s) — area abu-abu = tanjakan', en: 'time (s) — grey area = hill' })}
      />
    </Box>
  )
}

// ------------------------------------------------------------------ on-off thermostat
function OnOffW() {
  const { t } = useLang()
  const [h, setH] = useState(4)
  const [theta, setTheta] = useState(5)
  const sim = useMemo(() => {
    const dt = 0.1
    const T = 900
    const nd = Math.round(theta / dt)
    const buf: number[] = new Array(nd + 1).fill(25)
    let Tc = 25
    let on = false
    let switches = 0
    const ts: number[] = []
    const ys: number[] = []
    const us: number[] = []
    for (let i = 0; i * dt <= T; i++) {
      buf.push(Tc)
      const meas = buf.shift()!
      const prev: boolean = on
      if (meas < 100 - h / 2) on = true
      else if (meas > 100 + h / 2) on = false
      if (on !== prev) switches++
      Tc += (dt / 90) * ((on ? 200 : 0) + 25 - Tc)
      ts.push(i * dt)
      ys.push(Tc)
      us.push(on ? 1 : 0)
    }
    const tail = ys.slice(Math.floor(ys.length / 2))
    return { ts, ys, us, switches, amp: Math.max(...tail) - Math.min(...tail) }
  }, [h, theta])
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Lebar histeresis h', en: 'Hysteresis band h' })} value={h} min={0} max={20} step={0.5} unit="°C" onChange={setH} />
          <SliderField label={t({ id: 'Waktu tunda sensor', en: 'Sensor dead time' })} value={theta} min={0} max={20} step={0.5} unit="s" onChange={setTheta} />
          <div className="wg-stats">
            <Stat k={t({ id: 'Ayunan suhu', en: 'Temperature swing' })} v={`${sim.amp.toFixed(1)} °C`} />
            <Stat k={t({ id: 'Jumlah pergantian relai', en: 'Relay switches' })} v={sim.switches} />
          </div>
        </>
      }
    >
      <Plot
        series={[
          { x: sim.ts, y: sim.ts.map(() => 100), color: 'sp', dash: [5, 4], width: 1.5, label: 'Setpoint', unit: '°C' },
          { x: sim.ts, y: sim.ys, color: 's1', label: t({ id: 'Suhu', en: 'Temperature' }), unit: '°C' },
        ]}
        bands={[{ axis: 'y', from: 100 - h / 2, to: 100 + h / 2, color: 's4', alpha: 0.15 }]}
        height={210}
        xUnit="s"
        yLabel="°C"
      />
      <Plot series={[{ x: sim.ts, y: sim.us, color: 's2', label: t({ id: 'Pemanas', en: 'Heater' }), step: true }]} yDomain={[-0.2, 1.2]} height={80} xUnit="s" title={t({ id: 'Pemanas ON (1) / OFF (0)', en: 'Heater ON (1) / OFF (0)' })} formatY={(v) => (v === 1 ? 'ON' : v === 0 ? 'OFF' : '')} />
    </Box>
  )
}

// ------------------------------------------------------------------ s-plane explorer
function SPlane() {
  const { t } = useLang()
  const [s, setS] = useState({ re: -0.5, im: 4 })
  const ts = useMemo(() => Array.from({ length: 401 }, (_, i) => (i * 8) / 400), [])
  const y = ts.map((tt) => Math.exp(s.re * tt) * Math.cos(s.im * tt))
  const env = ts.map((tt) => Math.exp(s.re * tt))
  const verdict = s.re < -0.02 ? { id: 'meluruh → stabil', en: 'decays → stable' } : s.re > 0.02 ? { id: 'tumbuh → tidak stabil', en: 'grows → unstable' } : { id: 'amplitudo tetap → stabil marginal', en: 'constant amplitude → marginally stable' }
  return (
    <Box>
      <div className="wg-split">
        <div>
          <Plot
            markers={[
              { x: s.re, y: s.im, shape: 'dot', color: 's1', size: 7, label: 's' },
              { x: s.re, y: -s.im, shape: 'dot', color: 's1', size: 5, label: 's*' },
            ]}
            xDomain={[-3, 1.5]}
            yDomain={[-10, 10]}
            height={260}
            originAxes
            rhp
            tooltip={false}
            onPointer={(e) => setS({ re: Math.round(Math.min(1.5, Math.max(-3, e.x)) * 20) / 20, im: Math.round(Math.min(10, Math.max(-10, Math.abs(e.y))) * 4) / 4 })}
            xLabel="σ = Re(s)"
            yLabel="ω = Im(s)"
            title={t({ id: 'Bidang-s — seret titiknya', en: 's-plane — drag the point' })}
          />
        </div>
        <div>
          <Plot
            series={[
              { x: ts, y: env, color: 'text-3', dash: [3, 3], width: 1, label: t({ id: 'amplop', en: 'envelope' }), quiet: true },
              { x: ts, y: env.map((v) => -v), color: 'text-3', dash: [3, 3], width: 1, quiet: true },
              { x: ts, y, color: 's1', label: 'Re{e^{st}}' },
            ]}
            yDomain={[-3, 3]}
            height={260}
            xUnit="s"
            title={<M>{`\\operatorname{Re}\\{e^{st}\\}=e^{${fmtNum(s.re)}t}\\cos(${fmtNum(s.im)}t)`}</M>}
          />
        </div>
      </div>
      <p className="wg-verdict">
        s = {fmtC(s, 2)} → <b>{t(verdict)}</b>
        {s.im > 0.01 && <>, {t({ id: 'periode osilasi', en: 'oscillation period' })} {fmtNum((2 * Math.PI) / s.im)} s</>}
      </p>
    </Box>
  )
}

// ------------------------------------------------------------------ first order (with identification mode)
function FirstOrder({ identify }: { identify?: boolean }) {
  const { t } = useLang()
  const [K, setK] = useState(2)
  const [tau, setTau] = useState(1)
  const [mystery] = useState(() => ({ K: +(1 + Math.random() * 3).toFixed(2), tau: +(0.4 + Math.random() * 2.2).toFixed(2) }))
  const [reveal, setReveal] = useState(false)
  const T = 10
  const r = useMemo(() => step(tf([K], [tau, 1]), T, 400), [K, tau])
  const data = useMemo(() => {
    if (!identify) return null
    const m = step(tf([mystery.K], [mystery.tau, 1]), T, 80)
    // deterministic pseudo-noise so the plot is stable between renders
    return { t: m.t, y: m.y.map((v, i) => v + 0.04 * mystery.K * Math.sin(i * 12.9898) * Math.cos(i * 78.233)) }
  }, [identify, mystery])
  const err = data ? Math.sqrt(data.y.reduce((s, v, i) => s + (v - (K * (1 - Math.exp(-data.t[i] / tau)))) ** 2, 0) / data.y.length) : 0
  const series: Series[] = []
  if (data) series.push({ x: data.t, y: data.y, color: 's2', label: t({ id: 'Data eksperimen', en: 'Experiment data' }), points: true, width: 0, unit: '' })
  series.push({ x: r.t, y: r.y, color: 's1', label: identify ? t({ id: 'Model Anda', en: 'Your model' }) : 'y(t)' })
  return (
    <Box
      controls={
        <>
          <SliderField label={<>K {t({ id: '(penguatan)', en: '(gain)' })}</>} value={K} min={0.2} max={5} step={0.05} onChange={setK} />
          <SliderField label={<>τ {t({ id: '(konstanta waktu)', en: '(time constant)' })}</>} value={tau} min={0.1} max={4} step={0.05} unit="s" onChange={setTau} />
          {identify ? (
            <div className="wg-stats">
              <Stat k={t({ id: 'Galat RMS kecocokan', en: 'Fit RMS error' })} v={err.toFixed(3)} />
              <button className="btn btn-sm" onClick={() => setReveal(true)}>
                {reveal ? `K = ${mystery.K}, τ = ${mystery.tau} s` : t({ id: 'Lihat jawaban', en: 'Reveal answer' })}
              </button>
            </div>
          ) : (
            <M display>{`G(s)=\\frac{${fmtNum(K)}}{${fmtNum(tau)}s+1},\\quad p=${fmtNum(-1 / tau)}`}</M>
          )}
        </>
      }
    >
      <Plot
        series={series}
        lines={identify ? [] : [{ axis: 'x', value: tau, color: 's3', label: 'τ' }, { axis: 'y', value: 0.632 * K, color: 's3', label: '63.2%' }, { axis: 'y', value: K, color: 'sp', label: 'K' }]}
        yDomain={[0, 5.5]}
        height={230}
        xUnit="s"
        xLabel={t({ id: 'waktu (s)', en: 'time (s)' })}
        title={identify ? t({ id: 'Cocokkan model dengan data dari sistem misterius', en: 'Fit the model to data from a mystery system' }) : undefined}
      />
    </Box>
  )
}

// ------------------------------------------------------------------ draggable pole–zero playground
function PoleZero() {
  const { t } = useLang()
  const [pc, setPc] = useState({ re: -1, im: 2 })
  const [p3, setP3] = useState<number | null>(-4)
  const [z, setZ] = useState<number | null>(null)
  const [drag, setDrag] = useState<'pc' | 'p3' | 'z' | null>(null)
  const G = useMemo(() => {
    let den = [1, -2 * pc.re, pc.re * pc.re + pc.im * pc.im]
    if (p3 !== null) den = pmul(den, [1, -p3])
    const num = z !== null ? [1, -z] : [1]
    const n0 = polyval(num, 0)
    const d0 = polyval(den, 0)
    const k = Math.abs(n0) > 1e-9 && Math.abs(d0) > 1e-9 ? d0 / n0 : 1
    return tf(num.map((v) => v * k), den)
  }, [pc, p3, z])
  const unstable = pc.re > 0 || (p3 !== null && p3 > 0)
  const r = useMemo(() => step(G, 8, 400), [G])
  const markers: Marker[] = [
    { x: pc.re, y: pc.im, shape: 'x', color: 's1', size: 7 },
    { x: pc.re, y: -pc.im, shape: 'x', color: 's1', size: 7 },
  ]
  if (p3 !== null) markers.push({ x: p3, y: 0, shape: 'x', color: 's7', size: 7 })
  if (z !== null) markers.push({ x: z, y: 0, shape: 'o', color: 's2', size: 7 })
  const onPointer = (e: { x: number; y: number; type: string }) => {
    if (e.type === 'up') return setDrag(null)
    let target = drag
    if (e.type === 'down') {
      const cands: [typeof target, number][] = [['pc', Math.hypot(e.x - pc.re, Math.abs(e.y) - pc.im)]]
      if (p3 !== null) cands.push(['p3', Math.hypot(e.x - p3, e.y)])
      if (z !== null) cands.push(['z', Math.hypot(e.x - z, e.y)])
      cands.sort((a, b) => a[1] - b[1])
      target = cands[0][0]
      setDrag(target)
    }
    const x = Math.round(Math.min(2, Math.max(-6, e.x)) * 20) / 20
    if (target === 'pc') setPc({ re: x, im: Math.round(Math.min(6, Math.max(0, Math.abs(e.y))) * 20) / 20 })
    if (target === 'p3') setP3(x)
    if (target === 'z') setZ(x)
  }
  return (
    <Box
      controls={
        <div className="wg-row">
          <button className="btn btn-sm" onClick={() => setP3(p3 === null ? -4 : null)}>
            {p3 === null ? t({ id: '+ Kutub ketiga', en: '+ Third pole' }) : t({ id: '− Kutub ketiga', en: '− Third pole' })}
          </button>
          <button className="btn btn-sm" onClick={() => setZ(z === null ? -2 : null)}>
            {z === null ? t({ id: '+ Zero', en: '+ Zero' }) : t({ id: '− Zero', en: '− Zero' })}
          </button>
          <span className="wg-tex"><M>{`G(s)=${tfTex(G)}`}</M></span>
        </div>
      }
    >
      <div className="wg-split">
        <Plot markers={markers} xDomain={[-6, 2]} yDomain={[-6, 6]} height={260} originAxes rhp tooltip={false} onPointer={onPointer} xLabel="Re(s)" yLabel="Im(s)" title={t({ id: 'Seret × dan ○', en: 'Drag × and ○' })} />
        <Plot series={[{ x: r.t, y: r.y, color: unstable ? 'danger' : 's1', label: 'y(t)' }]} lines={[{ axis: 'y', value: 1, color: 'sp' }]} yInclude={[-0.5, 1.5]} yDomain={unstable ? [-5, 5] : undefined} height={260} xUnit="s" title={t({ id: 'Respons step', en: 'Step response' })} />
      </div>
      <p className="wg-verdict">
        {t({ id: 'Kutub:', en: 'Poles:' })} {poles(G).map((p) => fmtC(p, 2)).join(', ')} → <b className={unstable ? 'bad' : 'good'}>{unstable ? t({ id: 'tidak stabil', en: 'unstable' }) : t({ id: 'stabil', en: 'stable' })}</b>
        {z !== null && z > 0 && <> · {t({ id: 'zero di kanan → undershoot awal', en: 'RHP zero → initial undershoot' })}</>}
      </p>
    </Box>
  )
}

// ------------------------------------------------------------------ mass–spring–damper
function MSD() {
  const { t } = useLang()
  const [m, setM] = useState(1)
  const [c, setC] = useState(2)
  const [k, setK] = useState(20)
  const wn = Math.sqrt(k / m)
  const zeta = c / (2 * Math.sqrt(k * m))
  const G = tf([10 * k], [m, c, k]) // force step k*0.1 m -> 10 cm
  const r = useMemo(() => step(G, 8, 500), [m, c, k]) // eslint-disable-line react-hooks/exhaustive-deps
  const info = stepInfo(r.t, r.y, { ref: 10 })
  const cls = zeta < 0.999 ? { id: 'teredam kurang', en: 'underdamped' } : zeta < 1.001 ? { id: 'teredam kritis', en: 'critically damped' } : { id: 'teredam lebih', en: 'overdamped' }
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Massa m', en: 'Mass m' })} value={m} min={0.2} max={5} step={0.1} unit="kg" onChange={setM} />
          <SliderField label={t({ id: 'Redaman c', en: 'Damping c' })} value={c} min={0} max={30} step={0.1} unit="N·s/m" onChange={setC} />
          <SliderField label={t({ id: 'Kekakuan k', en: 'Stiffness k' })} value={k} min={1} max={100} step={1} unit="N/m" onChange={setK} />
          <div className="wg-stats">
            <Stat k="ωₙ" v={`${wn.toFixed(2)} rad/s`} />
            <Stat k="ζ" v={`${zeta.toFixed(3)} · ${t(cls)}`} />
            <Stat k="Overshoot" v={`${info.overshoot.toFixed(1)}%`} />
          </div>
        </>
      }
    >
      <Plot series={[{ x: r.t, y: r.y, color: 's1', label: 'x(t)', unit: 'cm' }]} lines={[{ axis: 'y', value: 10, color: 'sp' }]} yInclude={[0, 12]} height={230} xUnit="s" yLabel="cm" xLabel={t({ id: 'waktu (s) — gaya step yang menggeser keseimbangan ke 10 cm', en: 'time (s) — a force step moving equilibrium to 10 cm' })} />
    </Box>
  )
}

// ------------------------------------------------------------------ RC circuit
function RC() {
  const { t } = useLang()
  const [R, setR] = useState(10)
  const [C, setC] = useState(100)
  const tau = R * 1e3 * C * 1e-6
  const r = useMemo(() => step(tf([5], [tau, 1]), Math.max(5 * tau, 0.01), 400), [tau])
  return (
    <Box
      controls={
        <>
          <SliderField label="R" value={R} min={1} max={100} step={1} unit="kΩ" onChange={setR} />
          <SliderField label="C" value={C} min={1} max={500} step={1} unit="µF" onChange={setC} />
          <div className="wg-stats">
            <Stat k="τ = RC" v={`${fmtNum(tau)} s`} />
            <Stat k={t({ id: 'Frekuensi potong', en: 'Cut-off frequency' })} v={`${fmtNum(1 / (2 * Math.PI * tau))} Hz`} />
          </div>
        </>
      }
    >
      <Plot series={[{ x: r.t, y: r.y, color: 's1', label: 'v_C', unit: 'V' }]} lines={[{ axis: 'y', value: 5, color: 'sp', label: 'V_in = 5 V' }, { axis: 'x', value: tau, color: 's3', label: 'τ' }]} yDomain={[0, 5.6]} height={220} xUnit="s" yLabel="V" />
    </Box>
  )
}

// ------------------------------------------------------------------ DC motor open loop
function Motor() {
  const { t } = useLang()
  const [J, setJ] = useState(0.0005)
  const [b, setB] = useState(0.0005)
  const [V, setV] = useState(12)
  const sim = useMemo(() => {
    const p = { ...defaultParams(motorSpeed), J, b }
    const cfg = { ...defaultConfig(motorSpeed), mode: 'manual' as const, manualU: V }
    const log = runScenario(motorSpeed, p, cfg, { sp: 0, y0: 0, T: 1.5 })
    // current from the state isn't logged; recompute with a light re-simulation
    const cur: number[] = []
    let x = [0, 0]
    const h = motorSpeed.Ts / 10
    for (let i = 0; i < log.t.length; i++) {
      cur.push(x[0])
      for (let j = 0; j < 10; j++) {
        const d = motorSpeed.deriv(x, V, 0, p)
        x = [x[0] + h * d[0], x[1] + h * d[1]]
      }
    }
    return { t: log.t, w: log.y[0], i: cur }
  }, [J, b, V])
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Tegangan V', en: 'Voltage V' })} value={V} min={0} max={12} step={0.5} unit="V" onChange={setV} />
          <SliderField label={t({ id: 'Inersia J', en: 'Inertia J' })} value={J} min={0.0001} max={0.003} step={0.0001} unit="kg·m²" onChange={setJ} />
          <SliderField label={t({ id: 'Gesekan b', en: 'Friction b' })} value={b} min={0.0001} max={0.003} step={0.0001} unit="N·m·s" onChange={setB} />
        </>
      }
    >
      <Plot series={[{ x: sim.t, y: sim.w, color: 's1', label: t({ id: 'Kecepatan', en: 'Speed' }), unit: 'rpm' }]} height={180} xUnit="s" yLabel="rpm" title={t({ id: 'Kecepatan (rpm)', en: 'Speed (rpm)' })} />
      <Plot series={[{ x: sim.t, y: sim.i, color: 's2', label: t({ id: 'Arus', en: 'Current' }), unit: 'A' }]} height={130} xUnit="s" yLabel="A" title={t({ id: 'Arus jangkar (A)', en: 'Armature current (A)' })} />
    </Box>
  )
}

// ------------------------------------------------------------------ tank linearisation
function TankLin() {
  const { t } = useLang()
  const [h0, setH0] = useState(40)
  const [du, setDu] = useState(10)
  const res = useMemo(() => {
    const p = defaultParams(tankLevel)
    const eq = tankLevel.equilibrium(h0, p, 'pid')
    const cfg = { ...defaultConfig(tankLevel), mode: 'manual' as const, manualU: eq.u + du }
    const T = 120
    const log = runScenario(tankLevel, p, cfg, { sp: h0, y0: h0, T })
    const G = plantTF(tankLevel, p, h0, 'pid')
    const lin = step(G, T, 300, du)
    return { log, lin: { t: lin.t, y: lin.y.map((v) => v + h0) }, G, u0: eq.u }
  }, [h0, du])
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Titik kerja h₀', en: 'Operating point h₀' })} value={h0} min={5} max={90} step={1} unit="cm" onChange={setH0} />
          <SliderField label={t({ id: 'Perubahan pompa Δu', en: 'Pump change Δu' })} value={du} min={-30} max={40} step={1} unit="%" onChange={setDu} />
          <M display>{`G_{lin}(s)=${tfTex(res.G)}`}</M>
        </>
      }
    >
      <Plot
        series={[
          { x: res.log.t, y: res.log.y[0], color: 's1', label: t({ id: 'Model nonlinear (Torricelli)', en: 'Nonlinear model (Torricelli)' }), unit: 'cm' },
          { x: res.lin.t, y: res.lin.y, color: 's3', label: t({ id: 'Model linear', en: 'Linear model' }), dash: [5, 4], unit: 'cm' },
        ]}
        yInclude={[0, 100]}
        height={240}
        xUnit="s"
        yLabel="cm"
      />
    </Box>
  )
}

// ------------------------------------------------------------------ feedback with gain K
function FeedbackK() {
  const { t } = useLang()
  const [K, setK] = useState(2)
  const T = feedback(tf([K], [1, 2, 0]))
  const r = useMemo(() => step(T, 10, 400), [K]) // eslint-disable-line react-hooks/exhaustive-deps
  const pl = poles(T)
  const locus: Series = (() => {
    const xs: number[] = []
    const ys: number[] = []
    for (let k = 0; k <= 40; k += 0.1) {
      const d = 4 - 4 * k
      if (d >= 0) {
        xs.push(-1 + Math.sqrt(d) / 2)
        ys.push(0)
      }
    }
    return { x: xs, y: ys, color: 's1', width: 1.5, quiet: true }
  })()
  return (
    <Box
      controls={
        <>
          <SliderField label="K" value={K} min={0.1} max={40} step={0.1} log onChange={setK} />
          <M display>{`T(s)=\\frac{K G}{1+K G}=${tfTex(T)}`}</M>
        </>
      }
    >
      <div className="wg-split">
        <Plot
          series={[locus, { ...locus, x: Array.from(locus.x, (v) => -2 - v) }, { x: [-1, -1], y: [-7, 7], color: 's1', width: 1.5, quiet: true }]}
          markers={[{ x: 0, y: 0, shape: 'x', color: 'text-2' }, { x: -2, y: 0, shape: 'x', color: 'text-2' }, ...pl.map((p) => ({ x: p.re, y: p.im, shape: 'diamond' as const, color: 's2', size: 6 }))]}
          xDomain={[-3.5, 1]}
          yDomain={[-7, 7]}
          height={250}
          originAxes
          tooltip={false}
          xLabel="Re(s)"
          title={t({ id: 'Kutub loop tertutup (◆)', en: 'Closed-loop poles (◆)' })}
        />
        <Plot series={[{ x: r.t, y: r.y, color: 's1', label: 'y(t)' }]} lines={[{ axis: 'y', value: 1, color: 'sp' }]} yInclude={[0, 1.2]} height={250} xUnit="s" title={t({ id: 'Respons step loop tertutup', en: 'Closed-loop step response' })} />
      </div>
    </Box>
  )
}

// ------------------------------------------------------------------ second-order explorer
function Second({ specs }: { specs?: boolean }) {
  const { t } = useLang()
  const [zeta, setZeta] = useState(0.4)
  const [wn, setWn] = useState(2)
  const G = tf([wn * wn], [1, 2 * zeta * wn, wn * wn])
  const T = Math.min(Math.max(10 / (zeta * wn + 0.05), 4), 30)
  const r = useMemo(() => step(G, T, 600), [zeta, wn]) // eslint-disable-line react-hooks/exhaustive-deps
  const info = stepInfo(r.t, r.y, { ref: 1 })
  const pl = poles(G)
  const osF = zeta < 1 ? 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0
  const tpF = zeta < 1 ? Math.PI / (wn * Math.sqrt(1 - zeta * zeta)) : NaN
  const tsF = 4 / (zeta * wn)
  const lines = specs
    ? [
        ...(zeta < 1 ? [{ axis: 'x' as const, value: tpF, color: 's7', label: 'tₚ' }] : []),
        { axis: 'x' as const, value: tsF, color: 'ok', label: 'tₛ≈4/ζωₙ' },
        { axis: 'y' as const, value: 1, color: 'sp' },
      ]
    : [{ axis: 'y' as const, value: 1, color: 'sp' }]
  const arc: Series = { x: Array.from({ length: 50 }, (_, i) => -wn * Math.cos((i / 49) * Math.PI - Math.PI / 2) ), y: Array.from({ length: 50 }, (_, i) => wn * Math.sin((i / 49) * Math.PI - Math.PI / 2)), color: 'grid', width: 1, dash: [3, 3], quiet: true }
  return (
    <Box
      controls={
        <>
          <SliderField label="ζ" value={zeta} min={0} max={2} step={0.01} onChange={setZeta} />
          <SliderField label="ωₙ" value={wn} min={0.2} max={8} step={0.1} unit="rad/s" onChange={setWn} />
          <div className="wg-stats">
            <Stat k="%OS" v={specs ? `${info.overshoot.toFixed(1)}% (${t({ id: 'rumus', en: 'formula' })} ${osF.toFixed(1)}%)` : `${info.overshoot.toFixed(1)}%`} />
            {specs && <Stat k="tₚ" v={zeta < 1 ? `${info.peakTime.toFixed(2)} s (${tpF.toFixed(2)} s)` : '—'} />}
            <Stat k="tₛ (2%)" v={info.settlingTime === null ? '—' : specs ? `${info.settlingTime.toFixed(2)} s (≈ ${tsF.toFixed(2)} s)` : `${info.settlingTime.toFixed(2)} s`} />
          </div>
        </>
      }
    >
      <div className="wg-split wg-split-31">
        <Plot series={[{ x: r.t, y: r.y, color: 's1', label: 'y(t)' }]} lines={lines} bands={specs ? [{ axis: 'y', from: 0.98, to: 1.02, color: 'ok', alpha: 0.15 }] : []} yInclude={[0, 1.2]} height={250} xUnit="s" xLabel={t({ id: 'waktu (s)', en: 'time (s)' })} />
        <Plot
          series={[arc]}
          markers={pl.map((p) => ({ x: p.re, y: p.im, shape: 'x' as const, color: 's2', size: 6 }))}
          xDomain={[-Math.max(8, wn * 2.2), 1]}
          yDomain={[-8.5, 8.5]}
          equal
          height={250}
          originAxes
          rhp
          tooltip={false}
          title={t({ id: 'Kutub', en: 'Poles' })}
        />
      </div>
    </Box>
  )
}

// ------------------------------------------------------------------ dominant pole
function Dominant() {
  const { t } = useLang()
  const [p3, setP3] = useState(5)
  const base = tf([1], [1, 1, 1])
  const full = tf([p3], pmul([1, 1, 1], [1, p3]))
  const r2 = useMemo(() => step(base, 14, 400), []) // eslint-disable-line react-hooks/exhaustive-deps
  const r3 = useMemo(() => step(full, 14, 400), [p3]) // eslint-disable-line react-hooks/exhaustive-deps
  const i2 = stepInfo(r2.t, r2.y, { ref: 1 })
  const i3 = stepInfo(r3.t, r3.y, { ref: 1 })
  return (
    <Box
      controls={
        <>
          <SliderField label={t({ id: 'Letak kutub ketiga p₃ (s = −p₃)', en: 'Third pole location p₃ (s = −p₃)' })} value={p3} min={0.2} max={20} step={0.1} log onChange={setP3} />
          <div className="wg-stats">
            <Stat k={t({ id: 'Rasio jarak', en: 'Distance ratio' })} v={`${(p3 / 0.5).toFixed(1)}×`} />
            <Stat k="%OS" v={`${i3.overshoot.toFixed(1)}% vs ${i2.overshoot.toFixed(1)}%`} />
            <Stat k="tₛ" v={`${i3.settlingTime?.toFixed(1) ?? '—'} s vs ${i2.settlingTime?.toFixed(1) ?? '—'} s`} />
          </div>
        </>
      }
    >
      <Plot
        series={[
          { x: r2.t, y: r2.y, color: 's3', dash: [5, 4], label: t({ id: 'Orde 2 saja', en: '2nd order only' }) },
          { x: r3.t, y: r3.y, color: 's1', label: t({ id: 'Dengan kutub ketiga', en: 'With third pole' }) },
        ]}
        lines={[{ axis: 'y', value: 1, color: 'sp' }]}
        height={240}
        xUnit="s"
      />
    </Box>
  )
}

// ------------------------------------------------------------------ steady-state error
function SSError() {
  const { t } = useLang()
  const [type, setType] = useState<'0' | '1' | '2'>('0')
  const [input, setInput] = useState<'step' | 'ramp' | 'parab'>('step')
  const [K, setK] = useState(5)
  const L = type === '0' ? tf([K], pmul([1, 1], [0.5, 1])) : type === '1' ? tf([K], [1, 2, 0]) : tf([K, K], [1, 4, 0, 0])
  const T = feedback(L)
  const rf = (tt: number) => (input === 'step' ? 1 : input === 'ramp' ? tt : (tt * tt) / 2)
  const Tend = 15
  const res = useMemo(() => lsim(T, rf, Tend, 600), [type, input, K]) // eslint-disable-line react-hooks/exhaustive-deps
  const rr = res.t.map(rf)
  const e = res.y.map((v, i) => rr[i] - v)
  const Kp = type === '0' ? K : Infinity
  const Kv = type === '0' ? 0 : type === '1' ? K / 2 : Infinity
  const Ka = type === '2' ? K / 4 : 0
  const ess = input === 'step' ? 1 / (1 + Kp) : input === 'ramp' ? (Kv === 0 ? Infinity : 1 / Kv) : Ka === 0 ? Infinity : 1 / Ka
  const Ltex = type === '0' ? `\\frac{${K}}{(s+1)(0.5s+1)}` : type === '1' ? `\\frac{${K}}{s(s+2)}` : `\\frac{${K}(s+1)}{s^2(s+4)}`
  return (
    <Box
      controls={
        <>
          <div className="wg-row">
            <Segmented value={type} onChange={setType} options={[{ value: '0', label: t({ id: 'Tipe 0', en: 'Type 0' }) }, { value: '1', label: t({ id: 'Tipe 1', en: 'Type 1' }) }, { value: '2', label: t({ id: 'Tipe 2', en: 'Type 2' }) }]} />
            <Segmented value={input} onChange={setInput} options={[{ value: 'step', label: 'Step' }, { value: 'ramp', label: 'Ramp' }, { value: 'parab', label: t({ id: 'Parabola', en: 'Parabola' }) }]} />
          </div>
          <SliderField label="K" value={K} min={0.5} max={50} step={0.5} log onChange={setK} />
          <div className="wg-stats">
            <span className="wg-tex"><M>{`L(s)=${Ltex}`}</M></span>
            <Stat k={t({ id: 'Teori', en: 'Theory' }) + ' eₛₛ'} v={isFinite(ess) ? fmtNum(ess) : '∞'} />
            <Stat k={t({ id: 'Simulasi e(15 s)', en: 'Simulated e(15 s)' })} v={fmtNum(e[e.length - 1])} />
          </div>
        </>
      }
    >
      <div className="wg-split">
        <Plot series={[{ x: res.t, y: rr, color: 'sp', dash: [5, 4], label: 'r(t)', width: 1.5 }, { x: res.t, y: res.y, color: 's1', label: 'y(t)' }]} height={230} xUnit="s" title={t({ id: 'Masukan dan keluaran', en: 'Input and output' })} />
        <Plot series={[{ x: res.t, y: e, color: 's8', label: 'e(t)' }]} lines={isFinite(ess) ? [{ axis: 'y', value: ess, color: 's3', label: 'eₛₛ' }] : []} yInclude={[0, 0]} height={230} xUnit="s" title={t({ id: 'Galat e = r − y', en: 'Error e = r − y' })} />
      </div>
    </Box>
  )
}

export const widgets: Record<string, (p: Record<string, unknown>) => ReactElement> = {
  shower: (p) => <Shower compact={!!p.compact} />,
  cruise: () => <Cruise />,
  loop: (p) => <LoopDiagram mode={(p.mode as 'compare' | 'explore') ?? 'explore'} />,
  onoff: () => <OnOffW />,
  splane: () => <SPlane />,
  firstorder: (p) => <FirstOrder identify={!!p.identify} />,
  polezero: () => <PoleZero />,
  msd: () => <MSD />,
  rc: () => <RC />,
  motor: () => <Motor />,
  tanklin: () => <TankLin />,
  feedbackK: () => <FeedbackK />,
  second: (p) => <Second specs={!!p.specs} />,
  dominant: () => <Dominant />,
  sserror: () => <SSError />,
}


import { useMemo, useState } from 'react'
import { useLang } from '../i18n'
import Plot, { fmtNum, type Marker, type Series } from '../components/plot/Plot'
import { Segmented, Info } from '../components/ui/controls'
import { M } from '../components/ui/Math'
import Icon from '../components/ui/Icon'
import type { PlantDef, Params } from '../lib/sim/types'
import { analyzeLoop, runScenario, controlledIndex, linearize, lqrGain, type ControllerConfig } from '../lib/sim/engine'
import { stepInfo, bode, autoFreqRange, margins, rootLocus, poleDamping } from '../lib/control/analysis'
import { poles, zerosOf, step, tfTex, withPade, type TF } from '../lib/control/tf'
import { pidTF } from '../lib/control/controllers'
import { fmtC, type C } from '../lib/control/complex'

type Tab = 'step' | 'locus' | 'bode' | 'pz' | 'model'

export function useAnalysis(plant: PlantDef, params: Params, sp: number, cfg: ControllerConfig) {
  return useMemo(() => {
    const mode = cfg.mode
    const idx = controlledIndex(plant, mode)
    const spEff = plant.fixedSetpoint?.[mode] ?? sp
    let loop = null as ReturnType<typeof analyzeLoop> | null
    let error: string | null = null
    try {
      loop = analyzeLoop(plant, params, spEff, cfg)
    } catch (e) {
      error = String(e)
    }
    // nonlinear step experiment from the initial operating point
    const isPend = plant.id === 'pendulum' && mode !== 'lqr'
    const y0 = isPend ? 0 : plant.setpoint.init
    const T = plant.window
    const log = runScenario(plant, params, cfg, {
      sp: spEff,
      y0,
      x0: isPend ? [0, 0, 5 / 57.2958, 0] : undefined,
      T,
    })
    const y = log.y[idx]
    const info = stepInfo(log.t, y, { ref: spEff, y0: y[0] })
    // linear prediction (closed loop for pid/lqr)
    let lin: { t: number[]; y: number[] } | null = null
    if (loop?.T && (mode === 'pid' || mode === 'lqr')) {
      try {
        const amp = isPend ? 0 : spEff - y[0]
        const r = step(loop.T, T, 500, amp)
        if (isPend) lin = null
        else lin = { t: r.t, y: r.y.map((v) => v + y[0]) }
      } catch {
        lin = null
      }
    }
    const mg = loop && mode === 'pid' ? margins(loop.L) : null
    const clPoles = loop?.T ? poles(loop.T) : []
    const stable = clPoles.length ? clPoles.every((p) => p.re < -1e-9) : null
    return { loop, error, log, idx, info, lin, mg, clPoles, stable, spEff, umax: Math.max(...log.u.map(Math.abs)) }
  }, [plant, params, sp, cfg])
}

export type AnalysisResult = ReturnType<typeof useAnalysis>

export default function AnalysisPanel({ plant, params, cfg, a, onScaleGains }: { plant: PlantDef; params: Params; cfg: ControllerConfig; a: AnalysisResult; onScaleGains: (k: number) => void }) {
  const { t, lang } = useLang()
  const [tab, setTab] = useState<Tab>('step')
  const isPID = cfg.mode === 'pid'
  const isLQR = cfg.mode === 'lqr'
  const out = plant.outputs[a.idx]

  const tabs: { value: Tab; label: string }[] = [
    { value: 'step', label: t({ id: 'Respons step', en: 'Step response' }) },
    { value: 'locus', label: 'Root locus' },
    { value: 'bode', label: 'Bode' },
    { value: 'pz', label: t({ id: 'Pole–zero', en: 'Pole–zero' }) },
    { value: 'model', label: t({ id: 'Model', en: 'Model' }) },
  ]

  return (
    <section className="card tr-analysis" aria-label="analysis">
      <div className="tr-card-head">
        <div>
          <h3 className="tr-h">
            <Icon name="chart" size={16} /> {t({ id: 'Analisis instan', en: 'Instant analysis' })}
          </h3>
          <p className="tr-sub">{t({ id: 'Dihitung ulang setiap kali Anda menggeser parameter — tanpa menunggu simulasi.', en: 'Recomputed every time you move a parameter — no need to wait for the simulation.' })}</p>
        </div>
        <Segmented value={tab} onChange={setTab} options={tabs} ariaLabel="analysis view" />
      </div>
      <div className="tr-card-body">
        {tab === 'step' && <StepView plant={plant} a={a} cfg={cfg} />}
        {tab === 'locus' && (isPID ? <LocusView a={a} onScaleGains={onScaleGains} cfg={cfg} /> : <NotFor what={isLQR ? 'lqr' : 'open'} />)}
        {tab === 'bode' && (isPID ? <BodeView a={a} /> : <NotFor what={isLQR ? 'lqr' : 'open'} />)}
        {tab === 'pz' && <PZView a={a} />}
        {tab === 'model' && <ModelView plant={plant} params={params} cfg={cfg} a={a} />}
      </div>
      <span className="sr-only">{out.unit}</span>
      <span hidden>{lang}</span>
    </section>
  )
}

function NotFor({ what }: { what: 'lqr' | 'open' }) {
  const { t } = useLang()
  return (
    <div className="tr-empty">
      <Icon name="info" size={20} />
      <p>
        {what === 'lqr'
          ? t({
              id: 'Root locus dan Bode adalah alat untuk satu gain pada loop SISO. Pada LQR, seluruh state diumpanbalikkan sekaligus — lihat tab Pole–zero untuk kutub loop tertutup A − BK.',
              en: 'Root locus and Bode are tools for a single gain in a SISO loop. With LQR, all states are fed back at once — see the Pole–zero tab for the closed-loop poles of A − BK.',
            })
          : t({
              id: 'Pilih mode PID untuk melihat analisis loop. Pada mode manual/on-off, ditampilkan model plant di tab Model dan Pole–zero.',
              en: 'Choose PID mode to see loop analysis. In manual/on-off mode, the plant model is shown in the Model and Pole–zero tabs.',
            })}
      </p>
    </div>
  )
}

export function Metrics({ a, plant, cfg }: { a: AnalysisResult; plant: PlantDef; cfg: ControllerConfig }) {
  const { t } = useLang()
  const out = plant.outputs[a.idx]
  const ess = Math.abs(a.log.y[a.idx][a.log.y[a.idx].length - 1] - a.spEff)
  const items: { k: string; v: string; info: string; tone?: 'ok' | 'warn' | 'danger' }[] = [
    {
      k: t({ id: 'Waktu naik', en: 'Rise time' }),
      v: a.info.riseTime === null ? '—' : `${fmtNum(a.info.riseTime)} s`,
      info: t({ id: 'Waktu dari 10% ke 90% perubahan. Ukuran kecepatan respons.', en: 'Time from 10% to 90% of the change. A measure of speed.' }),
    },
    {
      k: 'Overshoot',
      v: `${a.info.overshoot.toFixed(1)}%`,
      info: t({ id: 'Seberapa jauh keluaran melewati setpoint, dalam % dari besar perubahan.', en: 'How far the output passes the setpoint, as % of the change.' }),
      tone: a.info.overshoot > 20 ? 'warn' : undefined,
    },
    {
      k: t({ id: 'Waktu tunak 2%', en: 'Settling 2%' }),
      v: a.info.settlingTime === null ? t({ id: 'belum tunak', en: 'not settled' }) : `${fmtNum(a.info.settlingTime)} s`,
      info: t({ id: 'Waktu sampai keluaran masuk dan tetap di pita ±2% sekitar setpoint.', en: 'Time until the output enters and stays within ±2% of the setpoint.' }),
      tone: a.info.settlingTime === null ? 'warn' : undefined,
    },
    {
      k: t({ id: 'Galat tunak', en: 'SS error' }),
      v: `${fmtNum(ess)} ${out.unit}`,
      info: t({ id: 'Selisih setpoint dan keluaran di akhir percobaan.', en: 'Difference between setpoint and output at the end of the experiment.' }),
    },
    {
      k: t({ id: 'Usaha maks |u|', en: 'Peak effort |u|' }),
      v: `${fmtNum(a.umax)} ${plant.input.unit}`,
      info: t({ id: 'Nilai sinyal kendali terbesar. Jika menyentuh batas aktuator, terjadi saturasi.', en: 'The largest control signal. If it touches the actuator limit, it saturates.' }),
      tone: a.umax >= Math.max(Math.abs(plant.input.max), Math.abs(plant.input.min)) - 1e-9 ? 'warn' : undefined,
    },
  ]
  if (cfg.mode === 'pid' && a.mg) {
    items.push({
      k: t({ id: 'Margin fasa', en: 'Phase margin' }),
      v: a.mg.pm === null ? '∞' : `${a.mg.pm.toFixed(0)}°`,
      info: t({ id: 'Tambahan tunda fasa yang masih bisa ditoleransi sebelum tidak stabil. Target umum: 45°–60°.', en: 'Extra phase lag tolerated before instability. Common target: 45°–60°.' }),
      tone: a.mg.pm !== null && a.mg.pm < 30 ? (a.mg.pm < 0 ? 'danger' : 'warn') : undefined,
    })
    items.push({
      k: t({ id: 'Margin penguatan', en: 'Gain margin' }),
      v: a.mg.gm === null ? '∞' : `${a.mg.gm.toFixed(1)} dB`,
      info: t({ id: 'Berapa kali gain loop boleh dinaikkan sebelum tidak stabil. Target umum: > 6 dB.', en: 'How much the loop gain may grow before instability. Common target: > 6 dB.' }),
      tone: a.mg.gm !== null && a.mg.gm < 6 ? (a.mg.gm < 0 ? 'danger' : 'warn') : undefined,
    })
  }
  return (
    <div className="tr-metrics">
      {a.stable !== null && (
        <div className={`tr-metric tr-stab ${a.stable ? 'ok' : 'danger'}`}>
          <span className="k">{t({ id: 'Kestabilan (linear)', en: 'Stability (linear)' })}</span>
          <span className="v">
            <Icon name={a.stable ? 'check' : 'alert'} size={14} /> {a.stable ? t({ id: 'Stabil', en: 'Stable' }) : t({ id: 'Tidak stabil', en: 'Unstable' })}
          </span>
        </div>
      )}
      {items.map((m) => (
        <div key={m.k} className={`tr-metric ${m.tone ?? ''}`}>
          <span className="k">
            {m.k} <Info>{m.info}</Info>
          </span>
          <span className="v tnum">{m.v}</span>
        </div>
      ))}
    </div>
  )
}

function StepView({ plant, a, cfg }: { plant: PlantDef; a: AnalysisResult; cfg: ControllerConfig }) {
  const { t } = useLang()
  const out = plant.outputs[a.idx]
  const y = a.log.y[a.idx]
  const series: Series[] = [{ x: a.log.t, y: a.log.sp, color: 'sp', label: 'Setpoint r', dash: [5, 4], width: 1.5, unit: out.unit }]
  if (a.lin) series.push({ x: a.lin.t, y: a.lin.y, color: 's3', label: t({ id: 'Prediksi model linear', en: 'Linear model prediction' }), dash: [2, 3], width: 2, unit: out.unit })
  series.push({ x: a.log.t, y, color: 's1', label: t({ id: 'Simulasi nonlinear', en: 'Nonlinear simulation' }), unit: out.unit })
  const span = Math.abs(a.spEff - y[0])
  const bands = span > 1e-9 ? [{ axis: 'y' as const, from: a.spEff - 0.02 * span, to: a.spEff + 0.02 * span, color: 'ok', alpha: 0.12 }] : []
  const markers: Marker[] = []
  if (a.info.overshoot > 0.5) markers.push({ x: a.info.peakTime, y: a.info.peak, shape: 'dot', color: 's1', label: `${a.info.overshoot.toFixed(1)}%` })
  const lines = a.info.settlingTime !== null && a.info.settlingTime > 0 ? [{ axis: 'x' as const, value: a.info.settlingTime, color: 'ok', label: 'tₛ' }] : []
  return (
    <div className="tr-step">
      <Plot
        series={series}
        bands={bands}
        markers={markers}
        lines={lines}
        height={240}
        xUnit="s"
        xLabel={t({ id: 'waktu (s)', en: 'time (s)' })}
        yLabel={`${t(out.label)} (${out.unit})`}
        ariaLabel="step response"
      />
      <Plot
        series={[{ x: a.log.t, y: a.log.u, color: 's2', label: t(plant.input.label), unit: plant.input.unit, step: true }]}
        height={110}
        xUnit="s"
        lines={[
          { axis: 'y', value: plant.input.max, color: 'danger', dash: [2, 3] },
          { axis: 'y', value: plant.input.min, color: 'danger', dash: [2, 3] },
        ]}
        yLabel={plant.input.unit}
        title={<span>{t(plant.input.label)} u(t)</span>}
      />
      <Metrics a={a} plant={plant} cfg={cfg} />
      <p className="tr-note">
        <Icon name="bulb" size={14} />
        {t({
          id: 'Pita hijau = ±2% di sekitar setpoint. Bila garis hijau putus-putus (model linear) jauh dari biru (nonlinear), berarti saturasi atau nonlinearitas berperan besar.',
          en: 'Green band = ±2% around the setpoint. If the dashed green line (linear model) differs a lot from blue (nonlinear), saturation or nonlinearity matters.',
        })}
      </p>
    </div>
  )
}

function LocusView({ a, onScaleGains, cfg }: { a: AnalysisResult; onScaleGains: (k: number) => void; cfg: ControllerConfig }) {
  const { t } = useLang()
  const [pick, setPick] = useState<{ k: number; p: C } | null>(null)
  const rl = useMemo(() => (a.loop ? rootLocus(a.loop.L, 1e-3, 1e3, 220) : null), [a.loop])
  if (!rl || !a.loop) return null
  // view window: around poles/zeros with margin
  const pts = [...rl.openPoles, ...rl.openZeros, ...a.clPoles].filter((p) => isFinite(p.re))
  const ext = Math.max(1, ...pts.map((p) => Math.max(Math.abs(p.re), Math.abs(p.im)))) * 1.4
  const xDomain: [number, number] = [-ext, ext * 0.35]
  const yDomain: [number, number] = [-ext * 0.75, ext * 0.75]
  const series: Series[] = rl.branches.map((b, i) => ({
    x: b.map((z) => z.re),
    y: b.map((z) => z.im),
    color: 's1',
    width: 1.75,
    quiet: true,
    label: i === 0 ? 'locus' : undefined,
  }))
  const markers: Marker[] = [
    ...rl.openPoles.map((p) => ({ x: p.re, y: p.im, shape: 'x' as const, color: 'text-2', size: 5 })),
    ...rl.openZeros.map((p) => ({ x: p.re, y: p.im, shape: 'o' as const, color: 'text-2', size: 5 })),
    ...a.clPoles.map((p) => ({ x: p.re, y: p.im, shape: 'diamond' as const, color: 's2', size: 5 })),
  ]
  if (pick) markers.push({ x: pick.p.re, y: pick.p.im, shape: 'dot', color: 's7', size: 6, label: `k=${fmtNum(pick.k)}` })
  const onPointer = (e: { x: number; y: number; type: string }) => {
    if (e.type === 'up') return
    let best = { d: Infinity, k: 1, p: { re: 0, im: 0 } as C }
    rl.branches.forEach((b) =>
      b.forEach((z, i) => {
        const d = Math.hypot(z.re - e.x, z.im - e.y)
        if (d < best.d && rl.k[i] > 0) best = { d, k: rl.k[i], p: z }
      }),
    )
    if (best.d < ext * 0.15) setPick({ k: best.k, p: best.p })
  }
  const pd = pick ? poleDamping(pick.p) : null
  return (
    <div>
      <div className="tr-legend-row">
        <span><i className="lg-x">×</i> {t({ id: 'kutub loop terbuka', en: 'open-loop poles' })}</span>
        <span><i className="lg-o">○</i> {t({ id: 'zero loop terbuka', en: 'open-loop zeros' })}</span>
        <span><i className="lg-d">◆</i> {t({ id: 'kutub loop tertutup saat ini', en: 'current closed-loop poles' })}</span>
        <span><i className="lg-line" /> {t({ id: 'jejak kutub saat gain dikali k', en: 'pole paths as gain is scaled by k' })}</span>
      </div>
      <Plot series={series} markers={markers} xDomain={xDomain} yDomain={yDomain} equal height={320} originAxes rhp tooltip={false} onPointer={onPointer} xLabel="Re(s)" yLabel="Im(s)" ariaLabel="root locus" />
      <div className="tr-pick">
        {pick && pd ? (
          <>
            <span className="tnum">
              k = <b>{fmtNum(pick.k)}</b> · s = {fmtC(pick.p, 2)} · ζ = {pd.zeta.toFixed(2)} · ωₙ = {fmtNum(pd.wn)} rad/s
            </span>
            <button className="btn btn-sm btn-primary" onClick={() => { onScaleGains(pick.k); setPick(null) }}>
              {t({ id: 'Terapkan: kalikan Kp, Ki, Kd dengan k', en: 'Apply: multiply Kp, Ki, Kd by k' })}
            </button>
          </>
        ) : (
          <span className="subtle">
            <Icon name="cursor" size={14} /> {t({ id: 'Ketuk/klik di dekat jejak untuk memilih titik kerja baru.', en: 'Tap/click near a path to pick a new operating point.' })}
          </span>
        )}
      </div>
      <p className="tr-note">
        <Icon name="bulb" size={14} />
        {t({
          id: `Root locus di sini memvariasikan seluruh gain PID secara proporsional: C(s) = k·(Kp + Ki/s + Kd·s). Gain saat ini Kp=${fmtNum(cfg.pid.kp)}, Ki=${fmtNum(cfg.pid.ki)}, Kd=${fmtNum(cfg.pid.kd)} berarti k = 1. Daerah merah = setengah bidang kanan (tidak stabil).`,
          en: `This root locus scales all PID gains proportionally: C(s) = k·(Kp + Ki/s + Kd·s). The current gains Kp=${fmtNum(cfg.pid.kp)}, Ki=${fmtNum(cfg.pid.ki)}, Kd=${fmtNum(cfg.pid.kd)} correspond to k = 1. Red region = right half-plane (unstable).`,
        })}
        {a.loop.G.delay ? t({ id: ' Waktu tunda didekati dengan Padé orde 2.', en: ' Dead time is approximated by a 2nd-order Padé.' }) : ''}
      </p>
    </div>
  )
}

function BodeView({ a }: { a: AnalysisResult }) {
  const { t } = useLang()
  const L = a.loop!.L
  const [lo, hi] = autoFreqRange(L)
  const b = useMemo(() => bode(L, lo, hi, 500), [L, lo, hi])
  const mg = a.mg
  const magLines = [{ axis: 'y' as const, value: 0, color: 'axis', dash: [] as number[] }]
  const phLines = [{ axis: 'y' as const, value: -180, color: 'danger', dash: [4, 3], label: '−180°' }]
  const vMag = mg?.wcg ? [{ axis: 'x' as const, value: mg.wcg, color: 's3', dash: [3, 3], label: `ωgc` }] : []
  const vPh = mg?.wcp ? [{ axis: 'x' as const, value: mg.wcp, color: 's7', dash: [3, 3], label: `ωpc` }] : []
  return (
    <div className="tr-bode">
      <Plot
        series={[{ x: b.w, y: b.mag, color: 's1', label: '|L(jω)|', unit: 'dB' }]}
        lines={[...magLines, ...vMag, ...vPh]}
        xLog
        height={170}
        xUnit="rad/s"
        yLabel="dB"
        title={<span>{t({ id: 'Magnitudo loop terbuka L = C·G', en: 'Open-loop magnitude L = C·G' })}</span>}
      />
      <Plot
        series={[{ x: b.w, y: b.phase, color: 's2', label: '∠L(jω)', unit: '°' }]}
        lines={[...phLines, ...vMag, ...vPh]}
        xLog
        height={170}
        xUnit="rad/s"
        yLabel="°"
        xLabel="ω (rad/s)"
        title={<span>{t({ id: 'Fasa', en: 'Phase' })}</span>}
      />
      <div className="tr-margins">
        <div>
          <span className="k">{t({ id: 'Margin fasa', en: 'Phase margin' })}</span>
          <b className="tnum">{mg?.pm == null ? '∞' : `${mg.pm.toFixed(1)}°`}</b>
          <span className="subtle">{mg?.wcg ? `@ ${fmtNum(mg.wcg)} rad/s` : ''}</span>
        </div>
        <div>
          <span className="k">{t({ id: 'Margin penguatan', en: 'Gain margin' })}</span>
          <b className="tnum">{mg?.gm == null ? '∞' : `${mg.gm.toFixed(1)} dB`}</b>
          <span className="subtle">{mg?.wcp ? `@ ${fmtNum(mg.wcp)} rad/s` : ''}</span>
        </div>
      </div>
      <p className="tr-note">
        <Icon name="bulb" size={14} />
        {t({
          id: 'Margin fasa dibaca di frekuensi crossover penguatan ωgc (|L| = 0 dB): jarak fasa ke −180°. Margin penguatan dibaca di ωpc (∠L = −180°): jarak magnitudo ke 0 dB.',
          en: 'Phase margin is read at the gain crossover ωgc (|L| = 0 dB): the distance of the phase to −180°. Gain margin is read at ωpc (∠L = −180°): the distance of the magnitude to 0 dB.',
        })}
      </p>
    </div>
  )
}

function PZView({ a }: { a: AnalysisResult }) {
  const { t } = useLang()
  const G = a.loop?.G
  const T = a.loop?.T
  const gp = G ? poles(withPade(G, 2)) : []
  const cl = T ? poles(T) : []
  const cz = T ? zerosOf(T) : []
  const pts = [...gp, ...cl, ...cz]
  const ext = Math.max(1, ...pts.map((p) => Math.max(Math.abs(p.re), Math.abs(p.im)))) * 1.3
  const markers: Marker[] = [
    ...gp.map((p) => ({ x: p.re, y: p.im, shape: 'x' as const, color: 'text-3', size: 5 })),
    ...cz.map((p) => ({ x: p.re, y: p.im, shape: 'o' as const, color: 's2', size: 5 })),
    ...cl.map((p) => ({ x: p.re, y: p.im, shape: 'diamond' as const, color: 's2', size: 5 })),
  ]
  // damping-ratio guide rays
  const rays: Series[] = [0.2, 0.5, 0.707].map((z) => {
    const th = Math.acos(z)
    const R = ext * 2
    return { x: [0, -R * Math.cos(th), 0, -R * Math.cos(th)], y: [0, R * Math.sin(th), 0, -R * Math.sin(th)], color: 'grid', width: 1, quiet: true, dash: [3, 4] }
  })
  return (
    <div className="tr-pz">
      <div className="tr-legend-row">
        <span><i className="lg-x subtle">×</i> {t({ id: 'kutub plant', en: 'plant poles' })}</span>
        <span><i className="lg-d">◆</i> {t({ id: 'kutub loop tertutup', en: 'closed-loop poles' })}</span>
        <span><i className="lg-o" style={{ color: 'var(--s2)' }}>○</i> {t({ id: 'zero loop tertutup', en: 'closed-loop zeros' })}</span>
        <span className="subtle">{t({ id: 'garis tipis: ζ = 0,2 · 0,5 · 0,707', en: 'thin rays: ζ = 0.2 · 0.5 · 0.707' })}</span>
      </div>
      <Plot series={rays} markers={markers} xDomain={[-ext, ext * 0.4]} yDomain={[-ext * 0.7, ext * 0.7]} equal height={300} originAxes rhp tooltip={false} xLabel="Re(s)" yLabel="Im(s)" ariaLabel="pole zero map" />
      <div className="tr-table-wrap">
        <table className="tr-table">
          <thead>
            <tr>
              <th>{t({ id: 'Kutub loop tertutup', en: 'Closed-loop pole' })}</th>
              <th>ζ</th>
              <th>ωₙ (rad/s)</th>
              <th>τ = 1/|σ| (s)</th>
            </tr>
          </thead>
          <tbody>
            {(cl.length ? cl : gp).filter((p) => p.im >= -1e-9).slice(0, 8).map((p, i) => {
              const d = poleDamping(p)
              return (
                <tr key={i} className={p.re >= 0 ? 'bad' : ''}>
                  <td className="mono">{fmtC(p, 3)}</td>
                  <td className="tnum">{d.zeta.toFixed(3)}</td>
                  <td className="tnum">{fmtNum(d.wn)}</td>
                  <td className="tnum">{p.re < 0 ? fmtNum(-1 / p.re) : '∞'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!cl.length && <p className="tr-note">{t({ id: 'Tanpa umpan balik: yang ditampilkan adalah kutub plant (linearisasi di titik kerja).', en: 'No feedback: plant poles are shown (linearised at the operating point).' })}</p>}
    </div>
  )
}

function ModelView({ plant, params, cfg, a }: { plant: PlantDef; params: Params; cfg: ControllerConfig; a: AnalysisResult }) {
  const { t } = useLang()
  const G = a.loop?.G
  const C: TF | null = cfg.mode === 'pid' ? pidTF(cfg.pid) : null
  let K: number[] | null = null
  let ss = null as ReturnType<typeof linearize> | null
  try {
    ss = linearize(plant, params, a.spEff, cfg.mode === 'lqr' ? 'lqr' : 'pid')
    if (cfg.mode === 'lqr') K = lqrGain(plant, params, a.spEff, cfg)
  } catch {
    /* ignore */
  }
  const matTex = (A: number[][]) => `\\begin{bmatrix}${A.map((r) => r.map((v) => fmtNum(Math.abs(v) < 1e-10 ? 0 : v)).join(' & ')).join('\\\\')}\\end{bmatrix}`
  return (
    <div className="tr-model">
      <h4>{t({ id: 'Persamaan fisika (nonlinear)', en: 'Physical equations (nonlinear)' })}</h4>
      <M display>{plant.equation}</M>
      {G && (
        <>
          <h4>
            {t({ id: 'Fungsi alih hasil linearisasi di titik kerja', en: 'Transfer function linearised at the operating point' })} ({fmtNum(a.spEff)} {plant.outputs[a.idx].unit})
          </h4>
          <M display>{`G(s) = \\frac{${plant.outputs[a.idx].unit === '°' ? '\\Theta' : 'Y'}(s)}{U(s)} = ${tfTex(G)}`}</M>
        </>
      )}
      {C && (
        <>
          <h4>{t({ id: 'Pengendali PID (dengan filter turunan)', en: 'PID controller (with derivative filter)' })}</h4>
          <M display>{`C(s) = K_p + \\frac{K_i}{s} + \\frac{K_d s}{T_f s + 1} = ${tfTex(C)}`}</M>
        </>
      )}
      {ss && (
        <>
          <h4>{t({ id: 'Model ruang keadaan', en: 'State-space model' })}</h4>
          <M display>{`\\dot{x} = ${matTex(ss.A)}x + ${matTex(ss.B)}u,\\quad x = \\begin{bmatrix}${plant.stateLabels.map((s) => s.replace('θ̇', '\\dot\\theta').replace('ṙ', '\\dot r').replace('ẋ', '\\dot x').replace('θ', '\\theta').replace('ω', '\\omega')).join('\\\\')}\\end{bmatrix}`}</M>
        </>
      )}
      {K && (
        <>
          <h4>{t({ id: 'Gain LQR (diskrit, Ts = ', en: 'LQR gain (discrete, Ts = ' })}{plant.Ts * 1000} ms)</h4>
          <M display>{`K = \\begin{bmatrix}${K.map((v) => fmtNum(v)).join(' & ')}\\end{bmatrix},\\qquad u = u_{ref} - K\\,(x - x_{ref})`}</M>
        </>
      )}
    </div>
  )
}

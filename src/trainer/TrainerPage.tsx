import { useEffect, useMemo, useState, useDeferredValue } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLang } from '../i18n'
import { plants, plantById, defaultParams } from '../lib/sim/plants'
import type { PlantDef, Params } from '../lib/sim/types'
import { defaultConfig, controlledIndex, lqrGain, runScenario, type ControllerConfig, type SimLog } from '../lib/sim/engine'
import { useSimulation } from './useSimulation'
import Plot, { fmtNum } from '../components/plot/Plot'
import { animFor } from '../components/anim/PlantAnim'
import Icon from '../components/ui/Icon'
import { Segmented } from '../components/ui/controls'
import ControlPanel from './ControlPanel'
import AnalysisPanel, { useAnalysis } from './AnalysisPanel'
import { missions, evaluate, criterionLabel, type Mission } from './missions'
import { progress, useProgress } from '../store/progress'
import './trainer.css'
import { Stars } from './Stars'
export { Stars }

const plantIcon: Record<string, string> = {
  'motor-speed': 'speed',
  'motor-position': 'gauge',
  'mass-spring': 'wave',
  'tank-level': 'layers',
  oven: 'zap',
  'ball-beam': 'activity',
  pendulum: 'target',
}

export default function TrainerPage() {
  const { plantId = 'motor-speed' } = useParams()
  const [search] = useSearchParams()
  const missionId = search.get('mission')
  const mission = missions.find((m) => m.id === missionId && m.plant === plantId) ?? null
  const plant = plantById(plantId)
  return <Workspace key={plant.id + (mission?.id ?? '')} plant={plant} mission={mission} />
}

function PlantPicker({ current, mission }: { current: string; mission: Mission | null }) {
  const { t } = useLang()
  const nav = useNavigate()
  return (
    <nav className="tr-plants" aria-label="plant">
      {plants.map((p) => (
        <button key={p.id} className={`tr-plant ${p.id === current ? 'active' : ''}`} aria-current={p.id === current} onClick={() => nav(`/trainer/${p.id}${mission ? '' : ''}`)}>
          <span className={`tr-plant-ic cat-${p.category}`}>
            <Icon name={plantIcon[p.id]} size={16} />
          </span>
          <span className="tr-plant-name">{t(p.short)}</span>
        </button>
      ))}
    </nav>
  )
}

function Workspace({ plant, mission }: { plant: PlantDef; mission: Mission | null }) {
  const { t, lang } = useLang()
  const nav = useNavigate()
  const [params, setParams] = useState<Params>(() => defaultParams(plant))
  const [cfg, setCfg] = useState<ControllerConfig>(() => {
    const c = defaultConfig(plant)
    if (!mission) return c
    const knobs = mission.knobs
    const pid = { ...c.pid }
    // missions start from a deliberately weak tuning so the learner does the work
    pid.kp = c.pid.kp * 0.25
    pid.ki = knobs && !knobs.includes('ki') ? 0 : c.pid.ki * 0.2
    pid.kd = knobs && !knobs.includes('kd') ? 0 : c.pid.kd * 0.2
    return { ...c, mode: mission.mode, pid, lqrWeights: c.lqrWeights.map((w) => w * 0.05) }
  })
  const [sp, setSp] = useState(mission ? mission.scenario.sp : plant.setpoint.default)
  const [d, setD] = useState(0)
  const [noise, setNoise] = useState(0)
  const [speed, setSpeed] = useState(plant.timeScale)
  const [resetKey, setResetKey] = useState(0)
  const [view, setView] = useState<'sandbox' | 'mission'>(mission ? 'mission' : 'sandbox')
  const [showGuide, setShowGuide] = useState(() => !localStorage.getItem('kl-trainer-guide'))

  const simCtl = useSimulation({ plant, params, cfg, sp, d, noise, speed, resetKey })
  const { sim, running, setRunning } = simCtl

  // analysis on deferred values keeps sliders responsive
  const dCfg = useDeferredValue(cfg)
  const dParams = useDeferredValue(params)
  const dSp = useDeferredValue(sp)
  const analysis = useAnalysis(plant, dParams, dSp, dCfg)
  const lqrK = useMemo(() => {
    if (cfg.mode !== 'lqr') return null
    try {
      return lqrGain(plant, dParams, plant.fixedSetpoint?.lqr ?? dSp, dCfg)
    } catch {
      return null
    }
  }, [plant, dParams, dSp, dCfg, cfg.mode])

  const idx = controlledIndex(plant, cfg.mode)
  const out = plant.outputs[idx]
  const log = sim.log
  const tNow = sim.t
  const win = plant.window
  const x0 = Math.max(0, tNow - win)
  const xDomain: [number, number] = [x0, Math.max(win, tNow)]
  const yNow = sim.measure(idx)
  const rNow = sim.effectiveSetpoint()
  const Anim = animFor[plant.id]

  const speeds = plant.timeScale >= 5 ? [1, 5, 10, 20, 50] : [0.25, 0.5, 1, 2]
  const fmtSpeed = (s: number) => `${s}×`

  return (
    <div className="trainer-page">
      <div className="container tr-top">
        <div className="tr-title-row">
          <div>
            <div className="eyebrow">E-Trainer</div>
            <h1 className="tr-title">{t(plant.name)}</h1>
          </div>
          <div className="tr-title-actions">
            <Segmented
              value={view}
              onChange={(v) => {
                setView(v)
                if (v === 'sandbox' && mission) nav(`/trainer/${plant.id}`)
              }}
              options={[
                { value: 'sandbox', label: <><Icon name="sliders" size={15} /> Sandbox</> },
                { value: 'mission', label: <><Icon name="flag" size={15} /> {t({ id: 'Misi', en: 'Missions' })}</> },
              ]}
            />
            <button className="btn btn-sm btn-ghost" onClick={() => setShowGuide(true)} aria-label={t({ id: 'Panduan', en: 'Guide' })} title={t({ id: 'Panduan', en: 'Guide' })}>
              <Icon name="info" size={16} />
            </button>
          </div>
        </div>
        <PlantPicker current={plant.id} mission={mission} />
        {showGuide && (
          <div className="tr-guide fade-up" role="note">
            <ol>
              <li>
                <b>{t({ id: 'Pilih plant', en: 'Pick a plant' })}</b> — {t({ id: 'sistem fisik yang ingin dikendalikan.', en: 'the physical system to control.' })}
              </li>
              <li>
                <b>{t({ id: 'Tekan ▶ Jalankan', en: 'Press ▶ Run' })}</b> — {t({ id: 'lalu geser setpoint atau beri gangguan.', en: 'then move the setpoint or apply a disturbance.' })}
              </li>
              <li>
                <b>{t({ id: 'Atur gain', en: 'Tune the gains' })}</b> — {t({ id: 'panel Analisis instan langsung menunjukkan akibatnya.', en: 'the Instant analysis panel shows the effect immediately.' })}
              </li>
            </ol>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                setShowGuide(false)
                localStorage.setItem('kl-trainer-guide', '1')
              }}
            >
              {t({ id: 'Mengerti', en: 'Got it' })}
            </button>
          </div>
        )}
      </div>

      <div className="container tr-grid">
        <div className="tr-main">
          {view === 'mission' && <MissionPanel plant={plant} mission={mission} cfg={cfg} params={params} />}

          <section className="card tr-live">
            <div className="tr-anim">
              <Anim x={sim.x} u={sim.u} sp={rNow} d={sim.d} p={params} t={tNow} mode={cfg.mode} umin={plant.input.min} umax={plant.input.max} lang={lang} />
              {simCtl.lastEvent && (
                <div key={simCtl.lastEvent.key} className="tr-toast fade-up" role="status">
                  <Icon name="alert" size={14} /> {t(simCtl.lastEvent.msg)}
                </div>
              )}
            </div>
            <div className="tr-readouts">
              <Readout k="r" v={rNow} unit={out.unit} cls="sp" label={t({ id: 'setpoint', en: 'setpoint' })} />
              <Readout k="y" v={yNow} unit={out.unit} cls="s1" label={t(out.label)} />
              <Readout k="e" v={rNow - yNow} unit={out.unit} cls="" label={t({ id: 'galat', en: 'error' })} />
              <Readout k="u" v={sim.lastU} unit={plant.input.unit} cls="s2" label={t(plant.input.label)} />
            </div>
            <div className="tr-runbar">
              <button className={`btn ${running ? '' : 'btn-primary'} tr-play`} onClick={() => setRunning(!running)}>
                <Icon name={running ? 'pause' : 'play'} size={16} /> {running ? t({ id: 'Jeda', en: 'Pause' }) : t({ id: 'Jalankan', en: 'Run' })}
              </button>
              <button className="btn btn-icon" onClick={() => { setRunning(false); setResetKey((k) => k + 1) }} title={t({ id: 'Ulang dari awal', en: 'Restart' })} aria-label={t({ id: 'Ulang dari awal', en: 'Restart' })}>
                <Icon name="reset" size={16} />
              </button>
              <button className="btn" onClick={simCtl.pulse} title={t({ id: 'Beri gangguan sesaat', en: 'Apply a brief disturbance' })}>
                <Icon name="zap" size={16} /> <span className="hide-xs">{t({ id: 'Ganggu', en: 'Disturb' })}</span>
              </button>
              <div className="tr-speed">
                <span className="subtle hide-xs">{t({ id: 'Kecepatan', en: 'Speed' })}</span>
                <Segmented value={String(speed)} onChange={(v) => setSpeed(+v)} options={speeds.map((s) => ({ value: String(s), label: fmtSpeed(s) }))} ariaLabel="speed" />
              </div>
              <span className="tr-clock tnum">t = {fmtNum(tNow)} s</span>
            </div>
            <div className="tr-scope">
              <LivePlots plant={plant} log={log} idx={idx} xDomain={xDomain} />
            </div>
          </section>

          <AnalysisPanel
            plant={plant}
            params={dParams}
            cfg={dCfg}
            a={analysis}
            onScaleGains={(k) => setCfg({ ...cfg, pid: { ...cfg.pid, kp: cfg.pid.kp * k, ki: cfg.pid.ki * k, kd: cfg.pid.kd * k } })}
          />
        </div>

        <div className="tr-side">
          <ControlPanel
            plant={plant}
            cfg={cfg}
            setCfg={setCfg}
            params={params}
            setParams={setParams}
            sp={sp}
            setSp={setSp}
            d={d}
            setD={setD}
            noise={noise}
            setNoise={setNoise}
            knobs={mission?.knobs}
            lockMode={!!mission}
            lqrK={lqrK}
          />
        </div>
      </div>
    </div>
  )
}

function Readout({ k, v, unit, cls, label }: { k: string; v: number; unit: string; cls: string; label: string }) {
  return (
    <div className="tr-readout" title={label}>
      <span className={`tr-ro-k ${cls}`}>{k}</span>
      <span className="tr-ro-v tnum">{fmtNum(v)}</span>
      <span className="tr-ro-u">{unit}</span>
      <span className="tr-ro-l">{label}</span>
    </div>
  )
}

function LivePlots({ plant, log, idx, xDomain }: { plant: PlantDef; log: SimLog; idx: number; xDomain: [number, number] }) {
  const { t } = useLang()
  const out = plant.outputs[idx]
  const others = plant.outputs.map((o, i) => ({ o, i })).filter(({ i }) => i !== idx)
  const hasD = log.d.some((v) => v !== 0)
  return (
    <>
      <Plot
        series={[
          { x: log.t, y: log.sp, color: 'sp', label: 'Setpoint r', dash: [5, 4], width: 1.5, unit: out.unit, step: true },
          { x: log.t, y: log.y[idx] ?? [], color: 's1', label: `${t(out.label)} y`, unit: out.unit },
        ]}
        xDomain={xDomain}
        yInclude={out.range}
        height={200}
        xUnit="s"
        yLabel={out.unit}
        ariaLabel="live output"
      />
      {others.map(({ o, i }) => (
        <Plot key={o.key} series={[{ x: log.t, y: log.y[i] ?? [], color: 's7', label: t(o.label), unit: o.unit }]} xDomain={xDomain} yInclude={o.range} height={110} xUnit="s" yLabel={o.unit} title={t(o.label)} />
      ))}
      <Plot
        series={[{ x: log.t, y: log.u, color: 's2', label: `${t(plant.input.label)} u`, unit: plant.input.unit, step: true }]}
        xDomain={xDomain}
        yInclude={[Math.min(0, plant.input.min), plant.input.max]}
        lines={[
          { axis: 'y', value: plant.input.max, color: 'danger', dash: [2, 3] },
          { axis: 'y', value: plant.input.min, color: 'danger', dash: [2, 3] },
        ]}
        height={110}
        xUnit="s"
        yLabel={plant.input.unit}
        title={<span>{t({ id: 'Sinyal kendali', en: 'Control signal' })} u(t) <span className="subtle">— {t({ id: 'garis merah = batas aktuator', en: 'red lines = actuator limits' })}</span></span>}
      />
      {hasD && <Plot series={[{ x: log.t, y: log.d, color: 's8', label: t(plant.disturbance.label), unit: plant.disturbance.unit, step: true }]} xDomain={xDomain} height={80} xUnit="s" title={t(plant.disturbance.label)} />}
    </>
  )
}

function MissionPanel({ plant, mission, cfg, params }: { plant: PlantDef; mission: Mission | null; cfg: ControllerConfig; params: Params }) {
  const { t } = useLang()
  const nav = useNavigate()
  const prog = useProgress()
  const [result, setResult] = useState<{ log: SimLog; ev: ReturnType<typeof evaluate> } | null>(null)
  useEffect(() => setResult(null), [cfg, params])
  const list = missions.filter((m) => m.plant === plant.id)
  const all = missions

  if (!mission) {
    return (
      <section className="card tr-missions">
        <div className="tr-card-head">
          <div>
            <h3 className="tr-h">
              <Icon name="flag" size={16} /> {t({ id: 'Misi', en: 'Missions' })}
            </h3>
            <p className="tr-sub">{t({ id: 'Tantangan berbintang dengan target terukur. Raih ★ dengan memenuhi target utama, ★★★ dengan target bonus.', en: 'Starred challenges with measurable targets. Earn ★ for the core targets, ★★★ for the bonus ones.' })}</p>
          </div>
        </div>
        <div className="tr-mission-list">
          {(list.length ? list : all).map((m) => (
            <button key={m.id} className="tr-mission-card" onClick={() => nav(`/trainer/${m.plant}?mission=${m.id}`)}>
              <div className="tr-mc-top">
                <span className="badge">{t(plantById(m.plant).short)}</span>
                <Stars n={prog.missions[m.id] ?? 0} />
              </div>
              <b>{t(m.title)}</b>
              <span className="subtle">{'●'.repeat(m.level)}{'○'.repeat(3 - m.level)} {t({ id: 'tingkat', en: 'level' })}</span>
            </button>
          ))}
          {list.length > 0 && list.length < all.length && (
            <p className="field-hint">{t({ id: 'Misi untuk plant lain tersedia saat Anda memilih plant tersebut.', en: 'Missions for other plants appear when you select that plant.' })}</p>
          )}
        </div>
      </section>
    )
  }

  const idx = controlledIndex(plant, mission.mode)
  const out = plant.outputs[idx]
  const runTest = () => {
    const log = runScenario(plant, params, cfg, mission.scenario)
    const ev = evaluate(mission, log, idx)
    setResult({ log, ev })
    if (ev.stars > 0) progress.setMission(mission.id, ev.stars)
  }
  const unitOf = (k: string, output?: number) => {
    if (k === 'overshoot') return '%'
    if (k === 'settling' || k === 'rise') return 's'
    if (k === 'umax') return plant.input.unit
    if (k === 'maxAbsOut' || k === 'finalAbsOut') return plant.outputs[output ?? 0].unit
    return out.unit
  }
  return (
    <section className="card tr-mission">
      <div className="tr-card-head">
        <div>
          <div className="eyebrow">
            <Icon name="flag" size={13} /> {t({ id: 'Misi', en: 'Mission' })} · <Stars n={prog.missions[mission.id] ?? 0} />
          </div>
          <h3 className="tr-h">{t(mission.title)}</h3>
        </div>
        <Link className="btn btn-sm btn-ghost" to={`/trainer/${plant.id}`}>
          <Icon name="x" size={14} /> {t({ id: 'Keluar misi', en: 'Leave mission' })}
        </Link>
      </div>
      <div className="tr-card-body">
        <p>{t(mission.brief)}</p>
        <ul className="tr-criteria">
          {mission.criteria.map((c, i) => {
            const r = result?.ev.results[i]
            const label = c.kind === 'maxAbsOut' || c.kind === 'finalAbsOut' ? `${t(criterionLabel[c.kind])} ${t(plant.outputs[c.output ?? 0].label)}` : t(criterionLabel[c.kind])
            return (
              <li key={i} className={r ? (r.pass ? 'pass' : 'fail') : ''}>
                <span className="tr-crit-ic">{r ? <Icon name={r.pass ? 'check' : 'x'} size={14} /> : <span className="dot" />}</span>
                <span>
                  {c.bonus && <span className="badge badge-accent">bonus</span>} {label} ≤ <b>{c.max} {unitOf(c.kind, c.output)}</b>
                </span>
                {r && <span className="tnum tr-crit-v">{r.value === null ? '—' : `${fmtNum(r.value)} ${unitOf(c.kind, c.output)}`}</span>}
              </li>
            )
          })}
        </ul>
        <div className="tr-mission-actions">
          <button className="btn btn-primary" onClick={runTest}>
            <Icon name="play" size={15} /> {t({ id: 'Uji penalaan saya', en: 'Test my tuning' })}
          </button>
          {mission.knobs && (
            <span className="subtle">
              {t({ id: 'Boleh diubah:', en: 'Allowed:' })} {mission.knobs.map((k) => k.toUpperCase().replace('K', 'K')).join(', ')}
            </span>
          )}
        </div>
        {result && (
          <div className={`tr-result fade-up ${result.ev.complete ? 'ok' : 'bad'}`}>
            <div className="tr-result-head">
              {result.ev.complete ? (
                <>
                  <Stars n={result.ev.stars} big />
                  <b>{result.ev.stars === 3 ? t({ id: 'Sempurna!', en: 'Perfect!' }) : t({ id: 'Misi selesai!', en: 'Mission complete!' })}</b>
                </>
              ) : (
                <b>{t({ id: 'Belum memenuhi target — coba lagi.', en: 'Targets not met yet — try again.' })}</b>
              )}
            </div>
            <Plot
              series={[
                { x: result.log.t, y: result.log.sp, color: 'sp', label: 'r', dash: [5, 4], width: 1.5, step: true, unit: out.unit },
                { x: result.log.t, y: result.log.y[idx], color: 's1', label: t(out.label), unit: out.unit },
              ]}
              bands={[{ axis: 'y', from: mission.scenario.sp - Math.abs(mission.scenario.sp - result.log.y[idx][0]) * 0.02, to: mission.scenario.sp + Math.abs(mission.scenario.sp - result.log.y[idx][0]) * 0.02, color: 'ok', alpha: 0.15 }]}
              lines={mission.scenario.dist ? [{ axis: 'x', value: mission.scenario.dist.t, color: 's8', label: t({ id: 'gangguan', en: 'disturbance' }) }] : []}
              height={180}
              xUnit="s"
            />
            {!result.ev.complete && (
              <details className="tr-hint">
                <summary>
                  <Icon name="bulb" size={14} /> {t({ id: 'Lihat petunjuk', en: 'Show a hint' })}
                </summary>
                <p>{t(mission.hint)}</p>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  )
}


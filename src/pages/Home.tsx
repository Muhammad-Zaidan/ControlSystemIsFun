import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, type L } from '../i18n'
import { levels } from '../content/curriculum'
import { plants, defaultParams, motorSpeed } from '../lib/sim/plants'
import { defaultConfig, type ControllerConfig } from '../lib/sim/engine'
import { useSimulation } from '../trainer/useSimulation'
import { animFor } from '../components/anim/PlantAnim'
import Plot from '../components/plot/Plot'
import Icon from '../components/ui/Icon'
import { Segmented } from '../components/ui/controls'
import { useProgress } from '../store/progress'

type DemoMode = 'onoff' | 'p' | 'pid'

const demoText: Record<DemoMode, L> = {
  onoff: { id: 'On-off: motor dinyalakan penuh lalu dimatikan. Kecepatan terus berayun di sekitar target.', en: 'On-off: full power, then off. The speed keeps swinging around the target.' },
  p: { id: 'P saja: halus, tetapi selalu ada selisih (galat tunak) di bawah target.', en: 'P only: smooth, but it always settles below the target (steady-state error).' },
  pid: { id: 'PI: aksi integral menghapus selisih, keluaran tepat di target.', en: 'PI: integral action removes the offset, the output lands right on target.' },
}

function HeroDemo() {
  const { t, lang } = useLang()
  const plant = motorSpeed
  const params = useMemo(() => defaultParams(plant), [plant])
  const [mode, setMode] = useState<DemoMode>('pid')
  const [sp, setSp] = useState(1000)
  const cfg = useMemo<ControllerConfig>(() => {
    const c = defaultConfig(plant)
    if (mode === 'onoff') return { ...c, mode: 'onoff' }
    if (mode === 'p') return { ...c, pid: { ...c.pid, ki: 0 } }
    return c
  }, [plant, mode])
  const sim = useSimulation({ plant, params, cfg, sp, d: 0, noise: 0, speed: 1, resetKey: 0 })
  const { setRunning } = sim
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!reduce) setRunning(true)
  }, [setRunning])
  useEffect(() => {
    const id = setInterval(() => setSp((s) => (s === 1000 ? 600 : 1000)), 2000)
    return () => clearInterval(id)
  }, [])
  const s = sim.sim
  const log = s.log
  const tNow = s.t
  const xDomain: [number, number] = [Math.max(0, tNow - plant.window), Math.max(plant.window, tNow)]
  const Anim = animFor[plant.id]
  return (
    <div className="card hero-demo" aria-label={t({ id: 'Demo langsung', en: 'Live demo' })}>
      <div className="demo-row">
        <span className="eyebrow">
          <Icon name="activity" size={13} /> {t({ id: 'Simulasi langsung', en: 'Live simulation' })}
        </span>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as DemoMode)}
          options={[
            { value: 'onoff', label: 'On-off' },
            { value: 'p', label: 'P' },
            { value: 'pid', label: 'PI' },
          ]}
          size="sm"
          ariaLabel="controller"
        />
      </div>
      <div className="hero-demo-grid">
        <div className="hero-anim">
          <Anim x={s.x} u={s.u} sp={s.effectiveSetpoint()} d={0} p={params} t={tNow} mode={cfg.mode} umin={plant.input.min} umax={plant.input.max} lang={lang} />
        </div>
        <Plot
          series={[
            { x: log.t, y: log.sp, color: 'sp', label: 'Setpoint', dash: [5, 4], width: 1.5, step: true, unit: 'rpm' },
            { x: log.t, y: log.y[0] ?? [], color: 's1', label: t({ id: 'Kecepatan', en: 'Speed' }), unit: 'rpm' },
          ]}
          xDomain={xDomain}
          yDomain={[0, 1400]}
          height={170}
          xUnit="s"
          yLabel="rpm"
          tooltip={false}
          ariaLabel="speed vs time"
        />
      </div>
      <p className="hero-demo-cap">{t(demoText[mode])}</p>
    </div>
  )
}

const features: { icon: string; title: L; body: L }[] = [
  { icon: 'sliders', title: { id: 'E-Trainer real-time', en: 'Real-time E-Trainer' }, body: { id: '7 plant nonlinear disimulasikan langsung di peramban: animasi, grafik, gangguan, derau, saturasi, dan tunda.', en: '7 nonlinear plants simulated in your browser: animation, plots, disturbances, noise, saturation and delay.' } },
  { icon: 'chart', title: { id: 'Analisis hidup', en: 'Live analysis' }, body: { id: 'Root locus, Bode, peta kutub-nol, dan metrik respons langkah diperbarui setiap kali Anda menggeser penguatan.', en: 'Root locus, Bode, pole-zero map and step metrics update every time you move a gain.' } },
  { icon: 'flag', title: { id: 'Misi berbintang', en: 'Starred missions' }, body: { id: 'Tantangan dengan target terukur (overshoot, waktu turun, galat) dan petunjuk bila Anda buntu.', en: 'Challenges with measurable targets (overshoot, settling time, error) and hints when you get stuck.' } },
  { icon: 'book', title: { id: 'Dari nol', en: 'From zero' }, body: { id: 'Setiap konsep dimulai dari analogi sehari-hari, lalu visual, baru rumus, lalu contoh soal.', en: 'Every concept starts from an everyday analogy, then a visual, then the formula, then a worked example.' } },
  { icon: 'code', title: { id: 'Ke kode', en: 'Into code' }, body: { id: 'Penalaan Anda langsung jadi kode C (mikrokontroler), Structured Text (PLC), atau Python.', en: 'Your tuning becomes C (microcontroller), Structured Text (PLC) or Python code.' } },
  { icon: 'globe', title: { id: 'Dua bahasa, semua layar', en: 'Bilingual, any screen' }, body: { id: 'Bahasa Indonesia & English, mode terang/gelap, dan nyaman di HP.', en: 'Indonesian & English, light/dark mode, and comfortable on a phone.' } },
]

export default function Home() {
  const { t, lang } = useLang()
  const prog = useProgress()
  const liveLessons = levels.flatMap((l) => l.lessons.filter((x) => !('soon' in x)))
  const firstUndone = liveLessons.find((l) => !prog.lessons[l.id]?.done)
  const started = Object.keys(prog.lessons).length > 0
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">{t({ id: 'Belajar sistem kendali, interaktif', en: 'Learn control systems, interactively' })}</div>
            <h1>
              {lang === 'id' ? (
                <>
                  Dari <em>nol</em> sampai mahir sistem kendali.
                </>
              ) : (
                <>
                  Control systems, from <em>zero</em> to expert.
                </>
              )}
            </h1>
            <p className="hero-lead">
              {t({
                id: 'Pahami umpan balik lewat analogi, visual, dan eksperimen. Tala PID, gambar root locus, stabilkan pendulum terbalik, lalu tuangkan ke kode mikrokontroler dan PLC.',
                en: 'Understand feedback through analogies, visuals and experiments. Tune PID, draw root loci, balance an inverted pendulum, then turn it into microcontroller and PLC code.',
              })}
            </p>
            <div className="hero-cta">
              <Link to={started && firstUndone ? `/learn/${firstUndone.id}` : '/learn/l0-1'} className="btn btn-primary btn-lg">
                <Icon name="book" size={18} /> {started ? t({ id: 'Lanjutkan belajar', en: 'Continue learning' }) : t({ id: 'Mulai dari nol', en: 'Start from zero' })}
              </Link>
              <Link to="/trainer" className="btn btn-lg">
                <Icon name="sliders" size={18} /> {t({ id: 'Buka E-Trainer', en: 'Open the E-Trainer' })}
              </Link>
            </div>
            <div className="hero-stats">
              <div>
                <b>12</b>
                <span>level</span>
              </div>
              <div>
                <b>{plants.length}</b>
                <span>{t({ id: 'plant simulasi', en: 'simulated plants' })}</span>
              </div>
              <div>
                <b>{liveLessons.length}</b>
                <span>{t({ id: 'bab interaktif', en: 'interactive lessons' })}</span>
              </div>
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">{t({ id: 'Jalur belajar', en: 'Learning path' })}</div>
            <h2>{t({ id: 'Bertahap, tanpa lompatan', en: 'Step by step, no leaps' })}</h2>
            <p>{t({ id: 'Setiap level dibangun di atas level sebelumnya. Level berwarna sudah tersedia; sisanya menyusul.', en: 'Each level builds on the previous one. Coloured levels are available now; the rest are coming.' })}</p>
          </div>
          <div className="path">
            {levels.map((lv) => {
              const live = lv.lessons.some((l) => !('soon' in l))
              return (
                <div key={lv.id} className="path-item">
                  <div className={`path-node ${live ? 'live' : ''}`}>L{lv.num}</div>
                  <Link to={`/learn#${lv.id}`} className="card path-card" style={{ color: 'inherit', textDecoration: 'none' }}>
                    <h3>
                      {t(lv.title)} {!live && <span className="badge">{t({ id: 'Segera', en: 'Soon' })}</span>}
                    </h3>
                    <p>{t(lv.summary)}</p>
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">E-Trainer</div>
            <h2>{t({ id: 'Laboratorium di dalam peramban', en: 'A lab inside your browser' })}</h2>
            <p>{t({ id: 'Pilih plant, atur pengendali, beri gangguan, dan lihat apa yang terjadi. Tidak perlu perangkat keras.', en: 'Pick a plant, set the controller, inject disturbances and watch what happens. No hardware needed.' })}</p>
          </div>
          <div className="plant-grid">
            {plants.map((p) => {
              const A = animFor[p.id]
              const prm = defaultParams(p)
              const mode = p.modes.includes('pid') ? 'pid' : p.modes[0]
              const eq = p.equilibrium(p.setpoint.default, prm, mode)
              return (
                <Link key={p.id} to={`/trainer/${p.id}`} className="card plant-card">
                  <div className="pc-anim" aria-hidden>
                    <A x={eq.x} u={eq.u} sp={p.setpoint.default} d={0} p={prm} t={0} mode={mode} umin={p.input.min} umax={p.input.max} lang={lang} />
                  </div>
                  <div className="pc-body">
                    <b>{t(p.name)}</b>
                    <span>{p.modes.filter((m) => m !== 'manual').map((m) => (m === 'onoff' ? 'On-off' : m.toUpperCase())).join(' · ')}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">{t({ id: 'Mengapa KendaliLab', en: 'Why KendaliLab' })}</div>
            <h2>{t({ id: 'Dirancang agar tidak membingungkan', en: 'Designed not to confuse' })}</h2>
          </div>
          <div className="features">
            {features.map((f) => (
              <div key={f.icon} className="card feature">
                <div className="feature-ic">
                  <Icon name={f.icon} size={20} />
                </div>
                <h3>{t(f.title)}</h3>
                <p>{t(f.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

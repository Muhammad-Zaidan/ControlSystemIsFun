import { useState } from 'react'
import { useLang } from '../i18n'
import { SliderField, Segmented, Switch } from '../components/ui/controls'
import { M } from '../components/ui/Math'
import Icon from '../components/ui/Icon'
import type { ControllerConfig } from '../lib/sim/engine'
import type { ControllerMode, Params, PlantDef } from '../lib/sim/types'
import { generateCode, type CodeLang } from './codegen'

export type PanelTab = 'control' | 'plant' | 'code'

const modeLabel: Record<ControllerMode, { id: string; en: string }> = {
  manual: { id: 'Manual', en: 'Manual' },
  onoff: { id: 'On-Off', en: 'On-Off' },
  pid: { id: 'PID', en: 'PID' },
  lqr: { id: 'LQR', en: 'LQR' },
}

export default function ControlPanel(props: {
  plant: PlantDef
  cfg: ControllerConfig
  setCfg: (c: ControllerConfig) => void
  params: Params
  setParams: (p: Params) => void
  sp: number
  setSp: (v: number) => void
  d: number
  setD: (v: number) => void
  noise: number
  setNoise: (v: number) => void
  knobs?: ('kp' | 'ki' | 'kd')[]
  lockMode?: boolean
  lqrK: number[] | null
}) {
  const { t, lang } = useLang()
  const { plant, cfg, setCfg } = props
  const [tab, setTab] = useState<PanelTab>('control')
  const [code, setCode] = useState<CodeLang>('c')
  const [copied, setCopied] = useState(false)
  const fixedSp = plant.fixedSetpoint?.[cfg.mode]
  const out = plant.outputs[plant.controlled[cfg.mode] ?? plant.controlled.default]
  const spRange = cfg.mode === 'lqr' && plant.id === 'pendulum' ? plant.setpoint : plant.setpoint
  const allowed = (k: 'kp' | 'ki' | 'kd') => !props.knobs || props.knobs.includes(k)
  const setPid = (k: 'kp' | 'ki' | 'kd', v: number) => setCfg({ ...cfg, pid: { ...cfg.pid, [k]: Math.max(0, v) } })
  const maxGain = (base: number, fallback: number) => (base > 0 ? base * 20 : fallback)

  const codeText = generateCode(plant, cfg, props.lqrK, lang, code)

  return (
    <aside className="card tr-panel" aria-label="controls">
      <div className="tr-panel-tabs">
        <Segmented
          full
          value={tab}
          onChange={setTab}
          options={[
            { value: 'control', label: <><Icon name="sliders" size={15} /> {t({ id: 'Kendali', en: 'Control' })}</> },
            { value: 'plant', label: <><Icon name="gauge" size={15} /> Plant</> },
            { value: 'code', label: <><Icon name="code" size={15} /> {t({ id: 'Kode', en: 'Code' })}</> },
          ]}
        />
      </div>

      {tab === 'control' && (
        <div className="tr-panel-body">
          <section className="tr-group">
            <h4 className="tr-group-h">
              <span className="step-dot">1</span> {t({ id: 'Target & gangguan', en: 'Target & disturbance' })}
            </h4>
            {fixedSp !== undefined ? (
              <div className="tr-fixed">
                <Icon name="target" size={15} />
                {t({ id: `Setpoint dikunci: ${t(out.label)} = ${fixedSp} ${out.unit} (tegak). Pilih LQR untuk memindahkan kereta.`, en: `Setpoint locked: ${t(out.label)} = ${fixedSp} ${out.unit} (upright). Choose LQR to move the cart.` })}
              </div>
            ) : (
              <SliderField
                label={<>Setpoint r — {t(out.label)}</>}
                value={props.sp}
                min={spRange.min}
                max={spRange.max}
                step={spRange.step}
                unit={out.unit}
                onChange={props.setSp}
                info={t({ id: 'Nilai yang diinginkan. Geser saat simulasi berjalan untuk melihat respons terhadap perubahan setpoint.', en: 'The desired value. Move it while the simulation runs to see the response to a setpoint change.' })}
              />
            )}
            <SliderField
              label={t(plant.disturbance.label)}
              value={props.d}
              min={plant.disturbance.min}
              max={plant.disturbance.max}
              step={plant.disturbance.step}
              unit={plant.disturbance.unit}
              onChange={props.setD}
              info={t({ id: 'Gangguan beban yang menetap. Pengendali yang baik mengembalikan keluaran ke setpoint walau gangguan ada (rejeksi gangguan).', en: 'A persistent load disturbance. A good controller brings the output back to the setpoint despite it (disturbance rejection).' })}
            />
            <SliderField
              label={t({ id: 'Derau sensor', en: 'Sensor noise' })}
              value={props.noise}
              min={0}
              max={3}
              step={0.05}
              unit="%"
              onChange={props.setNoise}
              info={t({ id: 'Simpangan baku derau pengukuran (% rentang). Perhatikan bagaimana Kd besar memperkuat derau.', en: 'Standard deviation of measurement noise (% of range). Notice how a large Kd amplifies noise.' })}
            />
          </section>

          <section className="tr-group">
            <h4 className="tr-group-h">
              <span className="step-dot">2</span> {t({ id: 'Jenis pengendali', en: 'Controller type' })}
            </h4>
            <Segmented
              full
              value={cfg.mode}
              onChange={(m) => !props.lockMode && setCfg({ ...cfg, mode: m })}
              options={plant.modes.map((m) => ({ value: m, label: t(modeLabel[m]) }))}
              ariaLabel="controller mode"
            />
            {props.lockMode && <p className="field-hint">{t({ id: 'Jenis pengendali dikunci oleh misi.', en: 'Controller type is locked by the mission.' })}</p>}
          </section>

          <section className="tr-group">
            <h4 className="tr-group-h">
              <span className="step-dot">3</span> {t({ id: 'Penalaan', en: 'Tuning' })}
            </h4>
            {cfg.mode === 'manual' && (
              <>
                <SliderField
                  label={<>{t(plant.input.label)} u</>}
                  value={cfg.manualU}
                  min={plant.input.min}
                  max={plant.input.max}
                  step={(plant.input.max - plant.input.min) / 200}
                  unit={plant.input.unit}
                  onChange={(v) => setCfg({ ...cfg, manualU: v })}
                />
                <p className="tr-explain">
                  {t({
                    id: 'Loop terbuka: Anda sendiri yang menjadi pengendali. Coba ubah gangguan — keluaran ikut berubah karena tidak ada yang mengoreksi.',
                    en: 'Open loop: you are the controller. Try changing the disturbance — the output drifts because nothing corrects it.',
                  })}
                </p>
              </>
            )}
            {cfg.mode === 'onoff' && (
              <>
                <SliderField
                  label={t({ id: 'Lebar histeresis', en: 'Hysteresis band' })}
                  value={cfg.hyst}
                  min={0}
                  max={(plant.onoff?.hyst ?? 1) * 5}
                  step={(plant.onoff?.hyst ?? 1) / 20}
                  unit={out.unit}
                  onChange={(v) => setCfg({ ...cfg, hyst: v })}
                  info={t({ id: 'Aktuator menyala bila y < r − h/2 dan mati bila y > r + h/2. Histeresis mencegah relai berkedip-kedip.', en: 'The actuator turns on when y < r − h/2 and off when y > r + h/2. Hysteresis prevents relay chattering.' })}
                />
                <p className="tr-explain">{t({ id: 'Seperti termostat setrika: hanya ON atau OFF. Sederhana dan murah, tapi keluaran selalu berosilasi.', en: 'Like an iron’s thermostat: only ON or OFF. Simple and cheap, but the output always oscillates.' })}</p>
              </>
            )}
            {cfg.mode === 'pid' && (
              <>
                <M display>{'u(t)=K_p e + K_i\\!\\int e\\,dt + K_d\\,\\dot e'}</M>
                <SliderField
                  label={<>K<sub>p</sub> — {t({ id: 'proporsional', en: 'proportional' })}</>}
                  value={cfg.pid.kp}
                  min={0}
                  max={maxGain(plant.defaultPID.kp, 10)}
                  log
                  unit={`${plant.input.unit}/${out.unit}`}
                  disabled={!allowed('kp')}
                  onChange={(v) => setPid('kp', v)}
                  info={t({ id: '"Saat ini": makin besar galat, makin besar dorongan. Kp besar → respons cepat tetapi cenderung overshoot/berosilasi.', en: '"Present": the bigger the error, the bigger the push. Large Kp → fast response but more overshoot/oscillation.' })}
                />
                <SliderField
                  label={<>K<sub>i</sub> — integral</>}
                  value={cfg.pid.ki}
                  min={0}
                  max={maxGain(plant.defaultPID.ki, maxGain(plant.defaultPID.kp, 10))}
                  log
                  unit={`${plant.input.unit}/(${out.unit}·s)`}
                  disabled={!allowed('ki')}
                  onChange={(v) => setPid('ki', v)}
                  info={t({ id: '"Masa lalu": menjumlahkan galat dari waktu ke waktu sehingga galat tunak hilang. Terlalu besar → lambat berosilasi.', en: '"Past": accumulates error over time so the steady-state error vanishes. Too large → slow oscillation.' })}
                />
                <SliderField
                  label={<>K<sub>d</sub> — {t({ id: 'turunan', en: 'derivative' })}</>}
                  value={cfg.pid.kd}
                  min={0}
                  max={maxGain(plant.defaultPID.kd, maxGain(plant.defaultPID.kp, 10) * 0.5)}
                  log
                  unit={`${plant.input.unit}·s/${out.unit}`}
                  disabled={!allowed('kd')}
                  onChange={(v) => setPid('kd', v)}
                  info={t({ id: '"Masa depan": bereaksi terhadap laju perubahan, berfungsi seperti rem/peredam. Sensitif terhadap derau.', en: '"Future": reacts to the rate of change, acting like a brake/damper. Sensitive to noise.' })}
                />
                <details className="tr-adv">
                  <summary>{t({ id: 'Opsi lanjutan', en: 'Advanced options' })}</summary>
                  <div className="tr-adv-body">
                    <Switch
                      checked={cfg.antiWindup}
                      onChange={(v) => setCfg({ ...cfg, antiWindup: v })}
                      label="Anti-windup"
                      info={t({ id: 'Menghentikan integrasi ketika aktuator jenuh, sehingga integral tidak "menumpuk" dan menyebabkan overshoot besar.', en: 'Stops integrating while the actuator is saturated, so the integral does not "wind up" and cause a big overshoot.' })}
                    />
                    <Switch
                      checked={cfg.dOnMeasurement}
                      onChange={(v) => setCfg({ ...cfg, dOnMeasurement: v })}
                      label={t({ id: 'D pada pengukuran', en: 'D on measurement' })}
                      info={t({ id: 'Turunan diambil dari keluaran, bukan galat — mencegah lonjakan ("derivative kick") saat setpoint berubah mendadak.', en: 'Derivative taken from the output, not the error — prevents a spike ("derivative kick") on sudden setpoint changes.' })}
                    />
                    <SliderField
                      label={t({ id: 'Filter turunan N', en: 'Derivative filter N' })}
                      value={cfg.pid.n ?? 10}
                      min={2}
                      max={50}
                      step={1}
                      onChange={(v) => setCfg({ ...cfg, pid: { ...cfg.pid, n: v } })}
                      info={t({ id: 'Tf = Kd/(Kp·N). N kecil = lebih banyak penyaringan derau, tetapi aksi D lebih lambat.', en: 'Tf = Kd/(Kp·N). Smaller N = more noise filtering, but slower D action.' })}
                    />
                    <button className="btn btn-sm" onClick={() => setCfg({ ...cfg, pid: { ...plant.defaultPID, n: 10 } })}>
                      <Icon name="reset" size={14} /> {t({ id: 'Gain bawaan', en: 'Default gains' })}
                    </button>
                  </div>
                </details>
              </>
            )}
            {cfg.mode === 'lqr' && plant.lqr && (
              <>
                <M display>{'J=\\sum_k \\left(x_k^\\top Q x_k + R\\,u_k^2\\right)\\;\\Rightarrow\\; u=-Kx'}</M>
                {plant.lqr.weights.map((w, i) => (
                  <SliderField
                    key={i}
                    label={<>Q — {t(w.label)}</>}
                    value={cfg.lqrWeights[i]}
                    min={0}
                    max={w.max}
                    log
                    onChange={(v) => {
                      const lw = cfg.lqrWeights.slice()
                      lw[i] = v
                      setCfg({ ...cfg, lqrWeights: lw })
                    }}
                    info={t({ id: 'Seberapa "mahal" penyimpangan state ini. Bobot besar → state ini dikoreksi lebih agresif.', en: 'How "expensive" a deviation of this state is. A large weight → this state is corrected more aggressively.' })}
                  />
                ))}
                <SliderField
                  label={t({ id: 'R — biaya usaha kendali', en: 'R — control effort cost' })}
                  value={cfg.lqrR}
                  min={0.0001}
                  max={100}
                  log
                  onChange={(v) => setCfg({ ...cfg, lqrR: Math.max(1e-4, v) })}
                  info={t({ id: 'R besar → aktuator "hemat", respons lebih lambat. R kecil → agresif, gaya besar.', en: 'Large R → frugal actuator, slower response. Small R → aggressive, large forces.' })}
                />
                {props.lqrK && (
                  <div className="tr-kvec">
                    <span className="subtle">K =</span>
                    {props.lqrK.map((k, i) => (
                      <span key={i} className="mono">
                        <small>{plant.stateLabels[i]}</small> {(+k.toPrecision(3)).toString()}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {tab === 'plant' && (
        <div className="tr-panel-body">
          <p className="tr-explain">{t(plant.story)}</p>
          <M display>{plant.equation}</M>
          {plant.params.map((pd) => (
            <SliderField
              key={pd.key}
              label={t(pd.label)}
              value={props.params[pd.key]}
              min={pd.min}
              max={pd.max}
              step={pd.step}
              unit={pd.unit}
              onChange={(v) => props.setParams({ ...props.params, [pd.key]: v })}
            />
          ))}
          <p className="field-hint">
            {t({ id: 'Ubah parameter fisik untuk menguji ketangguhan (robustness): apakah penalaan Anda tetap baik bila plant berubah?', en: 'Change the physical parameters to test robustness: does your tuning still work when the plant changes?' })}
          </p>
          <button className="btn btn-sm" onClick={() => props.setParams(Object.fromEntries(plant.params.map((p) => [p.key, p.default])))}>
            <Icon name="reset" size={14} /> {t({ id: 'Parameter bawaan', en: 'Default parameters' })}
          </button>
        </div>
      )}

      {tab === 'code' && (
        <div className="tr-panel-body">
          <p className="tr-explain">
            {t({
              id: 'Ini kode implementasi pengendali Anda saat ini — gain ikut diperbarui otomatis. Begitulah hukum kendali "dituangkan" ke mikrokontroler atau PLC.',
              en: 'This is the implementation code of your current controller — gains update automatically. This is how a control law is "poured" into a microcontroller or PLC.',
            })}
          </p>
          <Segmented
            value={code}
            onChange={setCode}
            options={[
              { value: 'c', label: 'C / Arduino' },
              { value: 'st', label: 'PLC (ST)' },
              { value: 'py', label: 'Python' },
            ]}
          />
          <div className="code-box">
            <button
              className="btn btn-sm code-copy"
              onClick={() => {
                const done = () => {
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }
                navigator.clipboard?.writeText(codeText).then(done, () => {
                  // clipboard refused (e.g. sandboxed frame): select the code so it can be copied by hand
                  const el = document.querySelector('.code-box pre')
                  if (el) window.getSelection()?.selectAllChildren(el)
                })
              }}
            >
              <Icon name={copied ? 'check' : 'download'} size={14} /> {copied ? t({ id: 'Tersalin', en: 'Copied' }) : t({ id: 'Salin', en: 'Copy' })}
            </button>
            <pre>
              <code>{code === 'py' && cfg.mode !== 'pid' && cfg.mode !== 'manual' ? generateCode(plant, cfg, props.lqrK, lang, 'c') : codeText}</code>
            </pre>
          </div>
        </div>
      )}
    </aside>
  )
}

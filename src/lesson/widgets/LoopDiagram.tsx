import { useState } from 'react'
import { useLang, type L } from '../../i18n'

type BlockId = 'ref' | 'sum' | 'ctrl' | 'act' | 'plant' | 'sensor' | 'dist'

const info: Record<BlockId, { title: L; body: L; ex: L }> = {
  ref: {
    title: { id: 'Setpoint r(t)', en: 'Setpoint r(t)' },
    body: { id: 'Nilai yang diinginkan. Bisa konstan (suhu 25 °C) atau berubah (lintasan robot).', en: 'The desired value. Constant (25 °C) or changing (a robot trajectory).' },
    ex: { id: 'Angka di remote AC, kecepatan cruise control.', en: 'The number on the AC remote, the cruise-control speed.' },
  },
  sum: {
    title: { id: 'Titik penjumlah (komparator)', en: 'Summing junction (comparator)' },
    body: { id: 'Menghitung galat e = r − y. Tanda minus inilah yang membuat umpan balik “negatif”.', en: 'Computes the error e = r − y. This minus sign is what makes the feedback “negative”.' },
    ex: { id: 'Baris kode `e = sp - pv;` di mikrokontroler.', en: 'The code line `e = sp - pv;` in a microcontroller.' },
  },
  ctrl: {
    title: { id: 'Pengendali C', en: 'Controller C' },
    body: { id: 'Otak sistem: mengubah galat menjadi perintah u. Bisa on-off, PID, LQR, MPC… Biasanya berupa program di mikrokontroler atau PLC.', en: 'The brain: turns the error into a command u. Could be on-off, PID, LQR, MPC… Usually a program on a microcontroller or PLC.' },
    ex: { id: 'Arduino dengan algoritma PID, PLC di pabrik.', en: 'An Arduino running PID, a PLC in a factory.' },
  },
  act: {
    title: { id: 'Aktuator', en: 'Actuator' },
    body: { id: 'Otot sistem: mengubah sinyal kendali kecil menjadi aksi fisik bertenaga. Selalu punya batas (saturasi).', en: 'The muscle: turns a small control signal into a powerful physical action. Always has limits (saturation).' },
    ex: { id: 'Driver motor + motor, katup kendali, relai pemanas, pompa.', en: 'Motor driver + motor, control valve, heater relay, pump.' },
  },
  plant: {
    title: { id: 'Plant (proses)', en: 'Plant (process)' },
    body: { id: 'Sistem fisik yang dikendalikan, dengan dinamikanya sendiri (inersia, kapasitas, tunda).', en: 'The physical system being controlled, with its own dynamics (inertia, capacity, delay).' },
    ex: { id: 'Ruangan, mobil, tangki, lengan robot, reaktor.', en: 'A room, a car, a tank, a robot arm, a reactor.' },
  },
  sensor: {
    title: { id: 'Sensor', en: 'Sensor' },
    body: { id: 'Mata sistem: mengukur keluaran y. Kualitas kendali tidak bisa melebihi kualitas sensornya (derau, resolusi, tunda).', en: 'The eyes: measures the output y. Control quality can never exceed sensor quality (noise, resolution, delay).' },
    ex: { id: 'Termokopel, encoder, sensor ultrasonik, flowmeter.', en: 'Thermocouple, encoder, ultrasonic sensor, flowmeter.' },
  },
  dist: {
    title: { id: 'Gangguan d(t)', en: 'Disturbance d(t)' },
    body: { id: 'Pengaruh luar yang tidak kita kendalikan. Alasan utama kita butuh umpan balik.', en: 'Outside influences we do not control. The main reason we need feedback.' },
    ex: { id: 'Jendela terbuka, tanjakan, beban motor bertambah.', en: 'An open window, a hill, extra motor load.' },
  },
}

function Diagram({ closed, sel, onSel, label }: { closed: boolean; sel: BlockId | null; onSel?: (b: BlockId) => void; label?: string }) {
  const { t } = useLang()
  const blk = (id: BlockId, x: number, y: number, w: number, text: string) => (
    <g className={`ld-blk ${sel === id ? 'sel' : ''} ${onSel ? 'click' : ''}`} onClick={() => onSel?.(id)} role={onSel ? 'button' : undefined} tabIndex={onSel ? 0 : undefined} onKeyDown={(e) => e.key === 'Enter' && onSel?.(id)} aria-label={text}>
      <rect x={x} y={y} width={w} height={44} rx={9} />
      <text x={x + w / 2} y={y + 27} textAnchor="middle">
        {text}
      </text>
    </g>
  )
  const arrow = (d: string, lbl?: { x: number; y: number; s: string }) => (
    <g>
      <path d={d} className="ld-wire" markerEnd="url(#ld-arr)" />
      {lbl && (
        <text x={lbl.x} y={lbl.y} className="ld-sig">
          {lbl.s}
        </text>
      )}
    </g>
  )
  return (
    <svg viewBox="0 0 640 200" className="ld-svg" role="img" aria-label={label}>
      <defs>
        <marker id="ld-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--text-2)" />
        </marker>
      </defs>
      {label && (
        <text x={8} y={16} className="ld-title">
          {label}
        </text>
      )}
      <g className={`ld-blk ${sel === 'ref' ? 'sel' : ''} ${onSel ? 'click' : ''}`} onClick={() => onSel?.('ref')}>
        <text x={18} y={84} className="ld-sig big">
          r
        </text>
      </g>
      {closed ? (
        <>
          <g className={`ld-sum ${sel === 'sum' ? 'sel' : ''} ${onSel ? 'click' : ''}`} onClick={() => onSel?.('sum')}>
            <circle cx={74} cy={80} r={14} />
            <text x={74} y={85} textAnchor="middle">Σ</text>
            <text x={52} y={72} className="ld-pm">+</text>
            <text x={78} y={110} className="ld-pm">−</text>
          </g>
          {arrow('M32,80 H58')}
          {arrow('M88,80 H118', { x: 96, y: 72, s: 'e' })}
        </>
      ) : (
        arrow('M32,80 H118')
      )}
      {blk('ctrl', 120, 58, 104, t({ id: 'Pengendali', en: 'Controller' }))}
      {arrow('M224,80 H262', { x: 238, y: 72, s: 'u' })}
      {blk('act', 264, 58, 96, t({ id: 'Aktuator', en: 'Actuator' }))}
      {arrow('M360,80 H404')}
      {blk('plant', 406, 58, 96, 'Plant')}
      <g className={`ld-blk ${sel === 'dist' ? 'sel' : ''} ${onSel ? 'click' : ''}`} onClick={() => onSel?.('dist')}>
        <text x={454} y={22} textAnchor="middle" className="ld-sig">
          d
        </text>
      </g>
      {arrow('M454,28 V56')}
      {arrow('M502,80 H590', { x: 600, y: 85, s: 'y' })}
      {closed && (
        <>
          {blk('sensor', 360, 140, 96, 'Sensor')}
          <path d="M560,80 V162 H458" className="ld-wire" markerEnd="url(#ld-arr)" />
          <path d="M360,162 H74 V96" className="ld-wire ld-fb" markerEnd="url(#ld-arr)" />
          <text x={200} y={156} className="ld-sig small">
            {t({ id: 'umpan balik', en: 'feedback' })}
          </text>
        </>
      )}
    </svg>
  )
}

export default function LoopDiagram({ mode }: { mode: 'compare' | 'explore' }) {
  const { t } = useLang()
  const [sel, setSel] = useState<BlockId | null>('ctrl')
  if (mode === 'compare') {
    return (
      <div className="wg ld">
        <Diagram closed={false} sel={null} label={t({ id: 'Loop terbuka', en: 'Open loop' })} />
        <Diagram closed sel={null} label={t({ id: 'Loop tertutup (umpan balik)', en: 'Closed loop (feedback)' })} />
      </div>
    )
  }
  const it = sel ? info[sel] : null
  return (
    <div className="wg ld">
      <Diagram closed sel={sel} onSel={setSel} />
      <div className="ld-chips" role="tablist">
        {(Object.keys(info) as BlockId[]).map((b) => (
          <button key={b} role="tab" aria-selected={sel === b} className={`chip ${sel === b ? 'on' : ''}`} onClick={() => setSel(b)}>
            {t(info[b].title)}
          </button>
        ))}
      </div>
      {it && (
        <div className="ld-info fade-up" key={sel}>
          <b>{t(it.title)}</b>
          <p>{t(it.body)}</p>
          <p className="subtle">
            {t({ id: 'Contoh: ', en: 'Examples: ' })}
            {t(it.ex)}
          </p>
        </div>
      )}
    </div>
  )
}

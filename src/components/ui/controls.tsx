import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/** Slider + numeric input. Supports logarithmic scale for gains spanning decades. */
export function SliderField(props: {
  label: ReactNode
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  log?: boolean
  hint?: ReactNode
  info?: ReactNode
  onChange: (v: number) => void
  disabled?: boolean
  digits?: number
}) {
  const { value, min, max, step = 0.01, log = false, onChange } = props
  const id = useId()
  const [text, setText] = useState(fmt(value, props.digits))
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(fmt(value, props.digits))
  }, [value, props.digits])

  // log slider works in [0,1000] positions; 0 maps to exactly 0
  const lmin = Math.max(min, max * 1e-4, 1e-9)
  const toPos = (v: number) => {
    if (!log) return v
    if (v <= 0) return 0
    return Math.max(1, (Math.log10(Math.max(v, lmin) / lmin) / Math.log10(max / lmin)) * 1000)
  }
  const fromPos = (p: number) => {
    if (!log) return p
    if (p <= 0) return min <= 0 ? 0 : lmin
    return lmin * (max / lmin) ** (p / 1000)
  }
  const pos = toPos(value)
  const fill = log ? (pos / 1000) * 100 : ((value - min) / (max - min)) * 100
  const commit = (s: string) => {
    const v = parseFloat(s.replace(',', '.'))
    if (isFinite(v)) onChange(v)
    else setText(fmt(value, props.digits))
  }
  return (
    <div className="field" style={{ opacity: props.disabled ? 0.5 : 1 }}>
      <div className="field-head">
        <label className="field-label" htmlFor={id}>
          {props.label}
          {props.info && <Info>{props.info}</Info>}
        </label>
        <span className="num-wrap">
          <input
            className="num-input"
            inputMode="decimal"
            aria-label={typeof props.label === 'string' ? props.label : undefined}
            value={text}
            disabled={props.disabled}
            onFocus={() => (focused.current = true)}
            onBlur={(e) => {
              focused.current = false
              commit(e.target.value)
            }}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            }}
          />
          {props.unit !== undefined && <span className="num-unit">{props.unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={log ? 0 : min}
        max={log ? 1000 : max}
        step={log ? 1 : step}
        value={Math.min(log ? 1000 : max, Math.max(log ? 0 : min, pos))}
        disabled={props.disabled}
        style={{ ['--fill' as string]: `${Math.max(0, Math.min(100, fill))}%` }}
        onChange={(e) => {
          let v = fromPos(parseFloat(e.target.value))
          if (log) v = roundSig(v, 3)
          onChange(v)
        }}
      />
      {props.hint && <div className="field-hint">{props.hint}</div>}
    </div>
  )
}

function roundSig(v: number, s: number) {
  if (v === 0) return 0
  const m = 10 ** (s - Math.ceil(Math.log10(Math.abs(v))))
  return Math.round(v * m) / m
}

function fmt(v: number, digits?: number) {
  if (!isFinite(v)) return ''
  if (digits !== undefined) return (+v.toFixed(digits)).toString()
  const a = Math.abs(v)
  if (a === 0) return '0'
  if (a >= 1000) return v.toFixed(0)
  if (a >= 1) return (+v.toFixed(3)).toString()
  return (+v.toPrecision(3)).toString()
}

export function Segmented<T extends string>(props: {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
  full?: boolean
  ariaLabel?: string
  size?: 'sm'
}) {
  return (
    <div className={`seg ${props.full ? 'seg-full' : ''}`} role="group" aria-label={props.ariaLabel}>
      {props.options.map((o) => (
        <button key={o.value} type="button" title={o.title} aria-pressed={o.value === props.value} onClick={() => props.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch(props: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; info?: ReactNode }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <span>{props.label}</span>
      {props.info && <Info>{props.info}</Info>}
    </label>
  )
}

/** Small "i" button with an accessible popover (hover, focus or tap). */
export function Info({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const show = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) {
      const left = Math.min(Math.max(8, r.left + r.width / 2 - 140), window.innerWidth - 288)
      setPos({ top: r.bottom + 8, left })
    }
    setOpen(true)
  }
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e.target !== ref.current) setOpen(false)
    }
    window.addEventListener('pointerdown', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])
  return (
    <>
      <button
        ref={ref}
        type="button"
        className="info-dot"
        aria-label="info"
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={() => setOpen(false)}
        onFocus={show}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.preventDefault()
          if (open) setOpen(false)
          else show()
        }}
      >
        i
      </button>
      {open && (
        <div className="pop" role="tooltip" style={{ position: 'fixed', top: pos.top, left: pos.left }}>
          {children}
        </div>
      )}
    </>
  )
}

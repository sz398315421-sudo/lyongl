import type { CSSProperties } from 'react'

import { numberResetHint } from './StudioControls'

export function Range({ label, value, defaultValue, min = 0, max = 100, step = 1, onChange, unit = '', onBegin, onEnd }: {
  label: string; value: number; defaultValue: number; min?: number; max?: number; step?: number; onChange: (value: number) => void; unit?: string
  onBegin?: () => void; onEnd?: () => void
}) {
  const decimals = step < 1 ? step < .1 ? 2 : 1 : 0
  return <label className="range-control" title={numberResetHint}
    onDoubleClick={() => onChange(Math.max(min, Math.min(max, defaultValue)))}>
    <span className="control-label"><span>{label}</span><span className="numeric">{value.toFixed(decimals)}{unit}</span></span>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      style={{ '--fill': `${(value - min) / (max - min) * 100}%` } as CSSProperties}
      onPointerDown={onBegin} onPointerUp={onEnd} onPointerCancel={onEnd} onBlur={onEnd}
      onChange={event => onChange(Number(event.target.value))}/>
  </label>
}

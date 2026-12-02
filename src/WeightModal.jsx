import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { EX_BY_ID } from './exercises.js'
import { weightKinds, totalKg } from './weights.js'

const r2 = (x) => Math.round(x * 100) / 100
const fmt = (x) => String(r2(x))

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]
const PLATE_H = { 25: 88, 20: 80, 15: 70, 10: 60, 5: 48, 2.5: 38, 1.25: 30 }
const PLATE_W = { 25: 11, 20: 10, 15: 9, 10: 8, 5: 7, 2.5: 6, 1.25: 5 }
const PLATE_C = {
  25: '#ff8a4c',
  20: '#c6ff3d',
  15: '#f2f2f5',
  10: '#7dd3fc',
  5: '#a78bfa',
  2.5: '#8a8a96',
  1.25: '#5a5a66',
}

// Раскладываем вес на стандартные диски, чтобы нарисовать штангу
function platesOf(weight) {
  const out = []
  let rest = weight
  for (const p of PLATES) {
    while (rest >= p - 1e-9 && out.length < 6) {
      out.push(p)
      rest = r2(rest - p)
    }
  }
  return out
}

function BarbellSvg({ left, right }) {
  const cy = 50
  const draw = (list, startX, dir) => {
    let x = startX
    return list.map((p, i) => {
      const w = PLATE_W[p]
      const h = PLATE_H[p]
      const rx = dir < 0 ? x - w : x
      x += dir * (w + 2)
      return <rect key={i} x={rx} y={cy - h / 2} width={w} height={h} rx="2" fill={PLATE_C[p]} />
    })
  }
  return (
    <svg viewBox="0 0 320 100" className="wm-svg" role="img" aria-label="barbell">
      <rect x="6" y={cy - 3} width="308" height="6" rx="3" fill="#8a8a96" />
      <rect x="104" y={cy - 4} width="112" height="8" rx="2" fill="#c3c3ce" />
      {draw(platesOf(left), 96, -1)}
      {draw(platesOf(right), 224, 1)}
      <rect x="96" y={cy - 9} width="5" height="18" rx="1.5" fill="#d8d8e2" />
      <rect x="219" y={cy - 9} width="5" height="18" rx="1.5" fill="#d8d8e2" />
    </svg>
  )
}

function DumbbellSvg({ weight, flip }) {
  const s = 0.7 + (Math.min(weight, 40) / 40) * 0.6
  const hw = 36 * s
  const hh = 62 * s
  return (
    <svg viewBox="0 0 160 100" className="wm-svg" role="img" aria-label="dumbbell">
      <g transform={flip ? 'translate(160,0) scale(-1,1)' : undefined}>
        <rect x="72" y="43" width="66" height="14" rx="3" fill="#b4b4c0" />
        <rect x="136" y="41" width="7" height="18" rx="2" fill="#8a8a96" />
        <rect
          x={76 - hw}
          y={50 - hh / 2}
          width={hw}
          height={hh}
          rx={9 * s}
          fill="#1d1d23"
          stroke="#4a4a58"
          strokeWidth="2"
        />
        <rect x="72" y="40" width="5" height="20" rx="1.5" fill="#d8d8e2" />
      </g>
    </svg>
  )
}

function Step({ value, step, onChange }) {
  const { t } = useLang()
  return (
    <div className="wm-step">
      <button type="button" onClick={() => onChange(Math.max(0, r2(value - step)))} aria-label="-">
        −
      </button>
      <div className="wm-val">
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={value}
          onChange={(ev) => {
            const v = parseFloat(String(ev.target.value).replace(',', '.'))
            onChange(isNaN(v) ? 0 : Math.max(0, v))
          }}
        />
        <span>{t('kg')}</span>
      </div>
      <button type="button" onClick={() => onChange(r2(value + step))} aria-label="+">
        +
      </button>
    </div>
  )
}

export default function WeightModal({ exId, value, onApply, onClose }) {
  const { lang, t } = useLang()
  const ex = EX_BY_ID[exId]
  const kinds = weightKinds(exId)
  const [d, setD] = useState(value)
  const [sameBar, setSameBar] = useState(value.left === value.right)
  const [sameDb, setSameDb] = useState(value.dl === value.dr)
  const set = (patch) => setD((prev) => ({ ...prev, ...patch }))
  const total = totalKg(exId, d)

  return (
    <div className="wm-overlay" onClick={onClose}>
      <div className="wm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="wm-head">
          <div className="wm-ico">🏋️</div>
          <div className="wm-title">
            <h2>{t('wmTitle')}</h2>
            <p>{ex ? ex.n[lang] : t('wmSub')}</p>
          </div>
          <button className="wm-close" onClick={onClose} aria-label={t('wmClose')}>
            ✕
          </button>
        </div>

        {kinds.length > 1 && (
          <div className="wm-tabs">
            {kinds.map((k) => (
              <button
                key={k}
                className={'wm-tab' + (d.type === k ? ' active' : '')}
                onClick={() => set({ type: k })}
              >
                {k === 'dumbbell' ? t('tabDumbbells') : t('tabBarbell')}
              </button>
            ))}
          </div>
        )}

        {d.solid ? (
          <div className="wm-card wide">
            <div className="wm-card-title">{t('totalWeight')}</div>
            {d.type === 'barbell' ? (
              <BarbellSvg left={Math.max(0, (d.tot - 20) / 2)} right={Math.max(0, (d.tot - 20) / 2)} />
            ) : (
              <DumbbellSvg weight={d.tot} />
            )}
            <Step value={d.tot} step={d.type === 'barbell' ? 2.5 : 1} onChange={(v) => set({ tot: v })} />
          </div>
        ) : d.type === 'dumbbell' ? (
          <>
            <div className="wm-cards">
              <div className="wm-card">
                <div className="wm-card-title">{t('leftDb')}</div>
                <DumbbellSvg weight={d.dl} />
                <Step
                  value={d.dl}
                  step={1}
                  onChange={(v) => set(sameDb ? { dl: v, dr: v } : { dl: v })}
                />
              </div>
              <div className="wm-card">
                <div className="wm-card-title">{t('rightDb')}</div>
                <DumbbellSvg weight={d.dr} flip />
                <Step
                  value={d.dr}
                  step={1}
                  onChange={(v) => set(sameDb ? { dl: v, dr: v } : { dr: v })}
                />
              </div>
            </div>
            <div className="wm-row">
              <span>{t('sameDb')}</span>
              <button
                className={'switch' + (sameDb ? ' on' : '')}
                role="switch"
                aria-checked={sameDb}
                onClick={() => {
                  if (!sameDb) set({ dr: d.dl })
                  setSameDb(!sameDb)
                }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="wm-card wide">
              <div className="wm-card-title">{t('barWeight')}</div>
              <BarbellSvg left={d.left} right={d.right} />
              <Step value={d.bar} step={1} onChange={(v) => set({ bar: v })} />
              <div className="wm-hint">{t('barHint')}</div>
            </div>
            <div className="wm-cards">
              <div className="wm-card">
                <div className="wm-card-title">{t('leftSide')}</div>
                <Step
                  value={d.left}
                  step={1.25}
                  onChange={(v) => set(sameBar ? { left: v, right: v } : { left: v })}
                />
              </div>
              <div className="wm-card">
                <div className="wm-card-title">{t('rightSide')}</div>
                <Step
                  value={d.right}
                  step={1.25}
                  onChange={(v) => set(sameBar ? { left: v, right: v } : { right: v })}
                />
              </div>
            </div>
            <div className="wm-hint" style={{ margin: '6px 4px 0' }}>
              {t('platesHint')}
            </div>
            <div className="wm-row">
              <span>{t('sameBoth')}</span>
              <button
                className={'switch' + (sameBar ? ' on' : '')}
                role="switch"
                aria-checked={sameBar}
                onClick={() => {
                  if (!sameBar) set({ right: d.left })
                  setSameBar(!sameBar)
                }}
              />
            </div>
          </>
        )}

        <div className="wm-row solid">
          <div>
            <div className="wm-solid-title">{t('solidTitle')}</div>
            <div className="wm-hint">{t('solidDesc')}</div>
          </div>
          <button
            className={'switch' + (d.solid ? ' on' : '')}
            role="switch"
            aria-checked={d.solid}
            onClick={() => set({ solid: !d.solid })}
          />
        </div>

        <div className="wm-foot">
          <div className="wm-total">
            <span>{t('totalWeight')}</span>
            <b>
              {fmt(total)} {t('kg')}
            </b>
          </div>
          <button className="btn primary" onClick={() => onApply(d)}>
            ✓ {t('apply')}
          </button>
        </div>
      </div>
    </div>
  )
}

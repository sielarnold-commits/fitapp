import { useState, useEffect, useRef } from 'react'
import { useLang } from './i18n.jsx'
import ExerciseFigure from './ExerciseFigure.jsx'
import { hasFigure } from './figures.js'

const PREP_MS = 3000

// Таймер для упражнений «на время», разминки и растяжки.
// items: [{ exId?, name, tip, seconds }]
export default function GuidedTimer({ items, onDone, onClose }) {
  const { t } = useLang()
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState('ready') // ready | prep | work | paused | end
  const [endAt, setEndAt] = useState(0)
  const [leftMs, setLeftMs] = useState(0)
  const [pausedFrom, setPausedFrom] = useState('work')
  const [now, setNow] = useState(Date.now())
  const ctxRef = useRef(null)
  const lastSec = useRef(-1)

  const item = items[idx]

  const unlock = () => {
    try {
      if (!ctxRef.current) {
        const C = window.AudioContext || window.webkitAudioContext
        ctxRef.current = new C()
      }
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume()
    } catch (e) {}
  }

  const tone = (freq, ms) => {
    try {
      const c = ctxRef.current
      if (!c) return
      const o = c.createOscillator()
      const g = c.createGain()
      o.connect(g)
      g.connect(c.destination)
      o.frequency.value = freq
      g.gain.value = 0.12
      o.start()
      o.stop(c.currentTime + ms / 1000)
    } catch (e) {}
  }

  const buzz = (pattern) => {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern)
    } catch (e) {}
  }

  const startPrep = (i) => {
    setIdx(i)
    lastSec.current = -1
    setPhase('prep')
    setEndAt(Date.now() + PREP_MS)
  }

  const startWork = (i) => {
    tone(660, 160)
    lastSec.current = -1
    setPhase('work')
    setEndAt(Date.now() + items[i].seconds * 1000)
  }

  const finishItem = () => {
    tone(880, 500)
    buzz([200, 100, 200])
    if (idx < items.length - 1) startPrep(idx + 1)
    else setPhase('end')
  }

  useEffect(() => {
    if (phase !== 'prep' && phase !== 'work') return
    const iv = setInterval(() => {
      const n = Date.now()
      setNow(n)
      const sec = Math.ceil((endAt - n) / 1000)
      if (phase === 'prep' && sec !== lastSec.current && sec > 0) {
        lastSec.current = sec
        tone(520, 80)
      }
      if (n >= endAt) {
        clearInterval(iv)
        if (phase === 'prep') startWork(idx)
        else finishItem()
      }
    }, 200)
    return () => clearInterval(iv)
    // eslint-disable-next-line
  }, [phase, endAt, idx])

  const begin = () => {
    unlock()
    startPrep(0)
  }

  const pause = () => {
    setLeftMs(Math.max(0, endAt - Date.now()))
    setPausedFrom(phase)
    setPhase('paused')
  }

  const resume = () => {
    unlock()
    setEndAt(Date.now() + leftMs)
    setPhase(pausedFrom)
  }

  const skip = () => {
    if (idx < items.length - 1) startPrep(idx + 1)
    else setPhase('end')
  }

  const total = phase === 'prep' || (phase === 'paused' && pausedFrom === 'prep') ? PREP_MS : item.seconds * 1000
  const remainingMs =
    phase === 'paused' ? leftMs : phase === 'ready' ? item.seconds * 1000 : Math.max(0, endAt - now)
  const remainingSec = Math.ceil(remainingMs / 1000)
  const frac = phase === 'end' ? 0 : Math.max(0, Math.min(1, remainingMs / total))
  const R = 80
  const C = 2 * Math.PI * R
  const next = items[idx + 1]
  const isPrep = phase === 'prep' || (phase === 'paused' && pausedFrom === 'prep')

  return (
    <div className="wm-overlay" onClick={phase === 'end' ? onClose : undefined}>
      <div className="wm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="wm-head">
          <div className="wm-title">
            <h2>{phase === 'end' ? t('tmDone') + ' ✓' : item.name}</h2>
            <p>
              {idx + 1} / {items.length}
            </p>
          </div>
          <button className="wm-close" onClick={onClose} aria-label={t('wmClose')}>
            ✕
          </button>
        </div>

        {phase !== 'end' && (
          <>
            {item.exId && hasFigure(item.exId) && <ExerciseFigure exId={item.exId} />}

            <div className="tm-ring">
              <svg viewBox="0 0 200 200" width="190" height="190">
                <circle cx="100" cy="100" r={R} fill="none" stroke="#26262e" strokeWidth="12" />
                <circle
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={isPrep ? '#ff8a4c' : '#c6ff3d'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - frac)}
                  transform="rotate(-90 100 100)"
                />
              </svg>
              <div className="tm-center">
                <div className="tm-big">{remainingSec}</div>
                <div className="tm-lbl">
                  {phase === 'ready'
                    ? t('tmReady')
                    : isPrep
                      ? t('tmGetReady')
                      : phase === 'paused'
                        ? t('tmPause')
                        : t('tmGo')}
                </div>
              </div>
            </div>

            <p className="tm-tip">{item.tip}</p>
            {next && <p className="tm-next">{t('tmNext')} {next.name}</p>}

            <div className="tm-btns">
              {phase === 'ready' && (
                <button className="btn primary" onClick={begin}>
                  ▶ {t('tmStart')}
                </button>
              )}
              {(phase === 'prep' || phase === 'work') && (
                <button className="btn ghost" onClick={pause}>
                  ⏸ {t('tmPause')}
                </button>
              )}
              {phase === 'paused' && (
                <button className="btn primary" onClick={resume}>
                  ▶ {t('tmResume')}
                </button>
              )}
              {phase !== 'ready' && (
                <button className="btn ghost" onClick={skip}>
                  ⏭ {t('tmSkip')}
                </button>
              )}
            </div>
          </>
        )}

        {phase === 'end' && (
          <button className="btn primary wide" onClick={onDone}>
            ✓ {t('tmDone')}
          </button>
        )}
      </div>
    </div>
  )
}

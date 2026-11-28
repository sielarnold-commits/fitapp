import { useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { EX_BY_ID } from './exercises.js'
import { workoutTitle } from './plan.js'
import { dateKey, loadWip, saveWip } from './history.js'

const ICONS = {
  chest: '🏋️',
  back: '🧗',
  legs: '🦵',
  shoulders: '🤸',
  biceps: '💪',
  triceps: '💪',
  core: '🎯',
}

export default function Workout({ plan, onFinish }) {
  const { id } = useParams()
  const { lang, t } = useLang()
  const nav = useNavigate()
  const session = plan.find((s) => s.id === id)

  const saved = loadWip()
  const hasSaved = !!saved && saved.workoutId === id
  const [done, setDone] = useState(hasSaved ? saved.done : [])
  const [startedAt, setStartedAt] = useState(hasSaved ? saved.startedAt : null)

  if (!session) return <Navigate to="/workouts" replace />

  const total = session.exercises.length

  const toggle = (exId) => {
    const next = done.includes(exId) ? done.filter((x) => x !== exId) : [...done, exId]
    const started = startedAt || Date.now()
    setDone(next)
    setStartedAt(started)
    saveWip({ workoutId: id, startedAt: started, done: next })
  }

  const finish = () => {
    if (done.length === 0) return
    if (done.length < total && !window.confirm(t('finishConfirm'))) return
    onFinish({
      id: Date.now(),
      workoutId: session.id,
      type: session.type,
      variant: session.variant,
      dateKey: dateKey(),
      durationSec: startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0,
      doneCount: done.length,
      total,
    })
    nav('/workouts')
  }

  return (
    <div className="fade">
      <button className="back-link" onClick={() => nav('/workouts')}>
        ‹ {t('back')}
      </button>

      <h1 className="q" style={{ marginTop: 8 }}>
        {workoutTitle(session, t)}
      </h1>
      <div className="chips">
        <span className="chip">
          ~{session.minutes} {t('min')}
        </span>
        <span className="chip">{t('lvlS_' + session.level)}</span>
        <span className="chip">
          {t('doneLbl')} {done.length} / {total}
        </span>
      </div>
      <div className="progress slim">
        <div className="progress-bar" style={{ width: (done.length / total) * 100 + '%' }} />
      </div>

      {session.exercises.map((e) => {
        const ex = EX_BY_ID[e.id]
        const isDone = done.includes(e.id)
        const amount = e.seconds ? e.seconds + ' ' + t('sec') : e.reps
        return (
          <div key={e.id} className={'ex-card' + (isDone ? ' done' : '')}>
            <div className="ex-visual">
              <span className="ex-emoji">{ICONS[ex.m]}</span>
              <small>{t('m_' + ex.m)}</small>
            </div>
            <div className="ex-body">
              <div className="ex-name">{ex.n[lang]}</div>
              <div className="chips">
                <span className="chip accent">
                  {e.sets} × {amount}
                </span>
                <span className="chip">
                  {t('rest')} {e.rest} {t('sec')}
                </span>
              </div>
              <p className="ex-tip">{ex.tip[lang]}</p>
            </div>
            <button
              className={'check' + (isDone ? ' on' : '')}
              onClick={() => toggle(e.id)}
              aria-label={t('markDone')}
            >
              {isDone ? '✓' : ''}
            </button>
          </div>
        )
      })}

      <div className="sticky-actions">
        <button className="btn primary wide" style={{ marginTop: 0 }} disabled={done.length === 0} onClick={finish}>
          {t('finishWorkout')}
        </button>
      </div>
    </div>
  )
}

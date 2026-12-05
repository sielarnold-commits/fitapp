import { useState, useEffect } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { EX_BY_ID } from './exercises.js'
import { workoutTitle, nextSession, buildExercise } from './plan.js'
import Confetti from './Confetti.jsx'
import { shareCard } from './share.js'
import WeightModal from './WeightModal.jsx'
import ExercisePicker from './ExercisePicker.jsx'
import CatalogModal from './CatalogModal.jsx'
import ExerciseFigure from './ExerciseFigure.jsx'
import GuidedTimer from './GuidedTimer.jsx'
import { useMusic } from './Music.jsx'
import { buildWarmup, buildStretch, careMinutes } from './warmup.js'
import { dateKey, loadWip, saveWip } from './history.js'
import {
  weightKind,
  weightKinds,
  loadWeights,
  saveWeights,
  getWeight,
  totalKg,
  progressWeight,
} from './weights.js'

const ICONS = {
  chest: '🏋️',
  back: '🧗',
  legs: '🦵',
  shoulders: '🤸',
  biceps: '💪',
  triceps: '💪',
  core: '🎯',
}
const RATE_ICON = { hard: '😤', ok: '👌', easy: '😎' }
const RATES = ['hard', 'ok', 'easy']

const r2 = (x) => Math.round(x * 100) / 100
const fmtKg = (x) => String(r2(x))
const fmtTime = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')

function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext
    const c = new C()
    const o = c.createOscillator()
    const g = c.createGain()
    o.connect(g)
    g.connect(c.destination)
    o.frequency.value = 880
    g.gain.value = 0.1
    o.start()
    setTimeout(() => {
      o.stop()
      c.close()
    }, 350)
  } catch (e) {}
}

function notify() {
  beep()
  try {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200])
  } catch (e) {}
}

function EditStep({ label, value, step, min, max, onChange }) {
  return (
    <div className="es">
      <span className="es-lbl">{label}</span>
      <div className="es-ctl">
        <button type="button" onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <b>{value}</b>
        <button type="button" onClick={() => onChange(Math.min(max, value + step))}>
          +
        </button>
      </div>
    </div>
  )
}

export default function Workout({ plan, profile, onFinish, onCustomize, onResetDay, onApplyTemplate }) {
  const { id } = useParams()
  const { lang, t } = useLang()
  const nav = useNavigate()
  const music = useMusic()
  const session = plan.find((s) => s.id === id)

  const saved = loadWip()
  const hasSaved = !!saved && saved.workoutId === id
  const [sets, setSets] = useState(hasSaved && saved.sets ? saved.sets : {})
  const [startedAt, setStartedAt] = useState(hasSaved ? saved.startedAt : null)
  const [weights, setWeights] = useState(() => loadWeights())
  const [picking, setPicking] = useState(null)
  const [rest, setRest] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [summary, setSummary] = useState(null)
  const [editing, setEditing] = useState(null)
  const [edit, setEdit] = useState(false)
  const [picker, setPicker] = useState(null)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [timerFor, setTimerFor] = useState(null)
  const [guided, setGuided] = useState(null)
  const [careDone, setCareDone] = useState({ warm: false, stretch: false })

  useEffect(() => {
    if (!rest || rest.over) return
    const iv = setInterval(() => {
      const n = Date.now()
      setNow(n)
      if (n >= rest.endAt) {
        clearInterval(iv)
        notify()
        setRest((r) => (r ? { ...r, over: true } : r))
      }
    }, 250)
    return () => clearInterval(iv)
  }, [rest])

  if (!session) return <Navigate to="/workouts" replace />

  const getSets = (e) => {
    const cur = sets[e.id] || []
    return Array.from({ length: e.sets }, (_, i) => cur[i] || null)
  }

  const totalSets = session.exercises.reduce((s, e) => s + e.sets, 0)
  const doneSets = session.exercises.reduce((s, e) => s + getSets(e).filter(Boolean).length, 0)

  const warm = buildWarmup(session)
  const stretch = buildStretch(session)
  const careItems = (list) => list.map((x) => ({ name: x.name[lang], tip: x.tip[lang], seconds: x.seconds }))

  const setRating = (e, idx, value) => {
    const arr = getSets(e)
    arr[idx] = value
    const next = { ...sets, [e.id]: arr }
    const started = startedAt || Date.now()
    setSets(next)
    setStartedAt(started)
    setPicking(null)
    saveWip({ workoutId: id, startedAt: started, sets: next })

    const allDone = session.exercises.every((x) => {
      const a = next[x.id] || []
      return Array.from({ length: x.sets }, (_, i) => a[i]).every(Boolean)
    })
    if (value && !allDone) {
      setRest({ endAt: Date.now() + e.rest * 1000, total: e.rest, over: false })
      setNow(Date.now())
    }
  }

  const applyWeight = (exId, w) => {
    const nw = { ...weights, [exId]: w }
    setWeights(nw)
    saveWeights(nw)
  }

  // ---- свои изменения тренировки ----
  const updateExercises = (list) => onCustomize(session.id, { exercises: list })
  const patchEx = (idx, patch) =>
    updateExercises(session.exercises.map((x, i) => (i === idx ? { ...x, ...patch } : x)))
  const moveEx = (idx, dir) => {
    const list = [...session.exercises]
    const j = idx + dir
    if (j < 0 || j >= list.length) return
    ;[list[idx], list[j]] = [list[j], list[idx]]
    updateExercises(list)
  }
  const removeEx = (idx) => {
    if (session.exercises.length <= 1) {
      window.alert(t('cannotRemove'))
      return
    }
    updateExercises(session.exercises.filter((_, i) => i !== idx))
  }
  const pickExercise = (ex) => {
    const nb = buildExercise(ex, profile.goal, profile.level)
    if (picker.mode === 'add') {
      updateExercises([...session.exercises, nb])
    } else {
      const old = session.exercises[picker.index]
      const merged = { ...nb, sets: old.sets, rest: old.rest }
      if (old.reps && nb.reps) merged.reps = old.reps
      if (old.seconds && nb.seconds) merged.seconds = old.seconds
      updateExercises(session.exercises.map((x, i) => (i === picker.index ? merged : x)))
    }
    setPicker(null)
  }

  const finish = () => {
    if (doneSets === 0) return
    const doneEx = session.exercises.filter((e) => getSets(e).every(Boolean)).length
    if (doneEx < session.exercises.length && !window.confirm(t('finishConfirm'))) return

    let tonnage = 0
    const newWeights = { ...weights }
    const results = []

    const exercises = session.exercises.map((e) => {
      const w = getWeight(weights, e.id)
      const kg = totalKg(e.id, w)
      const ratings = getSets(e)
      const n = ratings.filter(Boolean).length
      if (kg > 0 && e.reps) tonnage += kg * e.reps * n

      const kind = weightKind(e.id)
      if (kind !== 'bw' && n > 0) {
        let status = 'stay'
        let to = kg
        if (n < e.sets) {
          status = 'partial'
        } else if (ratings.every((r) => r === 'easy')) {
          const nw = progressWeight(e.id, w)
          newWeights[e.id] = nw
          to = totalKg(e.id, nw)
          status = 'up'
        }
        results.push({ id: e.id, status, from: kg, to })
      }
      return { id: e.id, kg, reps: e.reps || null, seconds: e.seconds || null, sets: ratings }
    })

    saveWeights(newWeights)
    setWeights(newWeights)

    const durationSec = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0
    onFinish({
      id: Date.now(),
      workoutId: session.id,
      type: session.type,
      variant: session.variant,
      catalogId: session.catalogId || null,
      name: session.name || '',
      dateKey: dateKey(),
      durationSec,
      doneCount: doneEx,
      total: session.exercises.length,
      setsDone: doneSets,
      tonnage: Math.round(tonnage),
      exercises,
    })
    setRest(null)
    setSummary({ tonnage: Math.round(tonnage), durationSec, setsDone: doneSets, results })
  }

  const remaining = rest ? Math.max(0, Math.ceil((rest.endAt - now) / 1000)) : 0

  if (summary) {
    const mins = summary.durationSec > 0 ? Math.max(1, Math.round(summary.durationSec / 60)) : 0
    const after = nextSession(plan, new Date(Date.now() + 86400000))
    const fmtLong = (off) => {
      const d = new Date()
      d.setDate(d.getDate() + off)
      const str = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
      return str.charAt(0).toUpperCase() + str.slice(1)
    }
    const nextOff = after ? after.offset + 1 : 0
    const rel =
      nextOff === 1 ? t('tomorrow') : t('inDays') + ' ' + nextOff + ' ' + t('daysShort')
    return (
      <div className="fade">
        {summary.results.some((r) => r.status === 'up') && <Confetti />}
        <h1 className="q">{t('summaryTitle')} 🎉</h1>
        <div className="stats">
          <div className="stat">
            <b>{summary.tonnage}</b>
            <span>{t('tonnageLbl')}</span>
          </div>
          <div className="stat">
            <b>{summary.setsDone}</b>
            <span>{t('setsWord')}</span>
          </div>
          <div className="stat">
            <b>{mins || '–'}</b>
            <span>{t('min')}</span>
          </div>
        </div>

        {summary.results.length > 0 && (
          <>
            <h2 className="section-title" style={{ marginTop: 20 }}>
              {t('nextTime')}
            </h2>
            {summary.results.map((r) => (
              <div key={r.id} className={'res-row ' + r.status}>
                <div className="res-name">{EX_BY_ID[r.id].n[lang]}</div>
                <div className="res-info">
                  {r.status === 'up' &&
                    '⬆️ ' + t('weightUp') + ': ' + fmtKg(r.from) + ' → ' + fmtKg(r.to) + ' ' + t('kg')}
                  {r.status === 'stay' &&
                    '➡️ ' + t('stayWeight') + ': ' + fmtKg(r.from) + ' ' + t('kg')}
                  {r.status === 'partial' &&
                    '➡️ ' + t('partialSets') + ' · ' + fmtKg(r.from) + ' ' + t('kg')}
                </div>
              </div>
            ))}
            <p className="hint" style={{ marginTop: 12 }}>
              {t('ruleHint')}
            </p>
          </>
        )}

        {after && (
          <div className="next-card" style={{ marginTop: 20 }}>
            <div className="notif-label">{t('nextIs')}</div>
            <b>{workoutTitle(after.session, t)}</b> · {fmtLong(nextOff)} · {rel}
            <div className="hint" style={{ margin: '6px 0 0' }}>
              {t('restRec')}
            </div>
          </div>
        )}
        <button
          className="btn ghost wide"
          style={{ marginTop: 12 }}
          onClick={() =>
            shareCard({
              title: workoutTitle(session, t),
              stats: [
                { value: String(summary.tonnage), label: t('tonnageLbl') },
                { value: String(summary.setsDone), label: t('setsWord') },
                { value: mins ? String(mins) : '–', label: t('min') },
              ],
              footer: new Date().toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB'),
            })
          }
        >
          📤 {t('shareBtn')}
        </button>
        <button className="btn primary wide" style={{ marginTop: 12 }} onClick={() => nav('/workouts')}>
          {t('summaryDone')}
        </button>
      </div>
    )
  }

  return (
    <div className={'fade' + (edit ? ' editing' : '')}>
      <button className="back-link" onClick={() => nav('/workouts')}>
        ‹ {t('back')}
      </button>

      <div className="title-row">
        <h1 className="q" style={{ margin: 0 }}>
          {workoutTitle(session, t)}
        </h1>
        <div className="title-btns">
          <button className="edit-toggle" onClick={music.openModal} aria-label={t('musicTitle')}>
            🎵
          </button>
          <button className={'edit-toggle' + (edit ? ' on' : '')} onClick={() => setEdit(!edit)}>
            {edit ? '✓ ' + t('editDone') : '✏️ ' + t('editWorkout')}
          </button>
        </div>
      </div>
      <div className="chips">
        <span className="chip">
          ~{session.minutes} {t('min')}
        </span>
        <span className="chip">{t('lvlS_' + session.level)}</span>
        <span className="chip">
          {t('doneLbl')} {doneSets} / {totalSets}
        </span>
      </div>
      <div className="progress slim">
        <div className="progress-bar" style={{ width: (doneSets / totalSets) * 100 + '%' }} />
      </div>

      {!edit && warm.length > 0 && (
        <div className={'care-card' + (careDone.warm ? ' done' : '')}>
          <div className="care-head">
            <span className="care-ico">🔥</span>
            <div>
              <div className="care-title">{t('warmTitle')}</div>
              <div className="care-sub">{warm.map((x) => x.name[lang]).join(' · ')}</div>
            </div>
          </div>
          <button className="btn ghost care-btn" onClick={() => setGuided('warm')}>
            {careDone.warm ? '✓ ' : '▶ '}
            {t('careStart')} · ~{careMinutes(warm)} {t('min')}
          </button>
        </div>
      )}

      {session.exercises.map((e, idx) => {
        const ex = EX_BY_ID[e.id]
        const arr = getSets(e)
        const isDone = arr.every(Boolean)
        const kinds = weightKinds(e.id)
        const w = getWeight(weights, e.id)
        const amount = e.seconds ? e.seconds + ' ' + t('sec') : e.reps
        const pick = picking && picking.exId === e.id ? picking : null

        return (
          <div key={e.id} className={'ex-card ex2' + (isDone ? ' done' : '')}>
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

              {edit && (
                <div className="ex-edit">
                  <div className="ee-grid">
                    <EditStep
                      label={t('setsLbl')}
                      value={e.sets}
                      step={1}
                      min={1}
                      max={10}
                      onChange={(v) => patchEx(idx, { sets: v })}
                    />
                    {e.seconds ? (
                      <EditStep
                        label={t('secLbl')}
                        value={e.seconds}
                        step={5}
                        min={5}
                        max={600}
                        onChange={(v) => patchEx(idx, { seconds: v })}
                      />
                    ) : (
                      <EditStep
                        label={t('repsLbl')}
                        value={e.reps}
                        step={1}
                        min={1}
                        max={50}
                        onChange={(v) => patchEx(idx, { reps: v })}
                      />
                    )}
                    <EditStep
                      label={t('restLbl')}
                      value={e.rest}
                      step={15}
                      min={0}
                      max={600}
                      onChange={(v) => patchEx(idx, { rest: v })}
                    />
                  </div>
                  <div className="ee-btns">
                    <button disabled={idx === 0} onClick={() => moveEx(idx, -1)}>
                      ↑
                    </button>
                    <button
                      disabled={idx === session.exercises.length - 1}
                      onClick={() => moveEx(idx, 1)}
                    >
                      ↓
                    </button>
                    <button className="grow" onClick={() => setPicker({ mode: 'replace', index: idx, muscle: ex.m })}>
                      ⇄ {t('replaceEx')}
                    </button>
                    <button className="danger" onClick={() => removeEx(idx)}>
                      🗑
                    </button>
                  </div>
                </div>
              )}

              {kinds.length > 0 && (
                <div className="wrow">
                  <div className="wrow-info">
                    <span className="wrow-lbl">{t('weightLbl')}</span>
                    <b>
                      {fmtKg(totalKg(e.id, w))} {t('kg')}
                    </b>
                  </div>
                  <button className="wrow-btn" onClick={() => setEditing(e.id)}>
                    ⚖️ {t('changeWeight')}
                  </button>
                </div>
              )}

              <div className="setsrow">
                {arr.map((r, i) => (
                  <button
                    key={i}
                    className={
                      'setbtn' +
                      (r ? ' on ' + r : '') +
                      (pick && pick.idx === i ? ' sel' : '')
                    }
                    onClick={() =>
                      e.seconds && !r
                        ? setTimerFor({ e, idx: i })
                        : setPicking({ exId: e.id, idx: i })
                    }
                  >
                    {r ? RATE_ICON[r] : i + 1}
                  </button>
                ))}
              </div>

              {pick && (
                <div className="picker">
                  <div className="picker-q">
                    {t('setLbl')} {pick.idx + 1}: {t('rateQ')}
                  </div>
                  <div className="rates">
                    {RATES.map((r) => (
                      <button
                        key={r}
                        className={'rate ' + r}
                        onClick={() => setRating(e, pick.idx, r)}
                      >
                        <span>{RATE_ICON[r]}</span>
                        {t('rate_' + r)}
                      </button>
                    ))}
                  </div>
                  <div className="picker-links">
                    {arr[pick.idx] && (
                      <button className="linkbtn" onClick={() => setRating(e, pick.idx, null)}>
                        {t('undoSet')}
                      </button>
                    )}
                    <button className="linkbtn" onClick={() => setPicking(null)}>
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>

            <ExerciseFigure exId={e.id} />
          </div>
        )
      })}

      {!edit && stretch.length > 0 && (
        <div className={'care-card' + (careDone.stretch ? ' done' : '')}>
          <div className="care-head">
            <span className="care-ico">🧘</span>
            <div>
              <div className="care-title">{t('stretchTitle')}</div>
              <div className="care-sub">{stretch.map((x) => x.name[lang]).join(' · ')}</div>
            </div>
          </div>
          <button className="btn ghost care-btn" onClick={() => setGuided('stretch')}>
            {careDone.stretch ? '✓ ' : '▶ '}
            {t('careStart')} · ~{careMinutes(stretch)} {t('min')}
          </button>
        </div>
      )}

      {edit && (
        <div className="edit-actions">
          <button className="btn ghost" onClick={() => setPicker({ mode: 'add', muscle: 'all' })}>
            ＋ {t('addEx')}
          </button>
          <button className="btn ghost" onClick={() => setCatalogOpen(true)}>
            📚 {t('catalogBtn')}
          </button>
          {session.custom && (
            <button
              className="btn ghost"
              onClick={() => {
                if (window.confirm(t('resetConfirm'))) onResetDay(session.id)
              }}
            >
              ↺ {t('resetDay')}
            </button>
          )}
        </div>
      )}

      {picker && (
        <ExercisePicker
          profile={profile}
          initialMuscle={picker.muscle}
          onPick={pickExercise}
          onClose={() => setPicker(null)}
        />
      )}

      {catalogOpen && (
        <CatalogModal
          plan={plan}
          targetId={session.id}
          onPick={onApplyTemplate}
          onClose={() => setCatalogOpen(false)}
        />
      )}

      {timerFor && (
        <GuidedTimer
          items={[
            {
              exId: timerFor.e.id,
              name: EX_BY_ID[timerFor.e.id].n[lang],
              tip: EX_BY_ID[timerFor.e.id].tip[lang],
              seconds: timerFor.e.seconds,
            },
          ]}
          onClose={() => setTimerFor(null)}
          onDone={() => {
            setPicking({ exId: timerFor.e.id, idx: timerFor.idx })
            setTimerFor(null)
          }}
        />
      )}

      {guided && (
        <GuidedTimer
          items={careItems(guided === 'warm' ? warm : stretch)}
          onClose={() => setGuided(null)}
          onDone={() => {
            setCareDone((c) => ({ ...c, [guided]: true }))
            setGuided(null)
          }}
        />
      )}

      {editing && (
        <WeightModal
          key={editing}
          exId={editing}
          value={getWeight(weights, editing)}
          onClose={() => setEditing(null)}
          onApply={(nw) => {
            applyWeight(editing, nw)
            setEditing(null)
          }}
        />
      )}

      <div className="sticky-actions">
        {rest && (
          <div className={'rest' + (rest.over ? ' over' : '')}>
            {rest.over ? (
              <div className="rest-text">{t('restOver')}</div>
            ) : (
              <div className="rest-main">
                <div className="rest-label">{t('rest')}</div>
                <div className="rest-time">{fmtTime(remaining)}</div>
                <div className="rest-bar">
                  <div style={{ width: Math.min(100, (remaining / rest.total) * 100) + '%' }} />
                </div>
              </div>
            )}
            <div className="rest-btns">
              {!rest.over && (
                <button
                  onClick={() =>
                    setRest({ ...rest, endAt: rest.endAt + 15000, total: rest.total + 15 })
                  }
                >
                  {t('plus15')}
                </button>
              )}
              <button onClick={() => setRest(null)}>{rest.over ? 'OK' : t('skip')}</button>
            </div>
          </div>
        )}
        <button
          className="btn primary wide"
          style={{ marginTop: 0 }}
          disabled={doneSets === 0}
          onClick={finish}
        >
          {t('finishWorkout')}
        </button>
      </div>
    </div>
  )
}

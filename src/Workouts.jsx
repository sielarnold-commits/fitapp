import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CatalogModal from './CatalogModal.jsx'
import InstallBanner from './InstallBanner.jsx'
import { useLang } from './i18n.jsx'
import { nextSession, upcomingSessions, workoutTitle, weekdayNum } from './plan.js'
import { dateKey, loadWip } from './history.js'
import { coachMessage } from './coach.js'
import { computeStats } from './stats.js'
import { loadNotif } from './notify.js'

function Ring({ value, max }) {
  const r = 22
  const c = 2 * Math.PI * r
  const p = Math.min(1, max ? value / max : 0)
  return (
    <svg width="56" height="56" viewBox="0 0 56 56">
      <circle cx="28" cy="28" r={r} fill="none" stroke="#26262e" strokeWidth="6" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke="#c6ff3d"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - p)}
        transform="rotate(-90 28 28)"
      />
    </svg>
  )
}

export default function Workouts({ profile, plan, history, onApplyTemplate }) {
  const { lang, t } = useLang()
  const nav = useNavigate()
  const [catalogOpen, setCatalogOpen] = useState(false)

  const st = computeStats(history, profile)
  const nxt = nextSession(plan)
  if (!nxt) return null
  const { session, offset } = nxt

  const doneToday =
    offset === 0 &&
    history.some((h) => h.dateKey === dateKey() && h.workoutId === session.id)
  const wip = loadWip()
  const inProgress = !!wip && wip.workoutId === session.id
  const later = upcomingSessions(plan, session)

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
  const rel = (off) =>
    off === 0
      ? t('today')
      : off === 1
        ? t('tomorrow')
        : t('inDays') + ' ' + off + ' ' + t('daysShort')
  const offOf = (s) => ((s.day - weekdayNum() + 7) % 7) || 7

  const after = doneToday ? nextSession(plan, new Date(Date.now() + 86400000)) : null
  const heroTag =
    offset === 0 ? t('today') : t('nextIs') + ': ' + fmtLong(offset) + ' · ' + rel(offset)

  let btnText = t('startWorkout')
  if (doneToday) btnText = '✓ ' + t('doneToday')
  else if (inProgress) btnText = t('continueWorkout')

  const coach = coachMessage(lang, {
    history,
    doneToday,
    isTrainingToday: offset === 0,
    why: profile.why,
    tone: loadNotif().tone,
    dateKey: dateKey(),
  })

  return (
    <div className="fade">
      <InstallBanner />
      <h1 className="hello">{t('hello')}</h1>
      <p className="hello-goal">
        {t('yourGoal')}: <b>{t('goal_' + profile.goal)}</b>
      </p>

      <div className="strip">
        <div className="strip-card">
          <div className="strip-ico">🔥</div>
          <div>
            <div className="strip-num">{st.streak}</div>
            <div className="strip-lbl">{t('streakLbl')}</div>
          </div>
        </div>
        <div className="strip-card">
          <div className="ring">
            <Ring value={st.weekDone} max={st.weekGoal} />
            <span>
              {st.weekDone}/{st.weekGoal}
            </span>
          </div>
          <div className="strip-lbl">{t('weekLbl')}</div>
        </div>
      </div>

      <div className="coach">
        <div className="coach-ava">🥊</div>
        <div>
          <div className="coach-name">{lang === 'ru' ? 'ТРЕНЕР' : 'COACH'}</div>
          <div className="coach-text">{coach.text}</div>
          {coach.why && <div className="coach-why">{coach.why}</div>}
        </div>
      </div>

      <div className="hero">
        <div className="hero-tag">
          {heroTag}
        </div>
        <div className="hero-title">{workoutTitle(session, t)}</div>
        <div className="chips">
          <span className="chip">
            {session.exercises.length} {t('exercisesCount')}
          </span>
          <span className="chip">
            ~{session.minutes} {t('min')}
          </span>
          <span className="chip">{t('lvlS_' + session.level)}</span>
        </div>
        <button
          className="btn dark wide"
          disabled={doneToday}
          onClick={() => nav('/workouts/' + session.id)}
        >
          {btnText}
        </button>
      </div>

      {after && (
        <div className="next-card">
          <div className="notif-label">{t('nextIs')}</div>
          <b>{workoutTitle(after.session, t)}</b> · {fmtLong(after.offset + 1)} · {rel(after.offset + 1)}
          <div className="hint" style={{ margin: '6px 0 0' }}>
            {t('restRec')}
          </div>
        </div>
      )}

      <h2 className="section-title" style={{ marginTop: 24 }}>
        {t('upNext')}
      </h2>
      {later.map((s) => (
        <button key={s.id} className="list-row" onClick={() => nav('/workouts/' + s.id)}>
          <span className="list-day">{t('d' + s.day)}</span>
          <span className="list-main">
            <span className="list-title">{workoutTitle(s, t)}</span>
            <span className="list-sub">
              {rel(offOf(s))} · {s.exercises.length} {t('exercisesCount')} · ~{s.minutes} {t('min')}
            </span>
          </span>
          <span className="list-arrow">›</span>
        </button>
      ))}

      <button className="btn ghost wide" onClick={() => setCatalogOpen(true)}>
        📚 {t('catalogBtn')}
      </button>

      {catalogOpen && (
        <CatalogModal plan={plan} onPick={onApplyTemplate} onClose={() => setCatalogOpen(false)} />
      )}

      <p className="total-line">
        {t('totalDone')}: <b>{history.length}</b>
      </p>
    </div>
  )
}

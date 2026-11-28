import { useNavigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { nextSession, upcomingSessions, workoutTitle } from './plan.js'
import { dateKey, loadWip } from './history.js'
import { coachMessage } from './coach.js'

export default function Workouts({ profile, plan, history }) {
  const { lang, t } = useLang()
  const nav = useNavigate()

  const nxt = nextSession(plan)
  if (!nxt) return null
  const { session, offset } = nxt

  const doneToday =
    offset === 0 &&
    history.some((h) => h.dateKey === dateKey() && h.workoutId === session.id)
  const wip = loadWip()
  const inProgress = !!wip && wip.workoutId === session.id
  const later = upcomingSessions(plan, session)

  let btnText = t('startWorkout')
  if (doneToday) btnText = '✓ ' + t('doneToday')
  else if (inProgress) btnText = t('continueWorkout')

  const coach = coachMessage(lang, {
    history,
    doneToday,
    isTrainingToday: offset === 0,
    why: profile.why,
    dateKey: dateKey(),
  })

  return (
    <div className="fade">
      <h1 className="hello">{t('hello')}</h1>
      <p className="hello-goal">
        {t('yourGoal')}: <b>{t('goal_' + profile.goal)}</b>
      </p>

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
          {offset === 0 ? t('today') : t('nextWorkout') + ' · ' + t('d' + session.day)}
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

      <h2 className="section-title" style={{ marginTop: 24 }}>
        {t('upNext')}
      </h2>
      {later.map((s) => (
        <button key={s.id} className="list-row" onClick={() => nav('/workouts/' + s.id)}>
          <span className="list-day">{t('d' + s.day)}</span>
          <span className="list-main">
            <span className="list-title">{workoutTitle(s, t)}</span>
            <span className="list-sub">
              {s.exercises.length} {t('exercisesCount')} · ~{s.minutes} {t('min')}
            </span>
          </span>
          <span className="list-arrow">›</span>
        </button>
      ))}

      <p className="total-line">
        {t('totalDone')}: <b>{history.length}</b>
      </p>
    </div>
  )
}

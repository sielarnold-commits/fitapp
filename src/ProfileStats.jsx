import { useLang } from './i18n.jsx'
import { computeStats, calendar, metAchievements, ACHIEVEMENTS, loadAch, progressOf } from './stats.js'

export default function ProfileStats({ history, profile }) {
  const { t } = useLang()
  const s = computeStats(history, profile)
  const cells = calendar(history, profile)

  const earned = { ...(loadAch() || {}) }
  metAchievements(s).forEach((id) => {
    if (!(id in earned)) earned[id] = ''
  })
  const earnedCount = ACHIEVEMENTS.filter((a) => a.id in earned).length

  const span = s.level.next - s.level.base
  const xpLeft = Math.max(0, s.level.next - s.xp)
  const pct = Math.min(100, Math.round(((s.xp - s.level.base) / span) * 100))

  const open = ACHIEVEMENTS.filter((a) => !(a.id in earned))
    .map((a) => ({ a, p: progressOf(a, s) }))
    .sort((x, y) => y.p.frac - x.p.frac)
  const nextGoal = open[0]

  return (
    <div className="fade">
      <div className="level-card">
        <div className="level-top">
          <div className="level-num">
            {t('levelLbl')} {s.level.level}
          </div>
          <div className="level-xp">
            {s.xp} / {s.level.next} XP
          </div>
        </div>
        <div className="xp-bar">
          <div style={{ width: pct + '%' }} />
        </div>
        <div className="level-left">
          {t('xpLeft')}: <b>{xpLeft} XP</b>
        </div>
      </div>

      {nextGoal && (
        <div className="next-goal">
          <div className="ng-top">
            <span className="ng-ico">{nextGoal.a.icon}</span>
            <div>
              <div className="ng-lbl">{t('achNext')}</div>
              <div className="ng-name">{t('ach_' + nextGoal.a.id)}</div>
            </div>
            <div className="ng-count">
              {nextGoal.p.val} / {nextGoal.p.goal}
            </div>
          </div>
          <div className="xp-bar">
            <div style={{ width: Math.round(nextGoal.p.frac * 100) + '%' }} />
          </div>
          <div className="ng-left">
            {t('achLeft')}: <b>{nextGoal.p.left} {t('unit_' + nextGoal.a.unit)}</b>
          </div>
        </div>
      )}

      <div className="stats" style={{ marginTop: 12 }}>
        <div className="stat">
          <b>{s.workouts}</b>
          <span>{t('stWorkouts')}</span>
        </div>
        <div className="stat">
          <b>{s.tonnage}</b>
          <span>{t('tonnageLbl')}</span>
        </div>
        <div className="stat">
          <b>{s.sets}</b>
          <span>{t('stSets')}</span>
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 24 }}>
        {t('calTitle')}
      </h2>
      <div className="cal">
        <div className="cal-head">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <span key={d}>{t('d' + d)}</span>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((c) => (
            <div
              key={c.key}
              className={
                'cal-day' +
                (c.on ? ' on' : '') +
                (c.future ? ' fut' : '') +
                (c.planned && !c.on ? ' plan' : '') +
                (c.today ? ' today' : '')
              }
            >
              {c.num}
            </div>
          ))}
        </div>
        <div className="cal-legend">
          <span className="lg on" /> {t('calDone')}
          <span className="lg plan" /> {t('calPlan')}
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 24 }}>
        {t('achTitle')} · {earnedCount}/{ACHIEVEMENTS.length}
      </h2>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const done = a.id in earned
          const p = progressOf(a, s)
          return (
            <div key={a.id} className={'ach' + (done ? '' : ' locked')}>
              <div className="ach-ico">{a.icon}</div>
              <div className="ach-body">
                <div className="ach-name">{t('ach_' + a.id)}</div>
                <div className="ach-desc">{t('achd_' + a.id)}</div>
                {done ? (
                  <div className="ach-done">✓ {t('achDoneMark')}</div>
                ) : (
                  <>
                    <div className="ach-bar">
                      <div style={{ width: Math.round(p.frac * 100) + '%' }} />
                    </div>
                    <div className="ach-count">
                      {p.val} / {p.goal}
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

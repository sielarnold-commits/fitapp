import { useLang } from './i18n.jsx'
import { computeStats, heatmap, metAchievements, ACHIEVEMENTS, loadAch } from './stats.js'

export default function ProfileStats({ history, profile }) {
  const { t } = useLang()
  const s = computeStats(history, profile)
  const weeks = heatmap(history, profile)

  const earned = { ...(loadAch() || {}) }
  metAchievements(s).forEach((id) => {
    if (!(id in earned)) earned[id] = ''
  })
  const earnedCount = ACHIEVEMENTS.filter((a) => a.id in earned).length

  const span = s.level.next - s.level.base
  const pct = Math.min(100, Math.round(((s.xp - s.level.base) / span) * 100))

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
      </div>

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
        {t('heatTitle')}
      </h2>
      <div className="heat">
        {weeks.flat().map((c) => (
          <i
            key={c.key}
            title={c.key}
            className={c.future ? 'fut' : c.on ? 'on' : c.planned ? 'plan' : ''}
          />
        ))}
      </div>

      <h2 className="section-title" style={{ marginTop: 24 }}>
        {t('achTitle')} · {earnedCount}/{ACHIEVEMENTS.length}
      </h2>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const done = a.id in earned
          return (
            <div key={a.id} className={'ach' + (done ? '' : ' locked')}>
              <div className="ach-ico">{a.icon}</div>
              <div>
                <div className="ach-name">{t('ach_' + a.id)}</div>
                <div className="ach-desc">{t('achd_' + a.id)}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

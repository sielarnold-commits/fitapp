import { useLang } from './i18n.jsx'

export default function Progress({ history }) {
  const { t } = useLang()

  if (history.length === 0) {
    return (
      <div className="placeholder">
        <div className="placeholder-icon">📈</div>
        <p>{t('noHistory')}</p>
      </div>
    )
  }

  return (
    <div className="fade">
      <h2 className="section-title">{t('histTitle')}</h2>
      {history.map((h) => {
        const title = t('type_' + h.type) + (h.variant ? ' ' + h.variant : '')
        const date = h.dateKey.split('-').reverse().slice(0, 2).join('.')
        const mins = h.durationSec > 0 ? Math.max(1, Math.round(h.durationSec / 60)) : 0
        return (
          <div key={h.id} className="list-row static">
            <span className="list-day">{date}</span>
            <span className="list-main">
              <span className="list-title">{title}</span>
              <span className="list-sub">
                {h.doneCount} / {h.total} {t('exercisesCount')}
                {mins ? ' · ' + mins + ' ' + t('min') : ''}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

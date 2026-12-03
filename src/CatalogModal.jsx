import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { TEMPLATES, workoutTitle } from './plan.js'

export default function CatalogModal({ plan, targetId, onPick, onClose }) {
  const { t } = useLang()
  const [chosen, setChosen] = useState(null)

  const apply = (tplId, dayId) => {
    if (window.confirm(t('catalogConfirm'))) {
      onPick(tplId, dayId)
      onClose()
    }
  }

  const choose = (tplId) => {
    if (targetId) apply(tplId, targetId)
    else setChosen(tplId)
  }

  return (
    <div className="wm-overlay" onClick={onClose}>
      <div className="wm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="wm-head">
          <div className="wm-title">
            <h2>{chosen ? t('catalogPickDay') : t('catalogTitle')}</h2>
            {chosen && <p>{t('cat_' + chosen)}</p>}
          </div>
          <button className="wm-close" onClick={onClose} aria-label={t('wmClose')}>
            ✕
          </button>
        </div>

        {!chosen &&
          TEMPLATES.map((tpl) => (
            <button key={tpl.id} className="cat-item" onClick={() => choose(tpl.id)}>
              <span className="cat-ico">{tpl.icon}</span>
              <span className="cat-main">
                <span className="cat-name">{t('cat_' + tpl.id)}</span>
                <span className="cat-desc">{t('catd_' + tpl.id)}</span>
              </span>
              <span className="list-arrow">›</span>
            </button>
          ))}

        {chosen &&
          [...plan]
            .sort((a, b) => a.day - b.day)
            .map((s) => (
              <button key={s.id} className="cat-item" onClick={() => apply(chosen, s.id)}>
                <span className="list-day">{t('d' + s.day)}</span>
                <span className="cat-main">
                  <span className="cat-name">{workoutTitle(s, t)}</span>
                  <span className="cat-desc">
                    {s.exercises.length} {t('exercisesCount')} · ~{s.minutes} {t('min')}
                  </span>
                </span>
                <span className="list-arrow">›</span>
              </button>
            ))}
      </div>
    </div>
  )
}

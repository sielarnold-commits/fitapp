import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { EXERCISES, isAvailable } from './exercises.js'

const MUSCLES = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core']

export default function ExercisePicker({ profile, initialMuscle, onPick, onClose }) {
  const { lang, t } = useLang()
  const [muscle, setMuscle] = useState(initialMuscle || 'all')

  const list = EXERCISES.filter(
    (ex) =>
      isAvailable(ex, profile.equipment || []) && (muscle === 'all' || ex.m === muscle)
  )

  return (
    <div className="wm-overlay" onClick={onClose}>
      <div className="wm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="wm-head">
          <div className="wm-title">
            <h2>{t('pickEx')}</h2>
          </div>
          <button className="wm-close" onClick={onClose} aria-label={t('wmClose')}>
            ✕
          </button>
        </div>

        <div className="exchips" style={{ marginBottom: 12 }}>
          {['all', ...MUSCLES].map((m) => (
            <button
              key={m}
              className={'exchip' + (m === muscle ? ' active' : '')}
              onClick={() => setMuscle(m)}
            >
              {m === 'all' ? t('allLbl') : t('m_' + m)}
            </button>
          ))}
        </div>

        {list.length === 0 && <p className="hint">{t('noEx')}</p>}
        {list.map((ex) => (
          <button key={ex.id} className="cat-item" onClick={() => onPick(ex)}>
            <span className="cat-main">
              <span className="cat-name">{ex.n[lang]}</span>
              <span className="cat-desc">
                {t('m_' + ex.m)} · {ex.eq.length === 0 ? t('exBodyweight') : t('exWeighted')}
              </span>
            </span>
            <span className="list-arrow">＋</span>
          </button>
        ))}
      </div>
    </div>
  )
}

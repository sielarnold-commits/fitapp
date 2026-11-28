import { useState } from 'react'
import { useLang } from './i18n.jsx'

const GOALS = [
  { id: 'mass', icon: '💪' },
  { id: 'lose', icon: '🔥' },
  { id: 'shape', icon: '🧘' },
  { id: 'strength', icon: '🏆' },
]
const LEVELS = [
  { id: 'beginner', icon: '🌱' },
  { id: 'mid', icon: '⚡' },
  { id: 'pro', icon: '🦾' },
]
const PLACES = [
  { id: 'gym', icon: '🏢' },
  { id: 'home', icon: '🏠' },
  { id: 'outdoor', icon: '🌳' },
]
const EQUIP_HOME = [
  { id: 'barbell', icon: '🏋️' },
  { id: 'dumbbells', icon: '🔩' },
  { id: 'bench', icon: '🛋️' },
  { id: 'pullup', icon: '🧗' },
  { id: 'bands', icon: '🎗️' },
  { id: 'kettlebell', icon: '🔔' },
  { id: 'backpack', icon: '🎒' },
  { id: 'bottles', icon: '💧' },
  { id: 'none', icon: '🙌' },
]
const EQUIP_OUTDOOR = EQUIP_HOME.filter((e) =>
  ['pullup', 'bands', 'backpack', 'bottles', 'none'].includes(e.id)
)
const DAYS = [1, 2, 3, 4, 5, 6, 7]

function Choice({ selected, icon, label, onClick }) {
  return (
    <button className={'choice' + (selected ? ' selected' : '')} onClick={onClick}>
      <span className="choice-icon">{icon}</span>
      <span className="choice-label">{label}</span>
    </button>
  )
}

export default function Onboarding({ onFinish }) {
  const { lang, setLang, t } = useLang()
  const [step, setStep] = useState(0)
  const [a, setA] = useState({
    goal: null,
    level: null,
    place: null,
    equipment: [],
    days: [],
    why: '',
  })

  const steps = ['goal', 'level', 'place']
  if (a.place && a.place !== 'gym') steps.push('equipment')
  steps.push('days', 'why')

  const current = steps[step]
  const isLast = step === steps.length - 1

  const valid = {
    goal: !!a.goal,
    level: !!a.level,
    place: !!a.place,
    equipment: a.equipment.length > 0,
    days: a.days.length >= 2,
    why: true,
  }[current]

  const toggleEquip = (id) => {
    setA((prev) => {
      if (id === 'none') return { ...prev, equipment: prev.equipment.includes('none') ? [] : ['none'] }
      const without = prev.equipment.filter((e) => e !== 'none')
      return {
        ...prev,
        equipment: without.includes(id) ? without.filter((e) => e !== id) : [...without, id],
      }
    })
  }

  const toggleDay = (d) => {
    setA((prev) => ({
      ...prev,
      days: prev.days.includes(d) ? prev.days.filter((x) => x !== d) : [...prev.days, d].sort(),
    }))
  }

  const goNext = () => {
    if (!valid) return
    if (isLast) {
      onFinish({
        ...a,
        equipment: a.place === 'gym' ? ['gym_full'] : a.equipment,
        why: a.why.trim(),
        createdAt: new Date().toISOString(),
      })
    } else {
      setStep(step + 1)
    }
  }

  return (
    <div className="app">
      <header className="topbar onb-top">
        <span>{t('appName')}</span>
        <div className="mini-lang">
          <button className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>RU</button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button>
        </div>
      </header>

      <div className="progress">
        <div className="progress-bar" style={{ width: ((step + 1) / steps.length) * 100 + '%' }} />
      </div>

      <main className="content">
        {current === 'goal' && (
          <>
            <h1 className="q">{t('qGoal')}</h1>
            {GOALS.map((o) => (
              <Choice key={o.id} icon={o.icon} label={t('goal_' + o.id)}
                selected={a.goal === o.id} onClick={() => setA({ ...a, goal: o.id })} />
            ))}
          </>
        )}

        {current === 'level' && (
          <>
            <h1 className="q">{t('qLevel')}</h1>
            {LEVELS.map((o) => (
              <Choice key={o.id} icon={o.icon} label={t('level_' + o.id)}
                selected={a.level === o.id} onClick={() => setA({ ...a, level: o.id })} />
            ))}
          </>
        )}

        {current === 'place' && (
          <>
            <h1 className="q">{t('qPlace')}</h1>
            {PLACES.map((o) => (
              <Choice key={o.id} icon={o.icon} label={t('place_' + o.id)}
                selected={a.place === o.id}
                onClick={() => setA({ ...a, place: o.id, equipment: [] })} />
            ))}
          </>
        )}

        {current === 'equipment' && (
          <>
            <h1 className="q">{t('qEquip')}</h1>
            <p className="hint">{t('qEquipHint')}</p>
            {(a.place === 'home' ? EQUIP_HOME : EQUIP_OUTDOOR).map((o) => (
              <Choice key={o.id} icon={o.icon} label={t('eq_' + o.id)}
                selected={a.equipment.includes(o.id)} onClick={() => toggleEquip(o.id)} />
            ))}
          </>
        )}

        {current === 'days' && (
          <>
            <h1 className="q">{t('qDays')}</h1>
            <p className="hint">{t('qDaysHint')}</p>
            <div className="days">
              {DAYS.map((d) => (
                <button key={d} className={'day' + (a.days.includes(d) ? ' selected' : '')}
                  onClick={() => toggleDay(d)}>
                  {t('d' + d)}
                </button>
              ))}
            </div>
          </>
        )}

        {current === 'why' && (
          <>
            <h1 className="q">{t('qWhy')}</h1>
            <p className="hint">{t('qWhyHint')}</p>
            <textarea className="textarea" rows={4} maxLength={140}
              placeholder={t('whyPlaceholder')} value={a.why}
              onChange={(e) => setA({ ...a, why: e.target.value })} />
          </>
        )}
      </main>

      <div className="onb-footer">
        {step > 0 && (
          <button className="btn ghost" onClick={() => setStep(step - 1)}>{t('back')}</button>
        )}
        <button className="btn primary" disabled={!valid} onClick={goNext}>
          {isLast ? t('finish') : t('next')}
        </button>
      </div>
    </div>
  )
}
import { useState, useMemo } from 'react'
import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import Onboarding from './Onboarding.jsx'
import Workouts from './Workouts.jsx'
import Workout from './Workout.jsx'
import Progress from './Progress.jsx'
import Measures from './Measures.jsx'
import { loadProfile, saveProfile, clearProfile } from './store.js'
import { generatePlan } from './plan.js'
import { loadHistory, addHistory, clearWip } from './history.js'

function Placeholder({ icon, text }) {
  return (
    <div className="placeholder">
      <div className="placeholder-icon">{icon}</div>
      <p>{text}</p>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="row">
      <span className="row-label">{label}</span>
      <span className="row-value">{value}</span>
    </div>
  )
}

function Profile({ profile, onReset }) {
  const { lang, setLang, t } = useLang()

  const equip = profile.equipment.includes('gym_full')
    ? t('gymAll')
    : profile.equipment.map((e) => t('eq_' + e)).join(', ')
  const days = profile.days.map((d) => t('d' + d)).join(', ')

  return (
    <div>
      <h2 className="section-title">{t('language')}</h2>
      <div className="segmented">
        <button className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>
          Русский
        </button>
        <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
          English
        </button>
      </div>

      <h2 className="section-title" style={{ marginTop: 28 }}>{t('yourPlan')}</h2>
      <div className="card">
        <Row label={t('lblGoal')} value={t('goal_' + profile.goal)} />
        <Row label={t('lblLevel')} value={t('level_' + profile.level)} />
        <Row label={t('lblPlace')} value={t('place_' + profile.place)} />
        <Row label={t('lblEquip')} value={equip} />
        <Row label={t('lblDays')} value={days} />
        <Row label={t('lblWhy')} value={profile.why || t('notSet')} />
      </div>

      <button className="btn ghost wide" onClick={onReset}>{t('redo')}</button>
    </div>
  )
}

export default function App() {
  const { t } = useLang()
  const [profile, setProfile] = useState(() => loadProfile())
  const [history, setHistory] = useState(() => loadHistory())
  const plan = useMemo(() => (profile ? generatePlan(profile) : []), [profile])

  if (!profile) {
    return (
      <Onboarding
        onFinish={(p) => {
          saveProfile(p)
          setProfile(p)
        }}
      />
    )
  }

  const onFinishWorkout = (entry) => {
    addHistory(entry)
    setHistory(loadHistory())
    clearWip()
  }

  const tabs = [
    { to: '/workouts', icon: '🏋️', label: t('tabWorkouts') },
    { to: '/progress', icon: '📈', label: t('tabProgress') },
    { to: '/measures', icon: '📏', label: t('tabMeasures') },
    { to: '/profile', icon: '👤', label: t('tabProfile') },
  ]

  return (
    <div className="app">
      <header className="topbar">{t('appName')}</header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/workouts" replace />} />
          <Route
            path="/workouts"
            element={<Workouts profile={profile} plan={plan} history={history} />}
          />
          <Route
            path="/workouts/:id"
            element={<Workout plan={plan} onFinish={onFinishWorkout} />}
          />
          <Route path="/progress" element={<Progress history={history} />} />
          <Route path="/measures" element={<Measures />} />
          <Route
            path="/profile"
            element={
              <Profile
                profile={profile}
                onReset={() => {
                  clearProfile()
                  setProfile(null)
                }}
              />
            }
          />
        </Routes>
      </main>

      <nav className="tabbar">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

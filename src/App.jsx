import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'

function Placeholder({ icon, text }) {
  return (
    <div className="placeholder">
      <div className="placeholder-icon">{icon}</div>
      <p>{text}</p>
    </div>
  )
}

function Profile() {
  const { lang, setLang, t } = useLang()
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
    </div>
  )
}

export default function App() {
  const { t } = useLang()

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
          <Route path="/workouts" element={<Placeholder icon="🏋️" text={t('soonWorkouts')} />} />
          <Route path="/progress" element={<Placeholder icon="📈" text={t('soonProgress')} />} />
          <Route path="/measures" element={<Placeholder icon="📏" text={t('soonMeasures')} />} />
          <Route path="/profile" element={<Profile />} />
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
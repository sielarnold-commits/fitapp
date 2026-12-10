import { useState, useMemo, useEffect } from 'react'
import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import Onboarding from './Onboarding.jsx'
import Workouts from './Workouts.jsx'
import Workout from './Workout.jsx'
import Progress from './Progress.jsx'
import Measures from './Measures.jsx'
import { loadProfile, saveProfile, clearProfile } from './store.js'
import { generatePlan, applyOverrides, generateFromSlots, TEMPLATES } from './plan.js'
import { loadOverrides, saveOverrides, clearOverrides } from './custom.js'
import { loadHistory, addHistory, clearWip, dateKey } from './history.js'
import { computeStats, metAchievements, loadAch, saveAch } from './stats.js'
import ProfileStats from './ProfileStats.jsx'
import CoachTone from './CoachTone.jsx'
import CoachChat from './CoachChat.jsx'
import Backup from './Backup.jsx'
import { MiniPlayer, MusicModal } from './Music.jsx'
import Confetti from './Confetti.jsx'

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

function Profile({ profile, history, onReset }) {
  const { lang, setLang, t } = useLang()

  const equip = profile.equipment.includes('gym_full')
    ? t('gymAll')
    : profile.equipment.map((e) => t('eq_' + e)).join(', ')
  const days = profile.days.map((d) => t('d' + d)).join(', ')

  return (
    <div>
      <ProfileStats history={history} profile={profile} />

      <div style={{ marginTop: 28 }}>
        <CoachTone />
      </div>

      <div style={{ marginTop: 28 }}>
        <Backup />
      </div>

      <h2 className="section-title" style={{ marginTop: 28 }}>{t('language')}</h2>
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
  const [overrides, setOverrides] = useState(() => loadOverrides())
  const plan = useMemo(
    () => (profile ? applyOverrides(generatePlan(profile), overrides) : []),
    [profile, overrides]
  )
  const [toast, setToast] = useState(null)

  // Новые достижения: сохраняем и показываем поздравление
  useEffect(() => {
    if (!profile) return
    const met = metAchievements(computeStats(history, profile))
    const stored = loadAch()
    const map = { ...(stored || {}) }
    const fresh = []
    met.forEach((id) => {
      if (!(id in map)) {
        map[id] = dateKey()
        fresh.push(id)
      }
    })
    if (fresh.length || stored === null) saveAch(map)
    if (fresh.length && stored !== null) setToast(fresh[0])
  }, [history, profile])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(id)
  }, [toast])

  if (!profile) {
    return (
      <Onboarding
        onFinish={(p) => {
          saveProfile(p)
          clearOverrides()
          setOverrides({})
          setProfile(p)
        }}
      />
    )
  }

  const changeOverrides = (next) => {
    setOverrides(next)
    saveOverrides(next)
  }
  const customizeDay = (dayId, patch) =>
    changeOverrides({ ...overrides, [dayId]: { ...(overrides[dayId] || {}), ...patch } })
  const resetDay = (dayId) => {
    const next = { ...overrides }
    delete next[dayId]
    changeOverrides(next)
  }
  const applyTemplate = (tplId, dayId, silent) => {
    const tpl = TEMPLATES.find((x) => x.id === tplId)
    if (!tpl) return false
    const list = generateFromSlots(profile, tpl, Math.floor(Math.random() * 1000))
    if (!list.length) {
      if (!silent) window.alert(t('catalogEmpty'))
      return false
    }
    changeOverrides({ ...overrides, [dayId]: { exercises: list, catalogId: tplId } })
    return true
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
      {toast && (
        <div className="toast">
          <Confetti />
          🏆 {t('achToast')}: <b>{t('ach_' + toast)}</b>
        </div>
      )}
      <header className="topbar">{t('appName')}</header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/workouts" replace />} />
          <Route
            path="/workouts"
            element={
              <Workouts
                profile={profile}
                plan={plan}
                history={history}
                onApplyTemplate={applyTemplate}
              />
            }
          />
          <Route
            path="/workouts/:id"
            element={
              <Workout
                plan={plan}
                profile={profile}
                onFinish={onFinishWorkout}
                onCustomize={customizeDay}
                onResetDay={resetDay}
                onApplyTemplate={applyTemplate}
              />
            }
          />
          <Route path="/progress" element={<Progress history={history} />} />
          <Route path="/measures" element={<Measures />} />
          <Route
            path="/profile"
            element={
              <Profile
                profile={profile}
                history={history}
                onReset={() => {
                  clearProfile()
                  setProfile(null)
                }}
              />
            }
          />
        </Routes>
      </main>

      <MiniPlayer />
      <MusicModal />

      <CoachChat
        plan={plan}
        profile={profile}
        onCustomize={customizeDay}
        onApplyTemplate={applyTemplate}
        onResetDay={resetDay}
      />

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

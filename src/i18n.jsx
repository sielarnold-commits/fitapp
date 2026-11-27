import { createContext, useContext, useState } from 'react'

const dict = {
  ru: {
    appName: 'FitApp',
    tabWorkouts: 'Тренировки',
    tabProgress: 'Прогресс',
    tabMeasures: 'Замеры',
    tabProfile: 'Профиль',
    soonWorkouts: 'Здесь будут твои тренировки',
    soonProgress: 'Здесь будут графики и таблица прогресса',
    soonMeasures: 'Здесь будут замеры и фото',
    language: 'Язык',
  },
  en: {
    appName: 'FitApp',
    tabWorkouts: 'Workouts',
    tabProgress: 'Progress',
    tabMeasures: 'Measures',
    tabProfile: 'Profile',
    soonWorkouts: 'Your workouts will be here',
    soonProgress: 'Charts and progress table will be here',
    soonMeasures: 'Measurements and photos will be here',
    language: 'Language',
  },
}

const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('lang')
      if (saved === 'ru' || saved === 'en') return saved
    } catch (e) {}
    return navigator.language && navigator.language.startsWith('ru') ? 'ru' : 'en'
  })

  const setLang = (l) => {
    setLangState(l)
    try {
      localStorage.setItem('lang', l)
    } catch (e) {}
  }

  const t = (key) => dict[lang][key] || key

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  return useContext(LangContext)
}
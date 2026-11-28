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

    next: 'Дальше',
    back: 'Назад',
    finish: 'Готово, поехали!',
    redo: 'Пройти опрос заново',
    yourPlan: 'Твои ответы',
    lblGoal: 'Цель',
    lblLevel: 'Уровень',
    lblPlace: 'Где тренируешься',
    lblEquip: 'Оборудование',
    lblDays: 'Дни тренировок',
    lblWhy: 'Почему ты начал',

    qGoal: 'Какая у тебя цель?',
    goal_mass: 'Набрать мышечную массу',
    goal_lose: 'Похудеть',
    goal_shape: 'Быть в форме',
    goal_strength: 'Стать сильнее',

    qLevel: 'Какой у тебя опыт?',
    level_beginner: 'Новичок (до 6 месяцев)',
    level_mid: 'Средний (6 месяцев - 2 года)',
    level_pro: 'Опытный (2+ года)',

    qPlace: 'Где ты будешь тренироваться?',
    place_gym: 'В зале',
    place_home: 'Дома',
    place_outdoor: 'На улице',

    qEquip: 'Что у тебя есть?',
    qEquipHint: 'Можно выбрать несколько',
    eq_barbell: 'Штанга (гриф)',
    eq_dumbbells: 'Гантели',
    eq_bench: 'Скамья',
    eq_pullup: 'Турник',
    eq_bands: 'Резинки',
    eq_kettlebell: 'Гиря',
    eq_backpack: 'Рюкзак или сумка',
    eq_bottles: 'Бутылки с водой',
    eq_none: 'Ничего нет',

    qDays: 'В какие дни будешь тренироваться?',
    qDaysHint: 'Выбери минимум 2 дня',
    d1: 'Пн',
    d2: 'Вт',
    d3: 'Ср',
    d4: 'Чт',
    d5: 'Пт',
    d6: 'Сб',
    d7: 'Вс',

    qWhy: 'Почему ты начинаешь?',
    qWhyHint: 'Одна фраза. Я напомню её, когда захочется бросить.',
    whyPlaceholder: 'Например: хочу быть сильным и уверенным',
    gymAll: 'Всё из зала',
    notSet: 'не указано',

    // Тренировки
    hello: 'Привет!',
    yourGoal: 'Твоя цель',
    today: 'Сегодня',
    nextWorkout: 'Ближайшая тренировка',
    exercisesCount: 'упражнений',
    min: 'мин',
    startWorkout: 'Начать тренировку',
    continueWorkout: 'Продолжить тренировку',
    doneToday: 'Выполнено сегодня',
    upNext: 'Следующие тренировки',
    totalDone: 'Всего тренировок выполнено',
    rest: 'Отдых',
    sec: 'сек',
    doneLbl: 'Выполнено',
    markDone: 'Отметить выполненным',
    finishWorkout: 'Завершить тренировку',
    finishConfirm: 'Не все упражнения отмечены. Завершить тренировку?',
    histTitle: 'История тренировок',
    noHistory: 'Пока нет завершённых тренировок. Выполни первую!',
    barLbl: 'Гриф',
    sideLbl: 'На сторону',
    weightLbl: 'Вес',
    totalLbl: 'Всего',
    kg: 'кг',
    weightHint: 'Для гантелей и гирь: вес одной штуки',
    setLbl: 'Подход',
    rateQ: 'как прошёл?',
    rate_hard: 'Уф',
    rate_ok: 'Норм',
    rate_easy: 'Изи',
    undoSet: 'Отменить подход',
    skip: 'Пропустить',
    plus15: '+15 сек',
    restOver: 'Отдых окончен. Следующий подход!',

    lvlS_beginner: 'Новичок',
    lvlS_mid: 'Средний',
    lvlS_pro: 'Опытный',

    type_fullbody: 'Всё тело',
    type_push: 'Толкающие',
    type_pull: 'Тянущие',
    type_legs: 'Ноги',
    type_upper: 'Верх тела',
    type_lower: 'Низ тела',
    type_core: 'Пресс и кор',

    m_chest: 'Грудь',
    m_back: 'Спина',
    m_legs: 'Ноги',
    m_shoulders: 'Плечи',
    m_biceps: 'Бицепс',
    m_triceps: 'Трицепс',
    m_core: 'Пресс',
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

    next: 'Next',
    back: 'Back',
    finish: "Done, let's go!",
    redo: 'Retake the quiz',
    yourPlan: 'Your answers',
    lblGoal: 'Goal',
    lblLevel: 'Level',
    lblPlace: 'Where you train',
    lblEquip: 'Equipment',
    lblDays: 'Training days',
    lblWhy: 'Why you started',

    qGoal: "What's your goal?",
    goal_mass: 'Build muscle',
    goal_lose: 'Lose weight',
    goal_shape: 'Stay in shape',
    goal_strength: 'Get stronger',

    qLevel: "What's your experience?",
    level_beginner: 'Beginner (under 6 months)',
    level_mid: 'Intermediate (6 months - 2 years)',
    level_pro: 'Advanced (2+ years)',

    qPlace: 'Where will you train?',
    place_gym: 'At the gym',
    place_home: 'At home',
    place_outdoor: 'Outdoors',

    qEquip: 'What do you have?',
    qEquipHint: 'You can pick several',
    eq_barbell: 'Barbell',
    eq_dumbbells: 'Dumbbells',
    eq_bench: 'Bench',
    eq_pullup: 'Pull-up bar',
    eq_bands: 'Resistance bands',
    eq_kettlebell: 'Kettlebell',
    eq_backpack: 'Backpack or bag',
    eq_bottles: 'Water bottles',
    eq_none: 'Nothing',

    qDays: 'Which days will you train?',
    qDaysHint: 'Pick at least 2 days',
    d1: 'Mon',
    d2: 'Tue',
    d3: 'Wed',
    d4: 'Thu',
    d5: 'Fri',
    d6: 'Sat',
    d7: 'Sun',

    qWhy: 'Why are you starting?',
    qWhyHint: "One sentence. I'll remind you when you want to quit.",
    whyPlaceholder: 'For example: I want to be strong and confident',
    gymAll: 'Full gym',
    notSet: 'not set',

    // Workouts
    hello: 'Hi!',
    yourGoal: 'Your goal',
    today: 'Today',
    nextWorkout: 'Next workout',
    exercisesCount: 'exercises',
    min: 'min',
    startWorkout: 'Start workout',
    continueWorkout: 'Continue workout',
    doneToday: 'Done today',
    upNext: 'Coming up',
    totalDone: 'Workouts completed',
    rest: 'Rest',
    sec: 'sec',
    doneLbl: 'Done',
    markDone: 'Mark as done',
    finishWorkout: 'Finish workout',
    finishConfirm: 'Not all exercises are marked. Finish the workout?',
    histTitle: 'Workout history',
    noHistory: 'No completed workouts yet. Do your first one!',
    barLbl: 'Bar',
    sideLbl: 'Per side',
    weightLbl: 'Weight',
    totalLbl: 'Total',
    kg: 'kg',
    weightHint: 'For dumbbells and kettlebells: weight of one',
    setLbl: 'Set',
    rateQ: 'how did it go?',
    rate_hard: 'Ugh',
    rate_ok: 'OK',
    rate_easy: 'Easy',
    undoSet: 'Undo set',
    skip: 'Skip',
    plus15: '+15 sec',
    restOver: 'Rest is over. Next set!',

    lvlS_beginner: 'Beginner',
    lvlS_mid: 'Intermediate',
    lvlS_pro: 'Advanced',

    type_fullbody: 'Full body',
    type_push: 'Push',
    type_pull: 'Pull',
    type_legs: 'Legs',
    type_upper: 'Upper body',
    type_lower: 'Lower body',
    type_core: 'Core',

    m_chest: 'Chest',
    m_back: 'Back',
    m_legs: 'Legs',
    m_shoulders: 'Shoulders',
    m_biceps: 'Biceps',
    m_triceps: 'Triceps',
    m_core: 'Core',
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

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}

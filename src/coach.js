// Тренер без ИИ. Фразы для тона берём из reminders.js (там их много),
// остальные ситуации (первый раз, сделано, день отдыха) лежат здесь.
import { situationOf, pickPhrase } from './reminders.js'

const EXTRA = {
  ru: {
    first: [
      'Первый шаг самый трудный. Начни сегодня, а не «с понедельника».',
      'Ты уже здесь. Осталось сделать первую тренировку. Поехали.',
      'Не жди идеального момента. Он начинается с нажатия кнопки.',
    ],
    done: [
      'Сделано. Так выглядит человек, который держит слово.',
      'Тренировка в кармане. Теперь отдых и восстановление.',
      'Отлично. Ещё один день не потерян.',
      'Вот это уже характер. Отдыхай, ты заслужил.',
    ],
    rest: [
      'Сегодня отдых. Восстанавливайся. Следующая тренировка без отмазок.',
      'День отдыха это часть плана, а не повод пропадать.',
      'Мышцы растут во время отдыха. Поешь, поспи, вернись сильнее.',
    ],
    why: 'Ты начал, потому что: «{why}»',
  },
  en: {
    first: [
      "The first step is the hardest. Start today, not 'next Monday'.",
      "You're already here. Do your first workout. Let's go.",
      "Don't wait for the perfect moment. It starts with a button press.",
    ],
    done: [
      'Done. That is what a person who keeps their word looks like.',
      'Workout in the bag. Now rest and recover.',
      'Great. One more day not wasted.',
      'Now that is character. Rest, you earned it.',
    ],
    rest: [
      'Rest day. Recover. No excuses at the next workout.',
      'A rest day is part of the plan, not a reason to disappear.',
      'Muscles grow while you rest. Eat, sleep, come back stronger.',
    ],
    why: 'You started because: "{why}"',
  },
}

function daysBetween(key, now = new Date()) {
  const [y, m, d] = key.split('-').map(Number)
  const a = new Date(y, m - 1, d)
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((b - a) / 86400000)
}

// state: { history, doneToday, isTrainingToday, why, dateKey, tone }
export function coachMessage(lang, state) {
  const E = EXTRA[lang] || EXTRA.ru
  const tone = state.tone || 'hard'
  const base = state.dateKey.split('-').reduce((s, x) => s + Number(x), 0)
  const pick = (list) => list[base % list.length]
  const last = state.history.length ? state.history[0].dateKey : null
  const gap = last ? daysBetween(last) : 0

  let text
  let withWhy = false

  if (state.doneToday) {
    text = pick(E.done)
  } else if (!last) {
    text = pick(E.first)
    withWhy = true
  } else if (gap >= 2) {
    text = pickPhrase(lang, tone, situationOf(gap), gap, base * 7)
    withWhy = true
  } else if (state.isTrainingToday) {
    text = pickPhrase(lang, tone, 'today', gap, base * 7)
    withWhy = true
  } else {
    text = pick(E.rest)
  }

  const why = withWhy && state.why ? E.why.replace('{why}', state.why) : ''
  return { text, why }
}

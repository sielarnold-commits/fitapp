// Тренер без ИИ: заготовленные фразы под ситуацию.
// Фраза выбирается по дате, поэтому в течение дня не меняется.

const PHRASES = {
  ru: {
    first: [
      'Первый шаг самый трудный. Начни сегодня, а не «с понедельника».',
      'Ты уже здесь. Осталось сделать первую тренировку. Поехали.',
    ],
    today: [
      'Сегодня тренировка. Диван тебя не простит, а я тем более.',
      'Не обсуждается. Сегодня ты тренируешься. Без «потом» и «устал».',
      'Мотивация приходит после начала. Нажимай кнопку.',
      'Ты не обязан хотеть. Ты обязан прийти. Вперёд.',
    ],
    done: [
      'Сделано. Так выглядит человек, который держит слово.',
      'Тренировка в кармане. Завтра повторим.',
      'Отлично. Ещё один день не потерян.',
    ],
    rest: [
      'Сегодня отдых. Восстанавливайся. Следующая тренировка без отмазок.',
      'День отдыха это часть плана, а не повод пропадать.',
    ],
    gap3: [
      'Ты пропал на {n} дн. Серия сгорела. Вставай и возвращайся.',
      '{n} дня тишины. Тело ждёт. Одна тренировка, и ты снова в игре.',
    ],
    gap7: [
      'Неделя тишины. Хватит. Открой тренировку и начни. Просто начни.',
      'Ты не провалился. Ты сделал паузу. Но она кончилась прямо сейчас.',
    ],
    why: 'Ты начал, потому что: «{why}»',
  },
  en: {
    first: [
      "The first step is the hardest. Start today, not 'next Monday'.",
      "You're already here. Do your first workout. Let's go.",
    ],
    today: [
      "Workout day. The couch won't forgive you, and neither will I.",
      "Not up for debate. You train today. No 'later', no 'tired'.",
      'Motivation comes after you start. Hit the button.',
      "You don't have to want it. You have to show up. Go.",
    ],
    done: [
      'Done. That is what a person who keeps their word looks like.',
      "Workout in the bag. We repeat tomorrow.",
      "Great. One more day not wasted.",
    ],
    rest: [
      'Rest day. Recover. No excuses at the next workout.',
      'A rest day is part of the plan, not a reason to disappear.',
    ],
    gap3: [
      'You vanished for {n} days. Streak gone. Get up and come back.',
      '{n} days of silence. Your body is waiting. One workout and you are back.',
    ],
    gap7: [
      'A week of silence. Enough. Open a workout and just start.',
      "You didn't fail. You paused. But the pause ends right now.",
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

function pick(list, seed) {
  return list[seed % list.length]
}

// state: { history, doneToday, isTrainingToday, why, dateKey }
export function coachMessage(lang, state) {
  const P = PHRASES[lang] || PHRASES.ru
  const seed = state.dateKey.split('-').reduce((s, x) => s + Number(x), 0)
  const last = state.history.length ? state.history[0].dateKey : null
  const gap = last ? daysBetween(last) : 0

  let text
  let withWhy = false

  if (state.doneToday) {
    text = pick(P.done, seed)
  } else if (!last) {
    text = pick(P.first, seed)
    withWhy = true
  } else if (gap >= 7) {
    text = pick(P.gap7, seed)
    withWhy = true
  } else if (gap >= 3) {
    text = pick(P.gap3, seed).replace('{n}', gap)
    withWhy = true
  } else if (state.isTrainingToday) {
    text = pick(P.today, seed)
    withWhy = true
  } else {
    text = pick(P.rest, seed)
  }

  const why = withWhy && state.why ? P.why.replace('{why}', state.why) : ''
  return { text, why }
}

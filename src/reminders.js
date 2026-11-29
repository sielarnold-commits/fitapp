// Фразы для напоминаний и тренера.
// Тон: soft (мягкий), hard (жёсткий), sergeant (сержант, включается человеком сам).
// Ситуации: today (плановая тренировка сегодня), missed (пропуск 2+ дней), long (пропуск 7+ дней).
// {n} заменяется на число пропущенных дней. Давим на лень и пропуски, не на внешность и вес.
// Этот же файл используется и в приложении, и на сервере уведомлений.

export const PHRASES = {
  ru: {
    soft: {
      today: [
        'Сегодня тренировка. Ты справишься, начинаем.',
        'Маленький шаг сегодня, большой результат потом. Пора на тренировку.',
        'Твоё тело скажет спасибо. Открывай FitApp, начинаем.',
        'Время тренировки. Даже 20 минут лучше, чем ничего.',
        'Сегодня твой день. Разомнись, и поехали.',
        'Ты уже далеко зашёл, не останавливайся. Тренировка ждёт.',
        'Пара подходов, и ты в игре. Начнём?',
        'Лучшее время начать: сейчас. Тренировка готова.',
      ],
      missed: [
        'Ты пропустил {n} дн. Ничего страшного, вернись сегодня.',
        'Бывает. Главное вернуться. Тренировка ждёт тебя.',
        '{n} дн. без тренировки. Начни с лёгкой, чтобы войти в ритм.',
        'Мы скучали. Давай вернёмся в строй сегодня?',
        'Одна тренировка вернёт тебе настрой. Начнём?',
        'Не вини себя, просто начни. Сегодня подходящий день.',
        'Пауза закончилась. Открывай FitApp, я рядом.',
        'Хватит и короткой тренировки. Главное прийти.',
      ],
      long: [
        'Прошло {n} дн. Это не конец, это пауза. Вернись сегодня.',
        'Начать заново тоже сила. Первая тренировка ждёт.',
        'Давай мягко вернёмся: одна лёгкая тренировка.',
        'Ты уже начинал, значит, сможешь снова. Открой FitApp.',
        'Давно не виделись. Один шаг, и ты снова в деле.',
        'Навёрстывать не нужно. Просто сделай сегодняшнюю тренировку.',
        'Ты можешь больше, чем думаешь. Вернись к тренировкам.',
        'Всё сохранилось: план, вес, прогресс. Продолжим?',
      ],
    },
    hard: {
      today: [
        'Хватит валяться. Начинаем тренировку.',
        'Сегодня тренировка. Без «потом» и без «устал».',
        'Диван тебя не простит, а я тем более. Вставай.',
        'Время пошло. Тренировка сама себя не сделает.',
        'Не обсуждается. Сегодня ты тренируешься.',
        'Мотивация приходит после начала. Жми кнопку.',
        'Ты обещал себе. Держи слово. Тренировка.',
        'Отговорки не качают мышцы. Начинаем.',
      ],
      missed: [
        '{n} дн. без тренировки. Серия сгорела. Вставай.',
        'Ты пропал на {n} дн. Хватит. Тренировка прямо сейчас.',
        'Пропуски становятся привычкой. Сломай её сегодня.',
        'Другие не пропускали. Возвращайся.',
        '{n} дн. тишины. План ждёт. Вперёд.',
        'Хватит откладывать. Сегодня ты возвращаешься.',
        'Каждый пропуск стоит прогресса. Не плати больше.',
        'Ты сильнее своей лени. Докажи это сегодня.',
      ],
      long: [
        'Неделя тишины. Хватит. Открой тренировку и просто начни.',
        '{n} дн. без тренировок. Это уже не пауза, а слив. Возвращайся.',
        'Ты начинал не для того, чтобы остановиться. Вставай.',
        'Пора платить по счетам: одна тренировка прямо сейчас.',
        'Старые результаты тают. Верни их сегодня.',
        'Хватит быть зрителем своей жизни. Тренировка.',
        'Ещё день промедления, и начать будет труднее. Начни сейчас.',
        'Помнишь, зачем ты начал? Вернись к этому.',
      ],
    },
    sergeant: {
      today: [
        'Тряпка, ты опять отлёживаешься? Встал и пошёл тренироваться!',
        'Боец, подъём! Тренировка ждёт, диван подождёт.',
        'Отставить лень! Через минуту ты в приложении, ясно?',
        'Я не слышу шагов к тренировке. Живо!',
        'Тряпки отлёживаются, бойцы тренируются. Кто ты?',
        'Смирно! Сегодня тренировка. Вопросы потом.',
        'Лень враг. Враг подлежит уничтожению. Тренировка!',
        'Ты что, из ваты? Встать и тренироваться!',
      ],
      missed: [
        '{n} дн. без тренировок, боец! Это позор. Исправляйся немедленно.',
        'Тряпка, {n} дн. тебя нет! Встал и пошёл тренироваться!',
        'Дезертирство с тренировок! Возвращайся в строй.',
        'Отговорки приказом не принимаются. Тренировка. Сейчас.',
        'Мышцы не растут на диване! Подъём!',
        'Забыл, где зал? {n} дн. пропуска! Живо в строй.',
        'Рядовой, твоя серия погибла. Отомсти ей тренировкой.',
        'Хватит ныть про усталость. Вперёд, это приказ!',
      ],
      long: [
        'Тряпка, ты пропал на {n} дн.! Последнее предупреждение. Встать!',
        'Неделя дезертирства. Я в тебе разочарован. Докажи, что зря.',
        'Ты сдался или просто ленишься? Докажи, что второе. Тренировка!',
        'Я ждал. Я устал ждать. Тренироваться, немедленно!',
        'Бросил? Серьёзно? Встать и вернуться в строй!',
        'Твои гантели покрылись пылью. Стряхнуть и тренироваться!',
        'Слабак бросает, боец возвращается. Кто ты? Докажи.',
        'Приказываю: одна тренировка сегодня. Без обсуждений.',
      ],
    },
  },
  en: {
    soft: {
      today: [
        "Workout day. You've got this. Let's start.",
        'A small step today, a big result later. Time to train.',
        'Your body will thank you. Open FitApp and begin.',
        'Even 20 minutes beats nothing. Time to move.',
        "Today's your day. Warm up and let's go.",
        'You have come this far, keep going. Your workout is waiting.',
      ],
      missed: [
        'You missed {n} days. No big deal, come back today.',
        'It happens. What matters is coming back. Your workout is waiting.',
        '{n} days off. Start light just to get back in rhythm.',
        'We missed you. Ready to get back on track?',
        "One workout brings your mood back. Let's start?",
        "Don't blame yourself, just begin. Today is a good day.",
      ],
      long: [
        "It's been {n} days. Not the end, just a pause. Come back today.",
        'Starting over takes strength too. Your first workout is waiting.',
        "Let's ease back in: one light workout.",
        'You started before, so you can start again. Open FitApp.',
        'No need to catch up. Just do today\'s workout.',
        'Everything is saved: plan, weights, progress. Continue?',
      ],
    },
    hard: {
      today: [
        'Stop lying around. Start your workout.',
        'Workout day. No "later", no "tired".',
        "The couch won't forgive you, and neither will I. Get up.",
        "Clock's ticking. The workout won't do itself.",
        'Not up for debate. You train today.',
        'Motivation comes after you start. Hit the button.',
      ],
      missed: [
        '{n} days without a workout. Streak gone. Get up.',
        'You vanished for {n} days. Enough. Train right now.',
        'Skipping becomes a habit. Break it today.',
        'Excuses do not build muscle. Come back.',
        '{n} days of silence. Your plan is waiting. Go.',
        'You are stronger than your laziness. Prove it today.',
      ],
      long: [
        'A week of silence. Enough. Open a workout and just start.',
        '{n} days off. That is not a pause anymore, that is quitting. Come back.',
        'You did not start to stop. Get up.',
        'Time to pay the bill: one workout right now.',
        'Old results are fading. Win them back today.',
        'Stop watching your own life. Train.',
      ],
    },
    sergeant: {
      today: [
        'Slacker, lying around again? Up and train!',
        'Soldier, wake up! The workout is waiting, the couch can wait.',
        'Drop the laziness! One minute and you are in the app, understood?',
        'I do not hear footsteps toward your workout. Move!',
        'Slackers lie around, soldiers train. Which one are you?',
        'Attention! Workout today. Questions later.',
      ],
      missed: [
        '{n} days without training, soldier! Disgraceful. Fix it now.',
        'Slacker, {n} days gone! Up and train!',
        'Desertion from training! Back in formation.',
        'Excuses are not accepted as orders. Workout. Now.',
        'Muscles do not grow on a couch! Move!',
        'Stop whining about being tired. That is an order!',
      ],
      long: [
        'Slacker, gone for {n} days! Final warning. Stand up!',
        'A week of desertion. I am disappointed. Prove me wrong.',
        'Did you quit or are you just lazy? Prove it is the second. Train!',
        'I waited. I am tired of waiting. Train, immediately!',
        'Your dumbbells are gathering dust. Shake it off and train!',
        'I order one workout today. No discussion.',
      ],
    },
  },
}

// Ситуация по числу дней с последней тренировки (null = ещё не тренировался)
export function situationOf(daysSince) {
  if (daysSince !== null && daysSince >= 7) return 'long'
  if (daysSince !== null && daysSince >= 2) return 'missed'
  return 'today'
}

// seed: любое число. Для разнообразия: день года + номер пользователя
export function pickPhrase(lang, tone, situation, days, seed) {
  const L = PHRASES[lang] || PHRASES.ru
  const pool = (L[tone] || L.hard)[situation]
  const s = Number.isFinite(seed) ? seed : Math.floor(Math.random() * 1e6)
  return pool[Math.abs(s) % pool.length].replace('{n}', String(days ?? ''))
}

// Тренер без платного ИИ: понимает команды по ключевым словам (русский и английский)
// и сам меняет тренировку. Ничего не отправляет в интернет.
import { EXERCISES, EX_BY_ID, isAvailable } from './exercises.js'
import { TEMPLATES, generateFromSlots, buildExercise, nextSession, workoutTitle } from './plan.js'
import { pickPhrase } from './reminders.js'

const STOP = new Set([
  'на', 'и', 'в', 'с', 'из', 'для', 'по', 'мне', 'мою', 'мой', 'это', 'ту', 'эту', 'же', 'бы',
  'the', 'a', 'an', 'to', 'my', 'on', 'of', 'and', 'in', 'for', 'please', 'пожалуйста',
  'над', 'под', 'при', 'без', 'надо', 'нужно', 'хочу', 'можно',
])

const WORDS = {
  ноль: 0, один: 1, одна: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6,
  семь: 7, восемь: 8, девять: 9, десять: 10, одиннадцать: 11, двенадцать: 12, пятнадцать: 15,
  двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70,
  восемьдесят: 80, девяносто: 90, сто: 100,
  одного: 1, двух: 2, трех: 3, четырех: 4, пяти: 5, шести: 6, семи: 7, восьми: 8, девяти: 9,
  десяти: 10, двенадцати: 12, пятнадцати: 15, двадцати: 20, тридцати: 30, сорока: 40, пятидесяти: 50,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90,
}

const ACK = {
  ru: {
    soft: ['Готово.', 'Сделал.', 'Принято.'],
    hard: ['Сделано. Теперь работай.', 'Готово. Не расслабляйся.', 'Принято. Дальше сам.'],
    sergeant: ['Так точно! Теперь выполняй, боец!', 'Принято! Шагом марш на тренировку!', 'Исполнено! А теперь не ныть!'],
  },
  en: {
    soft: ['Done.', 'Got it.', 'All set.'],
    hard: ['Done. Now get to work.', "Done. Don't relax.", 'Done. The rest is on you.'],
    sergeant: ['Yes sir! Now execute, soldier!', 'Done! March to your workout!', 'Executed! Now no whining!'],
  },
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const has = (n, ...parts) => parts.some((p) => n.includes(p))
const re = (n, rx) => rx.test(n)

function parseNumber(n) {
  const d = n.match(/\d+/)
  if (d) return parseInt(d[0], 10)
  let sum = 0
  let found = false
  for (const w of n.split(' ')) {
    if (Object.prototype.hasOwnProperty.call(WORDS, w)) {
      sum += WORDS[w]
      found = true
    }
  }
  return found ? sum : null
}

function lev(a, b) {
  const m = a.length
  const n = b.length
  const d = Array.from({ length: m + 1 }, (_, i) => [i])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return d[m][n]
}

function wordMatch(a, b) {
  if (a === b) return true
  const L = Math.min(a.length, b.length)
  if (L >= 3 && (a.includes(b) || b.includes(a))) return true
  let cp = 0
  while (cp < a.length && cp < b.length && a[cp] === b[cp]) cp++
  if (cp >= Math.max(3, L - 1)) return true
  // опечатки и ошибки распознавания: «лёша» = «лежа»
  if (L >= 4 && Math.abs(a.length - b.length) <= 1 && lev(a, b) <= (L >= 7 ? 2 : 1)) return true
  return false
}

// Группы чисел в тексте: «двадцать пять» = 25, «10» = 10. Возвращает позиции слов.
function numGroups(toks) {
  const out = []
  for (let i = 0; i < toks.length; i++) {
    const w = toks[i]
    if (/^\d+$/.test(w)) {
      out.push({ i, j: i, v: parseInt(w, 10) })
      continue
    }
    if (Object.prototype.hasOwnProperty.call(WORDS, w)) {
      let v = WORDS[w]
      let j = i
      const nx = WORDS[toks[i + 1]]
      if (nx !== undefined && ((v >= 20 && v % 10 === 0 && nx > 0 && nx < 10) || (v === 100 && nx < 100))) {
        v += nx
        j = i + 1
      }
      out.push({ i, j, v })
      i = j
    }
  }
  return out
}

function nameTokens(ex) {
  const set = new Set()
  for (const l of ['ru', 'en']) {
    for (const w of norm(ex.n[l]).split(' ')) if (w.length >= 3 && !STOP.has(w)) set.add(w)
  }
  return [...set]
}

// Ищет упражнения по названию в тексте. Возвращает всех лучших кандидатов
// (если их несколько, значит название неоднозначное), самые точные первыми.
function findEx(text, list) {
  const utoks = norm(text).split(' ').filter((w) => w.length >= 3 && !STOP.has(w))
  const scored = []
  for (const ex of list) {
    const toks = nameTokens(ex)
    let matched = 0
    let weight = 0
    for (const w of toks) {
      if (utoks.some((u) => wordMatch(u, w))) {
        matched++
        weight += w.length >= 4 ? 2 : 1
      }
    }
    if (weight > 0) scored.push({ ex, weight, unmatched: toks.length - matched })
  }
  if (!scored.length) return []
  const top = Math.max(...scored.map((x) => x.weight))
  return scored
    .filter((x) => x.weight === top)
    .sort((x, y) => x.unmatched - y.unmatched)
    .map((x) => x.ex)
}

function findTemplate(n) {
  if (has(n, 'ног', 'legs') && has(n, 'пресс', 'abs', 'core')) return 'lower'
  if (has(n, 'груд') && has(n, 'трицеп')) return 'chest_triceps'
  if (has(n, 'спин') && has(n, 'бицеп')) return 'back_biceps'
  if (has(n, 'плеч') && has(n, 'рук')) return 'shoulders_arms'
  if (has(n, 'жиросжиг', 'похуд', 'кардио', 'fat burn', 'fatburn')) return 'fatburn'
  if (has(n, 'экспресс', 'быстр', 'коротк', 'express', 'quick')) return 'express'
  if (has(n, 'без инвентар', 'без оборудов', 'дома', 'home')) return 'home'
  if (has(n, 'силов', 'на силу', 'strength')) return 'strength'
  if (has(n, 'все тело', 'целиком', 'full body', 'fullbody', 'фулбади', 'фул бади', 'фулбоди')) return 'fullbody'
  if (has(n, 'верх', 'upper')) return 'upper'
  if (re(n, /(^| )низ( |$)|lower/)) return 'lower'
  if (has(n, 'груд', 'chest')) return 'chest_triceps'
  if (has(n, 'спин', 'back')) return 'back_biceps'
  if (has(n, 'плеч', 'shoulder')) return 'shoulders_arms'
  if (has(n, 'рук', 'arms')) return 'arms'
  if (has(n, 'пресс', 'abs', 'core')) return 'core'
  if (has(n, 'ног', 'legs')) return 'legs'
  return null
}

function muscleOf(n) {
  if (has(n, 'груд', 'chest')) return 'chest'
  if (has(n, 'спин', 'back')) return 'back'
  if (has(n, 'ног', 'legs', 'квадр', 'ягодиц')) return 'legs'
  if (has(n, 'плеч', 'shoulder')) return 'shoulders'
  if (has(n, 'трицеп', 'triceps')) return 'triceps'
  if (has(n, 'бицеп', 'biceps')) return 'biceps'
  if (has(n, 'пресс', 'abs', 'core')) return 'core'
  return null
}

const SEVERE = [
  'боль в груди', 'болит в груди', 'болит грудь', 'давит в груди', 'сердце колет', 'болит сердце',
  'кружится голова', 'голова кружится', 'головокружен', 'потемнело в глазах', 'темнеет в глазах',
  'обморок', 'потерял сознание', 'теряю сознание', 'не могу дышать', 'нечем дышать', 'задыхаюсь',
  'онемела', 'онемел', 'chest pain', 'dizzy', 'faint', 'cannot breathe', "can't breathe",
]

export function handle(raw, env) {
  const { lang, tone, session, plan, profile, act } = env
  const n = norm(raw)
  const tr = (ru, en) => (lang === 'ru' ? ru : en)
  const ack = () => pick(ACK[lang][tone] || ACK[lang].hard)
  const exName = (id) => EX_BY_ID[id].n[lang]
  const title = (s) => workoutTitle(s, env.t)

  if (!n) return tr('Не расслышал. Повтори.', "Didn't catch that. Say it again.")

  // 1. Здоровье: самое важное, проверяем первым
  if (SEVERE.some((x) => n.includes(x))) {
    return tr(
      'Стоп. Прекрати тренировку прямо сейчас, присядь и отдышись. Если боль, головокружение или одышка не проходят, вызови скорую или обратись к врачу. Это важнее любой тренировки.',
      'Stop. End the workout right now, sit down and catch your breath. If pain, dizziness or shortness of breath do not pass, call emergency services or see a doctor. That matters more than any workout.'
    )
  }
  if (has(n, 'температур', 'болею', 'заболел', 'простуд', 'грипп', 'тошнит', 'больной', 'sick', 'fever', 'flu')) {
    const t3 = {
      soft: tr('С болезнью лучше не тренироваться. Отдыхай, пей воду и выздоравливай. Я подожду тебя.', 'Better not to train while sick. Rest, drink water and recover. I will wait for you.'),
      hard: tr('С температурой не тренируются. Отдыхай и выздоравливай. Вернёшься здоровым, и я встречу тебя без поблажек.', 'No training with a fever. Rest and recover. Come back healthy and I will show no mercy.'),
      sergeant: tr('Приказываю: лечиться! Больной боец не нужен. Выздоровеешь, и вернёшься в строй.', 'Order: get well! A sick soldier is no use. Recover, then return to formation.'),
    }
    return t3[tone] || t3.hard
  }
  if (has(n, 'одышк', 'тяжело дышать', 'трудно дышать', 'short of breath', 'out of breath')) {
    return tr(
      'Сбавь темп и дыши ровно. Скажи «поставь отдых 120 секунд», и я увеличу паузы. Если одышка не проходит или усиливается, остановись и обратись к врачу.',
      'Slow down and breathe evenly. Say "set rest 120 seconds" and I will lengthen the breaks. If it does not pass or gets worse, stop and see a doctor.'
    )
  }
  if (has(n, 'плохо себя чувств', 'нехорошо', 'самочувств', 'не очень себя', 'feel bad', 'feel sick', 'feel unwell')) {
    return tr(
      'Если это просто усталость, разомнись и посмотри, как пойдёт. А если знобит, болит или кружится голова, отмени тренировку и отдохни.',
      'If it is just tiredness, warm up and see how it goes. If you have chills, pain or dizziness, cancel the workout and rest.'
    )
  }
  if (has(n, 'устал', 'лень', 'не хочу', 'нет сил', 'неохота', 'tired', 'lazy', "don't want", 'no energy', 'motivat', 'мотиви', 'подбодри')) {
    const phrase = pickPhrase(lang, tone, 'today', 0, Math.floor(Math.random() * 1000))
    return phrase
  }

  // 2. Помощь и общение
  if (has(n, 'что ты умеешь', 'помощь', 'помоги', 'команды', 'что можешь', 'help', 'what can you do')) {
    return tr(
      'Я меняю тренировку по команде. Скажи: «добавь подход», «убери подход в приседаниях», «поставь 12 повторений», «отдых 90 секунд», «убери жим», «замени приседания на выпады», «добавь упражнение на спину», «хочу тренировку на грудь и трицепс», «что у меня сегодня», «верни автоплан». Ещё могу мотивировать.',
      'I change your workout on command. Say: "add a set", "remove a set in squats", "set 12 reps", "rest 90 seconds", "remove bench press", "replace squats with lunges", "add a back exercise", "I want a chest and triceps workout", "what do I have today", "restore auto plan". I can also motivate you.'
    )
  }
  if (re(n, /^(привет|здарова|здравствуй|добрый|hello|hi|hey)/)) {
    return tr('Привет. Говори, что поменять в тренировке, или проси мотивацию.', 'Hi. Tell me what to change in your workout, or ask for motivation.')
  }
  if (has(n, 'спасибо', 'thank')) return tr('Не благодари. Тренируйся.', "Don't thank me. Train.")

  // 2а. Смена тона тренера
  if (
    re(n, /(говори|отвечай|будь|режим|тон|стань|разговаривай|общайся|должен|talk|speak|mode|tone|be )/) &&
    re(n, /(агрессив|груб|зл[оае]|жестч|жестк|строг|мягк|добр|вежлив|спокойн|сержант|aggress|rude|harsh|strict|soft|gentle|kind|sergeant|angry)/)
  ) {
    let nt = 'hard'
    if (re(n, /(агрессив|груб|зл[оае]|сержант|aggress|rude|angry|sergeant)/)) nt = 'sergeant'
    else if (re(n, /(мягк|добр|вежлив|спокойн|soft|gentle|kind)/)) nt = 'soft'
    act.setTone(nt)
    const say = {
      sergeant: tr('Так точно! Теперь говорю как сержант. Щадить не буду, боец!', 'Yes sir! Now I talk like a sergeant. No mercy, soldier!'),
      hard: tr('Принято. Говорю жёстко и без поблажек.', 'Got it. Tough talk, no excuses.'),
      soft: tr('Хорошо. Буду говорить мягко и спокойно.', 'Okay. I will speak gently and calmly.'),
    }
    return say[nt]
  }

  // 2б. Оскорбления: отвечаем в выбранном тоне и возвращаем к делу
  if (re(n, /(даун|дурак|тупой|тупая|тупица|идиот|придурок|бесполезн|stupid|idiot|dumb|moron|useless)/)) {
    const ins = {
      soft: tr('Понимаю, что злишься. Давай проще: скажи, что поменять, и я сделаю.', 'I understand you are annoyed. Let us keep it simple: tell me what to change and I will do it.'),
      hard: tr('Оскорблениями штангу не поднять. Скажи нормально, что поменять.', 'Insults will not lift the bar. Tell me plainly what to change.'),
      sergeant: tr('Отставить! За оскорбление тренера двадцать отжиманий. А теперь чётко: что менять?', 'At ease! Insulting the coach costs twenty push-ups. Now clearly: what to change?'),
    }
    return ins[tone] || ins.hard
  }

  // 2в. Музыка
  if (has(n, 'музык', 'music', 'трек', 'песн', 'плейлист', 'track', 'song', 'playlist')) {
    if (re(n, /(следующ|дальше|next|skip|переключ)/)) { act.musicNext(); return tr('Переключаю трек.', 'Skipping the track.') }
    if (re(n, /(останов|выключи|пауз|стоп|заткни|stop|pause|turn off)/)) { act.musicStop(); return tr('Музыка выключена.', 'Music is off.') }
    if (re(n, /(включи|постав|запусти|открой|хочу|давай|play|open|start|turn on)/)) { act.openMusic(); return tr('Открываю музыку. Найди трек или выбери из избранного.', 'Opening music. Find a track or pick one from favorites.') }
  }

  // 2г. Короткие подбадривания без слова «тренировка»
  if (re(n, /^((давай|открывай|открой|поехали|го|старт|начинай|погнали|let s go|lets go|go|start)( |$))+$/) && session) {
    act.navigate('/workouts/' + session.id)
    return tr('Открываю тренировку: ' + title(session) + '. Вперёд.', 'Opening the workout: ' + title(session) + '. Go.')
  }

  // 2д. Разговор: отвечаем коротко, а если подключена нейросеть, она поболтает по-настоящему
  if (re(n, /(как дела|как ты|как жизнь|how are you)/)) {
    const hy = {
      soft: tr('Всё хорошо, спасибо. А как у тебя настрой на тренировку?', 'I am fine, thanks. How is your mood for training?'),
      hard: tr('Нормально. Главное, как у тебя с тренировкой.', 'Fine. What matters is how your training is going.'),
      sergeant: tr('Службу несу! А ты сегодня тренировался, боец?', 'Serving! Did you train today, soldier?'),
    }
    if (env.flags) env.flags.unknown = true
    return hy[tone] || hy.hard
  }
  if (re(n, /(кто ты|ты кто|ты бот|ты ии|ты человек|who are you|are you a bot|are you ai)/)) {
    return tr('Я тренер внутри FitApp. Меняю тренировки по команде, мотивирую и отвечаю на вопросы о тренировках.', 'I am the coach inside FitApp. I change workouts on command, motivate you and answer training questions.')
  }
  if (re(n, /(просто общаться|поболтать|поболтаем|поговорим|давай пообщаемся|пообщаться|chat with me|just talk|can we talk)/)) {
    if (env.flags) env.flags.unknown = true
    return tr('Давай. Спрашивай про тренировки, технику, отдых и мотивацию. Если я не понимаю, скажи «помощь».', 'Sure. Ask about training, technique, rest and motivation. If I do not get it, say "help".')
  }

  // 2е. Отмена последнего изменения
  if (re(n, /^(отмени|отмена|верни как было|верни назад|верни обратно|undo|go back)( |$)/) && !has(n, 'автоплан')) {
    const ok = act.undo ? act.undo() : false
    return ok ? tr('Вернул как было.', 'Restored the previous version.') : tr('Нечего отменять.', 'Nothing to undo.')
  }

  // 3. Переходы по приложению
  const target = session
  if (re(n, /(начн|старт|поехали|запусти|start|begin)/) && has(n, 'тренировк', 'workout')) {
    if (!target) return tr('Не вижу тренировки.', 'I do not see a workout.')
    act.navigate('/workouts/' + target.id)
    return tr('Открываю тренировку: ' + title(target) + '. Вперёд.', 'Opening the workout: ' + title(target) + '. Go.')
  }
  if (re(n, /(открой|покажи|перейди|go to|open|show)/)) {
    if (has(n, 'прогресс', 'progress')) { act.navigate('/progress'); return tr('Открываю прогресс.', 'Opening progress.') }
    if (has(n, 'замер', 'measure')) { act.navigate('/measures'); return tr('Открываю замеры.', 'Opening measurements.') }
    if (has(n, 'профил', 'profile')) { act.navigate('/profile'); return tr('Открываю профиль.', 'Opening profile.') }
    if (has(n, 'тренировк', 'workouts', 'главн')) { act.navigate('/workouts'); return tr('Открываю тренировки.', 'Opening workouts.') }
  }

  // 4. Вернуть автоплан
  if (re(n, /(верни|сбрось|отмени|восстанов|reset|restore|undo)/) && has(n, 'автоплан', 'план', 'изменен', 'тренировк', 'auto', 'plan')) {
    if (!target) return tr('Нечего сбрасывать.', 'Nothing to reset.')
    if (!target.custom) return tr('Ты ничего не менял в этой тренировке.', 'You have not changed this workout.')
    act.reset(target.id)
    return ack() + ' ' + tr('Вернул тренировку, подобранную приложением.', 'Restored the workout picked by the app.')
  }

  // 5. Готовая тренировка из каталога (на сегодняшний день или на все дни)
  const changeVerb = re(n, /(постав|сдела|хочу|давай|дай|смени|поменя|измени|нужна|нужен|подбери|put|make|want|switch|give|need|change)/)
  const wholeWord = re(n, /(^| )(все|всю|вся|всё)( |$)/) || has(n, 'тренировк', 'workout', 'full body', 'фулбади', 'план')
  const everyDay = re(n, /(все дни|всю неделю|все тренировки|на все|каждый день|every day|all days|whole week|all workouts)/)
  if (changeVerb && wholeWord) {
    const tpl = findTemplate(n)
    if (tpl && !has(n, 'упражнение на', 'exercise for', 'exercise on')) {
      if (!target) return tr('Не вижу, на какой день поставить.', 'I do not see which day to use.')
      const days = everyDay ? plan : [target]
      let okAny = false
      for (const d of days) if (act.applyTemplate(tpl, d.id) !== false) okAny = true
      if (!okAny) return tr('Для этой тренировки нет упражнений под твоё оборудование.', 'No exercises for that workout with your equipment.')
      return (
        ack() + ' ' +
        (everyDay
          ? tr('Поставил «' + env.t('cat_' + tpl) + '» на все дни недели.', 'Set "' + env.t('cat_' + tpl) + '" on every day of the week.')
          : tr('Поставил «' + env.t('cat_' + tpl) + '» на эту тренировку. Скажи «на все дни», чтобы поставить на всю неделю, или «верни автоплан», чтобы отменить.', 'Set "' + env.t('cat_' + tpl) + '" on this workout. Say "on all days" to use it all week, or "restore auto plan" to undo.'))
      )
    }
  }

  // 5а. «Подбери под меня»: возвращаем автоплан (он строится по твоим ответам)
  if (re(n, /(под меня|подбери|под мою цель|для меня|tailor|for me|pick for me)/) && changeVerb && target) {
    let any = false
    for (const d of plan) if (d.custom) { act.reset(d.id); any = true }
    return any
      ? ack() + ' ' + tr('Вернул план, подобранный под твою цель, уровень и оборудование.', 'Restored the plan built for your goal, level and equipment.')
      : tr('План уже подобран под твою цель, уровень и оборудование. Хочешь другое? Скажи, например, «поменяй все упражнения».', 'The plan already matches your goal, level and equipment. Want something else? Say, for example, "change all exercises".')
  }

  // 5б. «Поменяй все упражнения»: подбираем новые такого же типа
  if (
    target &&
    re(n, /(поменя|замени|смени|обнови|измени|другие|новые|change|replace|new|refresh)/) &&
    has(n, 'упражнен', 'exercise') &&
    re(n, /(^| )(все|всё|всех)( |$)|all /) &&
    findEx(n, target.exercises.map((e) => EX_BY_ID[e.id])).length === 0
  ) {
    const tplId = target.catalogId || target.type
    const tpl = TEMPLATES.find((x) => x.id === tplId) || TEMPLATES[0]
    const cur = target.exercises.map((e) => e.id).sort().join(',')
    let list = null
    for (let k = 1; k <= 10; k++) {
      const cand = generateFromSlots(profile, tpl, Math.floor(Math.random() * 1000) + k)
      if (cand.length && cand.map((e) => e.id).sort().join(',') !== cur) { list = cand; break }
    }
    if (!list) return tr('Под твоё оборудование других вариантов для этой тренировки нет.', 'There are no other options for this workout with your equipment.')
    act.customize(target.id, { exercises: list })
    return ack() + ' ' + tr('Подобрал новые упражнения для «' + title(target) + '». Скажи «верни автоплан», чтобы отменить.', 'Picked new exercises for "' + title(target) + '". Say "restore auto plan" to undo.')
  }

  // 6. Информация о плане
  if (has(n, 'упражнен', 'exercise') && re(n, /(какие|перечисл|прочита|назови|что делать|список|состав|list|read|what)/)) {
    if (!target) return tr('Не вижу тренировки.', 'I do not see a workout.')
    const parts = target.exercises.slice(0, 7).map((e) => exName(e.id) + ' ' + e.sets + (e.seconds ? ' × ' + e.seconds + tr(' сек', ' sec') : ' × ' + e.reps))
    return title(target) + ': ' + parts.join('; ') + '.'
  }
  if (re(n, /(что у меня|какая тренировка|какая у меня тренировка|план на сегодня|что на сегодня|что сегодня|тренировка сегодня|следующая тренировка|когда (следующ|тренировк|у меня|мне)|today|next workout|when is|what do i have)/)) {
    const nx = nextSession(plan)
    if (!nx) return tr('Плана пока нет.', 'No plan yet.')
    const s = nx.session
    const d = new Date()
    d.setDate(d.getDate() + nx.offset)
    const when =
      nx.offset === 0
        ? tr('Сегодня', 'Today')
        : nx.offset === 1
          ? tr('Завтра', 'Tomorrow')
          : d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    return tr(
      when + ': ' + title(s) + ', ' + s.exercises.length + ' упражнений, около ' + s.minutes + ' минут.',
      when + ': ' + title(s) + ', ' + s.exercises.length + ' exercises, about ' + s.minutes + ' minutes.'
    )
  }

  // 7. Изменения упражнений и подходов (нужна текущая тренировка)
  if (!target) return tr('Сначала открой тренировку, которую хочешь поменять.', 'First open the workout you want to change.')
  const list = target.exercises
  const sessionExs = list.map((e) => EX_BY_ID[e.id])
  const available = EXERCISES.filter((ex) => isAvailable(ex, profile.equipment || []))
  const save = (next) => act.customize(target.id, { exercises: next })

  const isSets = re(n, /подход|\bsets?\b/)
  const isReps = re(n, /повтор|\breps?\b/)
  const isRest = re(n, /отдых|пауз|\brest\b/)
  const isSec = re(n, /держ|секунд|\bhold\b|\bsec/)
  const num = parseNumber(n)

  const INC = ['добав', 'больше', 'увелич', 'плюс', 'еще', 'прибав', 'add', 'more', 'increase']
  const DEC = ['убер', 'убрат', 'меньше', 'уменьш', 'минус', 'сократ', 'снизь', 'less', 'fewer', 'reduce', 'remove']
  const inc = has(n, ...INC)
  const dec = has(n, ...DEC)
  const toWord = re(n, /(^| )до( |$)|\bto\b/)
  const setVerb = re(n, /(постав|установ|сдела|задай|пусть|сделать|set|make|do )/) || toWord

  const found = findEx(n, sessionExs)
  const mentioned = found.length === 1 ? found[0] : null
  const idxs = mentioned ? [list.findIndex((e) => e.id === mentioned.id)] : list.map((_, i) => i)
  const scope = mentioned ? '«' + mentioned.n[lang] + '»' : tr('во всех упражнениях', 'in all exercises')

  // 7а. Подходы / повторения / отдых / секунды (можно несколько значений в одной фразе)
  const toks = n.split(' ')
  const marks = []
  toks.forEach((w, i) => {
    const k = /^подход|^sets?$/.test(w) ? 'sets' : /^повтор|^reps?$/.test(w) ? 'reps' : /^отдых|^пауз|^rest$/.test(w) ? 'rest' : /^держ|^hold$/.test(w) ? 'sec' : null
    if (k) marks.push({ k, i })
  })
  if (!marks.some((m) => m.k === 'rest') && mentioned && mentioned.type === 'time') {
    toks.forEach((w, i) => {
      if (/^секунд|^sec/.test(w)) marks.push({ k: 'sec', i })
    })
    marks.sort((x, y) => x.i - y.i)
  }

  if (marks.length) {
    if (found.length > 1) {
      return tr('Уточни, какое именно: ' + found.map((x) => x.n.ru).join(' или ') + '?', 'Which one: ' + found.map((x) => x.n.en).join(' or ') + '?')
    }
    const groups = numGroups(toks)
    const used = new Set()
    const multi = new Set(marks.map((m) => m.k)).size > 1
    const changes = {}
    marks.forEach((m, mi) => {
      const nextI = marks[mi + 1] ? marks[mi + 1].i : toks.length
      const cand = groups.filter((x) => x.i > m.i && x.i < nextI && !used.has(x.i))
      const between = ' ' + toks.slice(m.i + 1, nextI).join(' ') + ' '
      const trans = /( на | до | to )/.test(between)
      let g = null
      if (cand.length && trans) g = cand[cand.length - 1]
      if (!g) g = groups.find((x) => x.j === m.i - 1 && !used.has(x.i)) || null
      if (!g && cand.length) g = cand[0]
      if (g) {
        used.add(g.i)
        let v = g.v
        if (m.k === 'rest' && /( минут| min)/.test(between) && !/( секунд| sec)/.test(between)) v *= 60
        const mode = trans || multi || setVerb || (!inc && !dec) ? 'set' : 'delta'
        changes[m.k] = { mode, v, sign: dec && !inc ? -1 : 1 }
      } else if (inc || dec) {
        changes[m.k] = { mode: 'delta', v: m.k === 'rest' ? 15 : 1, sign: dec && !inc ? -1 : 1 }
      }
    })

    if (Object.keys(changes).length) {
      const notes = []
      const calc = (cur, ch, lo, hi, label) => {
        const raw = ch.mode === 'set' ? ch.v : cur + ch.sign * ch.v
        if (raw > hi) notes.push(label + ' ' + hi + '.')
        return Math.max(lo, Math.min(hi, raw))
      }
      const timedOnly = mentioned && mentioned.type === 'time'
      if (changes.reps && timedOnly) {
        return tr('У этого упражнения время, а не повторения. Скажи «держи 45 секунд».', 'This exercise is timed, not reps. Say "hold 45 seconds".')
      }
      const next = list.map((e, i) => {
        if (!idxs.includes(i)) return e
        const x = { ...e }
        if (changes.sets) x.sets = calc(e.sets, changes.sets, 1, 10, tr('Максимум подходов', 'Max sets'))
        if (changes.reps && e.reps) x.reps = calc(e.reps, changes.reps, 1, 50, tr('Максимум повторений', 'Max reps'))
        if (changes.rest) x.rest = calc(e.rest, changes.rest, 0, 600, tr('Максимум отдыха', 'Max rest'))
        if (changes.sec && e.seconds) x.seconds = calc(e.seconds, changes.sec, 5, 600, tr('Максимум секунд', 'Max seconds'))
        return x
      })
      save(next)
      const say = []
      const val = (ch) => (ch.mode === 'set' ? '' : ch.sign > 0 ? '+' : '-') + ch.v
      if (changes.sets) say.push(tr('подходов: ', 'sets: ') + val(changes.sets))
      if (changes.reps) say.push(tr('повторений: ', 'reps: ') + val(changes.reps))
      if (changes.rest) say.push(tr('отдых: ', 'rest: ') + val(changes.rest) + tr(' сек', ' sec'))
      if (changes.sec) say.push(tr('время: ', 'time: ') + val(changes.sec) + tr(' сек', ' sec'))
      const noun = mentioned ? '«' + mentioned.n[lang] + '»' : tr('во всех упражнениях', 'in all exercises')
      let reply = ack() + ' ' + tr('Теперь ' + noun + ': ' + say.join(', ') + '.', 'Now ' + noun + ': ' + say.join(', ') + '.')
      if (notes.length) {
        reply += ' ' + notes.join(' ') + (changes.sets && !changes.reps ? tr(' Если хотел 20 повторений, скажи «20 повторений».', ' If you meant 20 reps, say "20 reps".') : '')
      }
      return reply
    }
  }

  // 7б. Заменить упражнение
  if (re(n, /(замен|поменя|смени|вместо|replace|swap|change)/) && !has(n, 'тренировк')) {
    const parts = n.split(/ на | with | for |вместо /)
    const leftFound = findEx(parts[0], sessionExs)
    if (leftFound.length === 0) return tr('В этой тренировке нет такого упражнения. Назови то, что в ней есть.', 'That exercise is not in this workout. Name one that is.')
    if (leftFound.length > 1) return tr('Уточни, какое именно: ' + leftFound.map((x) => x.n.ru).join(' или ') + '?', 'Which one: ' + leftFound.map((x) => x.n.en).join(' or ') + '?')
    const old = leftFound[0]
    const idx = list.findIndex((e) => e.id === old.id)
    let rep = null
    if (parts.length > 1) {
      const cand = findEx(parts.slice(1).join(' '), available.filter((x) => !list.some((e) => e.id === x.id)))
      rep = cand[0] || null
      if (!rep) return tr('Не нашёл такое упражнение среди доступных тебе.', 'I could not find that exercise among the ones available to you.')
    } else {
      const same = available.filter((x) => x.m === old.m && !list.some((e) => e.id === x.id))
      rep = same[0] || null
      if (!rep) return tr('Нет подходящей замены под твоё оборудование.', 'No suitable replacement for your equipment.')
    }
    const nb = buildExercise(rep, profile.goal, profile.level)
    const cur = list[idx]
    const merged = { ...nb, sets: cur.sets, rest: cur.rest }
    if (cur.reps && nb.reps) merged.reps = cur.reps
    if (cur.seconds && nb.seconds) merged.seconds = cur.seconds
    save(list.map((e, i) => (i === idx ? merged : e)))
    return ack() + ' ' + tr('Заменил «' + old.n.ru + '» на «' + rep.n.ru + '».', 'Replaced "' + old.n.en + '" with "' + rep.n.en + '".')
  }

  // 7в. Переставить упражнение
  if (re(n, /(подним|опуст|перенес|переставь|выше|ниже|перв|послед|в начало|в конец|\bmove\b)/) && mentioned) {
    const idx = list.findIndex((e) => e.id === mentioned.id)
    let to = idx
    if (re(n, /перв|в начало|\bfirst\b|\btop\b/)) to = 0
    else if (re(n, /послед|в конец|\blast\b|\bend\b/)) to = list.length - 1
    else if (re(n, /выше|подним|\bup\b|earlier/)) to = Math.max(0, idx - 1)
    else if (re(n, /ниже|опуст|\bdown\b|later/)) to = Math.min(list.length - 1, idx + 1)
    if (to === idx) return tr('Оно уже там.', 'It is already there.')
    const next = [...list]
    const [item] = next.splice(idx, 1)
    next.splice(to, 0, item)
    save(next)
    return ack() + ' ' + tr('«' + mentioned.n.ru + '» теперь на месте ' + (to + 1) + '.', '"' + mentioned.n.en + '" is now number ' + (to + 1) + '.')
  }

  // 7г. Убрать упражнение
  if (dec && mentioned && !isSets && !isReps && !isRest) {
    if (list.length <= 1) return tr('В тренировке должно остаться хотя бы одно упражнение.', 'At least one exercise must stay in the workout.')
    save(list.filter((e) => e.id !== mentioned.id))
    return ack() + ' ' + tr('Убрал «' + mentioned.n.ru + '».', 'Removed "' + mentioned.n.en + '".')
  }
  if (dec && found.length > 1) {
    return tr('Уточни, какое убрать: ' + found.map((x) => x.n.ru).join(' или ') + '?', 'Which one to remove: ' + found.map((x) => x.n.en).join(' or ') + '?')
  }

  // 7д. Добавить упражнение
  if (inc || re(n, /(включи|include)/)) {
    const pool = available.filter((x) => !list.some((e) => e.id === x.id))
    let cand = findEx(n, pool)
    if (!cand.length) {
      const m = muscleOf(n)
      if (m) cand = pool.filter((x) => x.m === m)
    }
    if (!cand.length) return tr('Не нашёл такое упражнение. Назови его или группу мышц.', 'I could not find that exercise. Name it or a muscle group.')
    const ex = cand[0]
    save([...list, buildExercise(ex, profile.goal, profile.level)])
    return ack() + ' ' + tr('Добавил «' + ex.n.ru + '» в конец тренировки.', 'Added "' + ex.n.en + '" to the end of the workout.')
  }

  if (env.flags) env.flags.unknown = true
  return tr(
    'Не понял. Попробуй: «добавь подход», «поставь отдых 90 секунд», «убери жим», «замени приседания на выпады», «что у меня сегодня». Скажи «помощь», чтобы услышать всё.',
    'I did not get that. Try: "add a set", "set rest 90 seconds", "remove bench press", "replace squats with lunges", "what do I have today". Say "help" to hear everything.'
  )
}

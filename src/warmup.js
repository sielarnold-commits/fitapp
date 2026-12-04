// Разминка и растяжка под мышцы, которые работают в тренировке.
import { EX_BY_ID } from './exercises.js'

const W = (id, ru, en, tru, ten, s) => ({ id, name: { ru, en }, tip: { ru: tru, en: ten }, seconds: s })

const GENERAL = [
  W('march', 'Марш на месте', 'March in place',
    'Поднимай колени и двигай руками. Разогрей тело и пульс.',
    'Lift your knees and swing your arms. Warm up your body and pulse.', 40),
  W('arm_circles', 'Круги руками', 'Arm circles',
    'Большие круги прямыми руками, 15 секунд вперёд и 15 назад.',
    'Big circles with straight arms, 15 seconds forward and 15 back.', 30),
  W('hip_circles', 'Круги тазом', 'Hip circles',
    'Руки на поясе, широкие круги тазом в обе стороны.',
    'Hands on hips, wide hip circles in both directions.', 30),
  W('torso_twist', 'Повороты корпуса', 'Torso twists',
    'Ноги на ширине плеч, плавно поворачивай корпус влево и вправо.',
    'Feet shoulder-width apart, smoothly rotate your torso left and right.', 30),
]

const WARM = {
  chest: [W('arm_swings', 'Махи руками «обнимашки»', 'Arm hugs',
    'Разводи руки в стороны и обнимай себя, как ножницами.',
    'Open your arms wide and hug yourself, like scissors.', 30)],
  shoulders: [W('shoulder_rolls', 'Круги плечами', 'Shoulder rolls',
    'Плавно крути плечами вперёд, потом назад.',
    'Slowly roll your shoulders forward, then back.', 30)],
  back: [W('cat_cow', 'Кошка-корова', 'Cat-cow',
    'На четвереньках по очереди прогибай и округляй спину.',
    'On all fours, alternately arch and round your back.', 40)],
  legs: [
    W('leg_swings', 'Махи ногами', 'Leg swings',
      'Держись за опору, маховые движения ногой вперёд-назад и в стороны.',
      'Hold onto support, swing each leg forward-back and sideways.', 40),
    W('slow_squats', 'Лёгкие приседания', 'Easy squats',
      'Несколько неглубоких приседаний без веса, медленно.',
      'A few shallow bodyweight squats, slowly.', 40),
  ],
  biceps: [W('wrist_circles', 'Круги кистями и локтями', 'Wrist and elbow circles',
    'Разомни кисти и локти круговыми движениями.',
    'Loosen your wrists and elbows with circular motions.', 30)],
  triceps: [W('wrist_circles', 'Круги кистями и локтями', 'Wrist and elbow circles',
    'Разомни кисти и локти круговыми движениями.',
    'Loosen your wrists and elbows with circular motions.', 30)],
  core: [W('side_bends', 'Наклоны в стороны', 'Side bends',
    'Скользи рукой вдоль ноги, тянись вбок, затем в другую сторону.',
    'Slide a hand down your leg, reach sideways, then switch.', 30)],
}

const STRETCH = {
  chest: [W('chest_stretch', 'Растяжка груди', 'Chest stretch',
    'Руки на косяк двери или сцепи за спиной и мягко разведи плечи.',
    'Hands on a door frame or clasped behind you, gently open your chest.', 30)],
  back: [W('childs_pose', 'Поза ребёнка', "Child's pose",
    'На коленях вытяни руки вперёд и опусти таз на пятки.',
    'On your knees, stretch your arms forward and sit back on your heels.', 30)],
  legs: [
    W('quad_stretch', 'Растяжка бедра спереди', 'Quad stretch',
      'Стоя, подтяни пятку к ягодице, колени вместе. По 15 секунд на ногу.',
      'Standing, pull your heel to your glute, knees together. 15 seconds per leg.', 30),
    W('hamstring_stretch', 'Растяжка бедра сзади', 'Hamstring stretch',
      'Сидя, тянись к стопам прямой спиной. Не округляй поясницу.',
      'Seated, reach toward your feet with a straight back.', 30),
    W('calf_stretch', 'Растяжка икр', 'Calf stretch',
      'Руки на стену, одну ногу отведи назад, пятка на полу. По 15 секунд.',
      'Hands on a wall, one leg back, heel on the floor. 15 seconds each.', 30),
  ],
  shoulders: [W('shoulder_stretch', 'Растяжка плеча', 'Shoulder stretch',
    'Подтяни руку поперёк груди другой рукой. По 15 секунд на сторону.',
    'Pull one arm across your chest with the other. 15 seconds per side.', 30)],
  biceps: [W('biceps_stretch', 'Растяжка бицепса', 'Biceps stretch',
    'Ладонь на стену за спиной, медленно повернись от неё.',
    'Palm on a wall behind you, slowly turn away from it.', 30)],
  triceps: [W('triceps_stretch', 'Растяжка трицепса', 'Triceps stretch',
    'Рука за голову, другой рукой мягко тяни локоть. По 15 секунд на руку.',
    'Hand behind your head, gently pull the elbow with the other. 15 seconds each.', 30)],
  core: [W('cobra', 'Растяжка пресса', 'Abs stretch',
    'Лёжа на животе, прогнись вверх, опираясь на руки. Без боли.',
    'Lying on your belly, press up on your hands. Stay pain-free.', 30)],
}

function musclesOf(session) {
  const out = []
  for (const e of session.exercises) {
    const ex = EX_BY_ID[e.id]
    if (ex && !out.includes(ex.m)) out.push(ex.m)
  }
  return out
}

export function buildWarmup(session) {
  const items = [GENERAL[0], GENERAL[1]]
  const seen = new Set(items.map((x) => x.id))
  for (const m of musclesOf(session)) {
    for (const it of WARM[m] || []) {
      if (!seen.has(it.id)) {
        seen.add(it.id)
        items.push(it)
      }
    }
  }
  if (items.length < 5) items.push(GENERAL[2])
  return items.slice(0, 6)
}

export function buildStretch(session) {
  const items = []
  const seen = new Set()
  for (const m of musclesOf(session)) {
    for (const it of STRETCH[m] || []) {
      if (!seen.has(it.id)) {
        seen.add(it.id)
        items.push(it)
      }
    }
  }
  return items.slice(0, 7)
}

// Примерная длительность в минутах (с паузами на подготовку)
export function careMinutes(items) {
  const sec = items.reduce((s, x) => s + x.seconds + 3, 0)
  return Math.max(1, Math.round(sec / 60))
}

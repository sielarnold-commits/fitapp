// Рисованные человечки: два кадра (начало и конец движения) и стрелка.
// Вид сбоку, человек смотрит вправо. Позы задаются ключевыми точками,
// а сгибы коленей и локтей считаются автоматически (IK).

const L = { T: 19, S: 18, TO: 22, UA: 12, FA: 12, R: 5.5, NECK: 3 }
const BODY = '#b4b4c2'
const FAR = '#6c6c7a'
const ACC = '#c6ff3d'
const EQC = '#d8d8e2'

const rad = (d) => (d * Math.PI) / 180
const f1 = (n) => Math.round(n * 10) / 10

function ik(root, target, a, b, s) {
  const dx = target[0] - root[0]
  const dy = target[1] - root[1]
  const d = Math.hypot(dx, dy)
  const base = Math.atan2(dy, dx)
  const dd = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.01)
  const cosA = (a * a + dd * dd - b * b) / (2 * a * dd)
  const A = Math.acos(Math.max(-1, Math.min(1, cosA)))
  return {
    mid: [root[0] + a * Math.cos(base + s * A), root[1] + a * Math.sin(base + s * A)],
    end: [root[0] + dd * Math.cos(base), root[1] + dd * Math.sin(base)],
  }
}

function solve(p) {
  if (p.front) return solveFront(p)
  const H = p.H
  const tor = p.tor !== undefined ? p.tor : -90
  const S = p.S || [H[0] + L.TO * Math.cos(rad(tor)), H[1] + L.TO * Math.sin(rad(tor))]
  const leg = ik(H, p.K, L.T, L.S, p.kd !== undefined ? p.kd : -1)
  const arm = p.W ? ik(S, p.W, L.UA, L.FA, p.ed !== undefined ? p.ed : 1) : null
  const leg2 = p.K2 ? ik(H, p.K2, L.T, L.S, p.kd2 !== undefined ? p.kd2 : p.kd !== undefined ? p.kd : -1) : null
  const arm2 = p.W2 ? ik(S, p.W2, L.UA, L.FA, p.ed2 !== undefined ? p.ed2 : 1) : null
  const ux = S[0] - H[0]
  const uy = S[1] - H[1]
  const un = Math.hypot(ux, uy) || 1
  const hd = p.head !== undefined ? [Math.cos(rad(p.head)), Math.sin(rad(p.head))] : [ux / un, uy / un]
  const head = [S[0] + (L.NECK + L.R) * hd[0], S[1] + (L.NECK + L.R) * hd[1]]
  return {
    H, S, head,
    knee: leg.mid, K: leg.end,
    elbow: arm && arm.mid, W: arm && arm.end,
    knee2: leg2 && leg2.mid, K2: leg2 && leg2.end,
    elbow2: arm2 && arm2.mid, W2: arm2 && arm2.end,
    foot: p.foot !== undefined ? p.foot : 0,
    footLen: p.footLen || 6,
  }
}

function solveFront(p) {
  const a = rad(p.arm)
  const lS = [47, 36]
  const rS = [63, 36]
  const WL = [lS[0] - 24 * Math.sin(a), lS[1] + 24 * Math.cos(a)]
  const WR = [rS[0] + 24 * Math.sin(a), rS[1] + 24 * Math.cos(a)]
  return { front: true, lS, rS, WL, WR, W: WR, H: [55, 57], S: [55, 35], head: [55, 26], K: [60, 94] }
}

// ---------- рисование ----------
function seg(a, b, color, w) {
  return '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) +
    '" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>'
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function eqSvg(item, j) {
  const at = item.at ? j[item.at] : null
  if (item.t === 'bar' && at) {
    return '<circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="6.5" fill="#2a2a33" stroke="' + EQC +
      '" stroke-width="2"/><circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="1.6" fill="' + EQC + '"/>'
  }
  if (item.t === 'db' && at) {
    return '<rect x="' + f1(at[0] - 3.5) + '" y="' + f1(at[1] - 6) + '" width="7" height="12" rx="2" fill="#2a2a33" stroke="' + EQC + '" stroke-width="1.8"/>'
  }
  if (item.t === 'bench') {
    return '<rect x="' + item.x + '" y="' + item.y + '" width="' + item.w + '" height="6" rx="2" fill="#4a4a58"/>' +
      '<line x1="' + (item.x + 6) + '" y1="' + (item.y + 6) + '" x2="' + (item.x + 6) + '" y2="97" stroke="#4a4a58" stroke-width="3"/>' +
      '<line x1="' + (item.x + item.w - 6) + '" y1="' + (item.y + 6) + '" x2="' + (item.x + item.w - 6) + '" y2="97" stroke="#4a4a58" stroke-width="3"/>'
  }
  if (item.t === 'pullbar') {
    return '<line x1="' + item.x1 + '" y1="' + item.y + '" x2="' + item.x2 + '" y2="' + item.y + '" stroke="' + EQC + '" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="' + item.x1 + '" y1="' + item.y + '" x2="' + item.x1 + '" y2="97" stroke="#4a4a58" stroke-width="3"/>' +
      '<line x1="' + item.x2 + '" y1="' + item.y + '" x2="' + item.x2 + '" y2="97" stroke="#4a4a58" stroke-width="3"/>'
  }
  if (item.t === 'wall') {
    return '<line x1="' + item.x + '" y1="14" x2="' + item.x + '" y2="97" stroke="#4a4a58" stroke-width="4"/>'
  }
  if (item.t === 'band' && at) {
    const to = item.to ? (Array.isArray(item.to) ? item.to : j[item.to]) : null
    if (to) {
      return '<line x1="' + f1(to[0]) + '" y1="' + f1(to[1]) + '" x2="' + f1(at[0]) + '" y2="' + f1(at[1]) +
        '" stroke="' + ACC + '" stroke-width="1.8" stroke-dasharray="3 2" opacity="0.8"/>'
    }
  }
  return ''
}

function frameSvg(pose, hl) {
  const j = solve(pose)
  let s = '<line x1="4" y1="97" x2="116" y2="97" stroke="#3a3a46" stroke-width="2" stroke-linecap="round"/>'

  // предметы, которые должны быть позади человека
  for (const it of pose.eq || []) if (it.t === 'bench' || it.t === 'wall' || it.t === 'pullbar') s += eqSvg(it, j)

  if (j.front) {
    const acc = hl === 'shoulders'
    s += seg([51, 57], [50, 94], BODY, 5) + seg([59, 57], [60, 94], BODY, 5)
    s += seg([55, 33], [55, 57], BODY, 9) + seg([47, 36], [63, 36], acc ? ACC : BODY, 5)
    s += seg(j.lS, j.WL, acc ? ACC : BODY, 5) + seg(j.rS, j.WR, acc ? ACC : BODY, 5)
    s += '<circle cx="55" cy="26" r="' + L.R + '" fill="' + BODY + '"/>'
    for (const it of pose.eq || []) {
      if (it.t === 'db') {
        s += eqSvg({ t: 'db', at: 'WL' }, j) + eqSvg({ t: 'db', at: 'WR' }, j)
      }
    }
    return { svg: s, j }
  }

  const legs = hl === 'legs'
  const core = hl === 'core'
  const back = hl === 'back'
  const chest = hl === 'chest'
  const arms = hl === 'biceps' || hl === 'triceps'

  // дальние конечности
  if (j.K2) s += seg(j.H, j.knee2, FAR, 5) + seg(j.knee2, j.K2, FAR, 5)
  if (j.W2) s += seg(j.S, j.elbow2, FAR, 4) + seg(j.elbow2, j.W2, FAR, 4)

  // нога
  const legC = legs ? ACC : BODY
  s += seg(j.H, j.knee, legC, 5.5) + seg(j.knee, j.K, legC, 5)
  const ft = [j.K[0] + p0(j.footLen) * Math.cos(rad(j.foot)), j.K[1] + p0(j.footLen) * Math.sin(rad(j.foot))]
  s += seg(j.K, ft, BODY, 3.5)

  // туловище
  s += seg(j.H, j.S, BODY, 8)
  if (core) s += seg(j.H, mix(j.H, j.S, 0.6), ACC, 8)
  if (back) s += seg(j.H, j.S, ACC, 8)
  if (chest) s += seg(mix(j.H, j.S, 0.45), j.S, ACC, 8)
  if (hl === 'shoulders') s += '<circle cx="' + f1(j.S[0]) + '" cy="' + f1(j.S[1]) + '" r="5.5" fill="' + ACC + '"/>'

  // рука
  if (j.W) {
    s += seg(j.S, j.elbow, arms ? ACC : BODY, 4.5) + seg(j.elbow, j.W, BODY, 4)
    s += '<circle cx="' + f1(j.W[0]) + '" cy="' + f1(j.W[1]) + '" r="2.4" fill="' + BODY + '"/>'
  }

  // голова
  s += '<circle cx="' + f1(j.head[0]) + '" cy="' + f1(j.head[1]) + '" r="' + L.R + '" fill="' + BODY + '"/>'

  // предметы поверх
  for (const it of pose.eq || []) if (it.t === 'bar' || it.t === 'db' || it.t === 'band') s += eqSvg(it, j)
  return { svg: s, j }
}

function p0(x) {
  return x
}

function arrowSvg(a, b, opts) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const d = Math.hypot(dx, dy)
  if (d < 6) return ''
  const u = [dx / d, dy / d]
  const n = [-u[1], u[0]]
  const tip = b
  const base = [tip[0] - u[0] * 6.5, tip[1] - u[1] * 6.5]
  const p1 = [base[0] + n[0] * 3.6, base[1] + n[1] * 3.6]
  const p2 = [base[0] - n[0] * 3.6, base[1] - n[1] * 3.6]
  const col = ACC
  const op = opts.dim ? 0.45 : 1
  return '<g opacity="' + op + '">' +
    '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(base[0]) + '" y2="' + f1(base[1]) + '" stroke="' + col +
    '" stroke-width="2.4" stroke-linecap="round"' + (opts.dim ? ' stroke-dasharray="3 3"' : '') + '/>' +
    '<polygon points="' + f1(tip[0]) + ',' + f1(tip[1]) + ' ' + f1(p1[0]) + ',' + f1(p1[1]) + ' ' + f1(p2[0]) + ',' + f1(p2[1]) + '" fill="' + col + '"/></g>'
}

function badge(n) {
  return '<circle cx="10" cy="10" r="7" fill="#2a2a33"/><text x="10" y="13.2" text-anchor="middle" font-size="9" font-weight="700" fill="' + EQC + '" font-family="system-ui,sans-serif">' + n + '</text>'
}

export function figureSvg(exId) {
  const fig = FIGS[exId]
  if (!fig) return null
  const A = frameSvg(fig.A, fig.hl)
  const single = !fig.B
  const B = single ? null : frameSvg(fig.B, fig.hl)

  let arrows1 = ''
  let arrows2 = ''
  if (!single) {
    for (const ar of fig.arrows || []) {
      const ja = A.j[ar.j]
      const jb = B.j[ar.j]
      if (!ja || !jb) continue
      const o = ar.off || [0, 0]
      const a = [ja[0] + o[0], ja[1] + o[1]]
      const b = [jb[0] + o[0], jb[1] + o[1]]
      arrows1 += arrowSvg(a, b, {})
      arrows2 += arrowSvg(b, a, { dim: true })
    }
  }

  let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 104" role="img">'
  if (single) {
    out += '<g transform="translate(65,0)">' + A.svg + '</g>'
  } else {
    out += '<g>' + A.svg + arrows1 + badge(1) + '</g>'
    out += '<g transform="translate(130,0)">' + B.svg + arrows2 + badge(2) + '</g>'
    out += '<path d="M121 52 L127 52" stroke="#5a5a66" stroke-width="2" stroke-linecap="round"/>'
  }
  out += '</svg>'
  return out
}

export function hasFigure(exId) {
  return !!FIGS[exId]
}

// ---------- позы ----------
const ST = { H: [55, 57], tor: -90, K: [55, 94] }
const BAR = (at) => ({ t: 'bar', at })
const DB = (at) => ({ t: 'db', at })

const SQ_DEEP = { H: [42, 75], tor: -62, K: [55, 94] }
const PUSH_UP = { S: [84, 70], H: [63.5, 78], K: [30, 91], W: [84, 94], foot: 75 }
const PUSH_DN = { S: [86, 82], H: [64.3, 85.5], K: [30, 91], W: [86, 94], foot: 75 }
const BENCH = { t: 'bench', x: 16, y: 77, w: 62 }
const LYING = { H: [62, 70], tor: 180, K: [82, 94] }

const FIGS = {
  // ----- ноги -----
  squat: {
    hl: 'legs',
    A: { ...ST, W: [75, 36] },
    B: { ...SQ_DEEP, W: [74, 58] },
    arrows: [{ j: 'H', off: [-13, 0] }],
  },
  jump_squat: {
    hl: 'legs',
    A: { ...SQ_DEEP, W: [66, 58] },
    B: { H: [55, 44], tor: -90, K: [55, 81], W: [68, 12], foot: 60 },
    arrows: [{ j: 'H', off: [-14, 0] }],
  },
  goblet_squat: {
    hl: 'legs',
    A: { ...ST, W: [63, 39], eq: [DB('W')] },
    B: { H: [44, 74], tor: -75, K: [55, 94], W: [58, 56], eq: [DB('W')] },
    arrows: [{ j: 'H', off: [-13, 0] }],
  },
  barbell_squat: {
    hl: 'legs',
    A: { ...ST, W: [50, 33], ed: -1, eq: [BAR('W')] },
    B: { H: [41, 75], tor: -58, K: [55, 94], W: [47, 55], ed: -1, eq: [BAR('W')] },
    arrows: [{ j: 'H', off: [-13, 0] }],
  },
  rdl: {
    hl: 'legs',
    A: { ...ST, W: [55, 61], eq: [BAR('W')] },
    B: { H: [45, 60], tor: -18, K: [55, 94], W: [66, 78], eq: [BAR('W')] },
    arrows: [{ j: 'S', off: [-2, -12] }],
  },
  lunge: {
    hl: 'legs',
    A: { ...ST, W: [57, 59], K2: [55, 94] },
    B: { H: [56, 74], tor: -90, K: [74, 94], K2: [32, 91], kd2: -1, W: [56, 76] },
    arrows: [{ j: 'H', off: [-13, 0] }],
  },
  glute_bridge: {
    hl: 'legs',
    A: { H: [58, 92.5], tor: 180, K: [78, 94], W: [68, 93], head: 180 },
    B: { H: [58, 74], tor: 125, K: [78, 94], W: [68, 93], head: 180 },
    arrows: [{ j: 'H', off: [-16, -4] }],
  },
  calf_raise: {
    hl: 'legs',
    A: { ...ST, W: [57, 59] },
    B: { H: [55, 49], tor: -90, K: [55, 86], W: [55, 51], foot: 70, footLen: 9 },
    arrows: [{ j: 'S', off: [15, 0] }],
  },
  wall_sit: {
    hl: 'legs',
    A: { H: [42, 57], tor: -90, K: [42, 94], W: [42, 59], eq: [{ t: 'wall', x: 35 }] },
    B: { H: [42, 75], tor: -90, K: [61, 94], W: [56, 74], eq: [{ t: 'wall', x: 35 }] },
    arrows: [{ j: 'H', off: [18, 0] }],
  },

  // ----- грудь -----
  pushup: { hl: 'chest', A: { ...PUSH_UP }, B: { ...PUSH_DN }, arrows: [{ j: 'S', off: [0, -13] }] },
  wide_pushup: { hl: 'chest', A: { ...PUSH_UP }, B: { ...PUSH_DN }, arrows: [{ j: 'S', off: [0, -13] }] },
  close_pushup: { hl: 'triceps', A: { ...PUSH_UP }, B: { ...PUSH_DN }, arrows: [{ j: 'S', off: [0, -13] }] },
  bench_press: {
    hl: 'chest',
    A: { ...LYING, W: [40, 58], eq: [BENCH, BAR('W')] },
    B: { ...LYING, W: [40, 46], eq: [BENCH, BAR('W')] },
    arrows: [{ j: 'W', off: [-10, 0] }],
  },
  db_bench_press: {
    hl: 'chest',
    A: { ...LYING, W: [40, 58], eq: [BENCH, DB('W')] },
    B: { ...LYING, W: [40, 46], eq: [BENCH, DB('W')] },
    arrows: [{ j: 'W', off: [-10, 0] }],
  },
  db_floor_press: {
    hl: 'chest',
    A: { H: [62, 91.5], tor: 180, K: [82, 94], W: [40, 80], eq: [DB('W')] },
    B: { H: [62, 91.5], tor: 180, K: [82, 94], W: [40, 68], eq: [DB('W')] },
    arrows: [{ j: 'W', off: [-10, 0] }],
  },
  band_chest_press: {
    hl: 'chest',
    A: { ...ST, W: [62, 38], eq: [{ t: 'band', at: 'W', to: [44, 38] }] },
    B: { ...ST, W: [78, 36], eq: [{ t: 'band', at: 'W', to: [44, 38] }] },
    arrows: [{ j: 'W', off: [0, 8] }],
  },

  // ----- спина -----
  pullup: {
    hl: 'back',
    A: { H: [60, 52], tor: -90, K: [60, 89], W: [60, 6], ed: 1, eq: [{ t: 'pullbar', x1: 28, x2: 92, y: 6 }] },
    B: { H: [60, 38], tor: -90, K: [55, 72], W: [60, 6], ed: 1, eq: [{ t: 'pullbar', x1: 28, x2: 92, y: 6 }] },
    arrows: [{ j: 'S', off: [14, 0] }],
  },
  barbell_row: {
    hl: 'back',
    A: { H: [45, 60], tor: -25, K: [55, 94], W: [66, 78], eq: [BAR('W')] },
    B: { H: [45, 60], tor: -25, K: [55, 94], W: [62, 62], eq: [BAR('W')] },
    arrows: [{ j: 'W', off: [8, 0] }],
  },
  weighted_row: {
    hl: 'back',
    A: { H: [45, 60], tor: -25, K: [55, 94], W: [66, 78], eq: [DB('W')] },
    B: { H: [45, 60], tor: -25, K: [55, 94], W: [62, 62], eq: [DB('W')] },
    arrows: [{ j: 'W', off: [8, 0] }],
  },
  band_row: {
    hl: 'back',
    A: { H: [40, 88], tor: -90, K: [77, 90], W: [64, 66], eq: [{ t: 'band', at: 'W', to: 'K' }] },
    B: { H: [40, 88], tor: -90, K: [77, 90], W: [46, 66], eq: [{ t: 'band', at: 'W', to: 'K' }] },
    arrows: [{ j: 'W', off: [0, -9] }],
  },
  superman: {
    hl: 'back',
    A: { H: [48, 92], S: [70, 92], K: [11, 92], W: [94, 92] },
    B: { H: [48, 92], tor: -20, K: [12, 82], W: [90, 76] },
    arrows: [{ j: 'W' }],
  },
  prone_y: {
    hl: 'back',
    A: { H: [48, 92], S: [70, 92], K: [11, 92], W: [94, 92] },
    B: { H: [48, 92], tor: -12, K: [11, 92], W: [88, 70] },
    arrows: [{ j: 'W' }],
  },

  // ----- плечи -----
  ohp: {
    hl: 'shoulders',
    A: { ...ST, W: [60, 33], eq: [BAR('W')] },
    B: { ...ST, W: [58, 11], eq: [BAR('W')] },
    arrows: [{ j: 'W', off: [10, 0] }],
  },
  db_shoulder_press: {
    hl: 'shoulders',
    A: { ...ST, W: [60, 33], eq: [DB('W')] },
    B: { ...ST, W: [58, 11], eq: [DB('W')] },
    arrows: [{ j: 'W', off: [10, 0] }],
  },
  band_shoulder_press: {
    hl: 'shoulders',
    A: { ...ST, W: [60, 33], eq: [{ t: 'band', at: 'W', to: 'K' }] },
    B: { ...ST, W: [58, 11], eq: [{ t: 'band', at: 'W', to: 'K' }] },
    arrows: [{ j: 'W', off: [10, 0] }],
  },
  lateral_raise: {
    hl: 'shoulders',
    A: { front: true, arm: 6, eq: [DB('W')] },
    B: { front: true, arm: 85, eq: [DB('W')] },
    arrows: [{ j: 'WR', off: [4, 0] }, { j: 'WL', off: [-4, 0] }],
  },
  pike_pushup: {
    hl: 'shoulders',
    A: { H: [50, 60], S: [64, 78], K: [32, 91], W: [78, 94], foot: 75 },
    B: { H: [54, 64], S: [68, 84], K: [32, 91], W: [80, 94], foot: 75 },
    arrows: [{ j: 'head', off: [8, 0] }],
  },

  // ----- руки -----
  barbell_curl: {
    hl: 'biceps',
    A: { ...ST, W: [57, 59], eq: [BAR('W')] },
    B: { ...ST, W: [63, 38], eq: [BAR('W')] },
    arrows: [{ j: 'W', off: [9, 0] }],
  },
  biceps_curl: {
    hl: 'biceps',
    A: { ...ST, W: [57, 59], eq: [DB('W')] },
    B: { ...ST, W: [63, 38], eq: [DB('W')] },
    arrows: [{ j: 'W', off: [9, 0] }],
  },
  overhead_triceps: {
    hl: 'triceps',
    A: { ...ST, W: [50, 35], eq: [DB('W')] },
    B: { ...ST, W: [58, 11], eq: [DB('W')] },
    arrows: [{ j: 'W', off: [10, 0] }],
  },
  bench_dip: {
    hl: 'triceps',
    A: { H: [46, 66], S: [36, 46], K: [78, 92], W: [36, 70], eq: [{ t: 'bench', x: 12, y: 70, w: 30 }] },
    B: { H: [48, 80], S: [38, 60], K: [78, 92], W: [36, 70], eq: [{ t: 'bench', x: 12, y: 70, w: 30 }] },
    arrows: [{ j: 'S', off: [12, 0] }],
  },

  // ----- пресс -----
  plank: {
    hl: 'core',
    A: { S: [80, 80], H: [58, 88], K: [21, 91], W: [92, 92], foot: 75 },
  },
  crunch: {
    hl: 'core',
    A: { H: [60, 92.5], S: [38, 92.5], K: [78, 94], W: [32, 84], head: 180 },
    B: { H: [60, 92.5], S: [44, 80], K: [78, 94], W: [38, 68] },
    arrows: [{ j: 'S', off: [0, -8] }],
  },
  leg_raise: {
    hl: 'core',
    A: { H: [45, 92.5], S: [23, 92.5], K: [82, 92], W: [60, 94], head: 180 },
    B: { H: [45, 92.5], S: [23, 92.5], K: [45, 55], W: [60, 94], head: 180 },
    arrows: [{ j: 'K', off: [8, 0] }],
  },
  russian_twist: {
    hl: 'core',
    A: { H: [48, 88], tor: -124, K: [82, 68], W: [56, 68] },
    B: { H: [48, 88], tor: -124, K: [82, 68], W: [50, 90] },
    arrows: [{ j: 'W', off: [10, 0] }],
  },
  mountain_climber: {
    hl: 'core',
    A: { S: [84, 70], H: [63.5, 78], K: [30, 91], W: [84, 94], K2: [64, 91], kd2: -1, foot: 75 },
    B: { S: [84, 70], H: [63.5, 78], K: [64, 91], W: [84, 94], K2: [30, 91], kd: -1, foot: 75 },
    arrows: [{ j: 'K', off: [0, -8] }],
  },
  dead_bug: {
    hl: 'core',
    A: { H: [60, 90], tor: 180, K: [78, 70], W: [38, 66], K2: [96, 90], W2: [14, 90], head: 180 },
    B: { H: [60, 90], tor: 180, K: [96, 90], W: [14, 90], K2: [78, 70], W2: [38, 66], head: 180 },
    arrows: [{ j: 'K', off: [0, -6] }],
  },
}

export const FIGURE_IDS = Object.keys(FIGS)

// true, если упражнение показывается одним кадром (удержание позы)
export function isSingle(exId) {
  const f = FIGS[exId]
  return !!f && !f.B
}

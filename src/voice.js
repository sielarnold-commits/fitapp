// Настройки голоса тренера. Список голосов даёт сам телефон.
const KEY = 'coachVoiceCfg'

export function loadVoiceCfg() {
  try {
    return { uri: '', rate: 1, pitch: 1, engine: 'system', ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch (e) {
    return { uri: '', rate: 1, pitch: 1, engine: 'system' }
  }
}

export function saveVoiceCfg(c) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c))
  } catch (e) {}
}

export function listVoices(lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang))
}

const quality = (v) =>
  (/(natural|neural|premium|enhanced|wavenet)/i.test(v.name) ? 4 : 0) +
  (/google/i.test(v.name) ? 2 : 0) +
  (v.localService === false ? 1 : 0)

// Выбранный голос или самый «живой» из доступных
export function bestVoice(lang, uri) {
  const all = listVoices(lang)
  if (uri) {
    const f = all.find((v) => v.voiceURI === uri)
    if (f) return f
  }
  return [...all].sort((a, b) => quality(b) - quality(a))[0] || null
}

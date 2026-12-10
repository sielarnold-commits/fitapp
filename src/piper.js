// Естественный голос без облака: нейросетевая озвучка Piper работает прямо в телефоне.
// Голос скачивается один раз (около 60 МБ) и дальше работает без интернета.
// Библиотека подгружается только когда голос включён.

export const PIPER_VOICES = {
  ru: [
    { id: 'ru_RU-denis-medium', name: 'Денис' },
    { id: 'ru_RU-dmitri-medium', name: 'Дмитрий' },
    { id: 'ru_RU-ruslan-medium', name: 'Руслан' },
    { id: 'ru_RU-irina-medium', name: 'Ирина' },
  ],
  en: [
    { id: 'en_US-lessac-medium', name: 'Lessac' },
    { id: 'en_US-ryan-medium', name: 'Ryan' },
    { id: 'en_US-hfc_female-medium', name: 'HFC (female)' },
  ],
}

let libPromise = null
function lib() {
  if (!libPromise) libPromise = import('@mintplex-labs/piper-tts-web')
  return libPromise
}

export async function isDownloaded(id) {
  try {
    const tts = await lib()
    const list = await tts.stored()
    return Array.isArray(list) && list.includes(id)
  } catch (e) {
    return false
  }
}

export async function downloadVoice(id, onProgress) {
  const tts = await lib()
  await tts.download(id, (p) => {
    if (p && p.total) onProgress(Math.min(100, Math.round((p.loaded * 100) / p.total)))
  })
}

// Возвращает WAV (Blob) для одного короткого фрагмента текста
export async function synth(text, id) {
  const tts = await lib()
  return tts.predict({ text, voiceId: id })
}

// Режем длинный ответ на предложения, чтобы первое прозвучало сразу
export function splitSentences(text) {
  const parts = text.match(/[^.!?…]+[.!?…]*/g) || [text]
  return parts.map((s) => s.trim()).filter(Boolean)
}

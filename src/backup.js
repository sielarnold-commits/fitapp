import { exportPhotos, replacePhotos } from './photos.js'

// Что входит в копию: всё, что человек накопил в приложении
export const BACKUP_KEYS = [
  'profile', 'lang', 'history', 'wip', 'weights', 'custom', 'measures', 'height',
  'ach', 'notif', 'coachVoice', 'coachVoiceCfg', 'musicFavs',
]

const LAST_KEY = 'lastBackup'

export function buildBackup(storage, photos) {
  const data = {}
  for (const k of BACKUP_KEYS) {
    const v = storage.getItem(k)
    if (v !== null && v !== undefined) data[k] = v
  }
  return { app: 'fitapp', version: 1, createdAt: new Date().toISOString(), data, photos: photos || [] }
}

// Проверяет файл и записывает данные. Возвращает true, если всё хорошо.
export function applyBackup(obj, storage) {
  if (!obj || obj.app !== 'fitapp' || typeof obj.data !== 'object' || obj.data === null) return false
  for (const k of BACKUP_KEYS) storage.removeItem(k)
  for (const k of BACKUP_KEYS) {
    const v = obj.data[k]
    if (typeof v === 'string') storage.setItem(k, v)
  }
  return true
}

export function lastBackupDate() {
  try {
    return localStorage.getItem(LAST_KEY) || ''
  } catch (e) {
    return ''
  }
}

export async function downloadBackup() {
  let photos = []
  try {
    photos = await exportPhotos()
  } catch (e) {}
  const obj = buildBackup(localStorage, photos)
  const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'fitapp-backup-' + new Date().toISOString().slice(0, 10) + '.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  try {
    localStorage.setItem(LAST_KEY, new Date().toISOString().slice(0, 10))
  } catch (e) {}
  return photos.length
}

export async function restoreBackup(file) {
  const text = await file.text()
  const obj = JSON.parse(text)
  if (!applyBackup(obj, localStorage)) throw new Error('bad file')
  if (Array.isArray(obj.photos)) await replacePhotos(obj.photos)
  return true
}

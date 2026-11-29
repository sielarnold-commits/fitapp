const KEY = 'notif'

export const DEFAULTS = { enabled: false, hour: 18, minute: 0, tone: 'hard', tz: '' }

export function loadNotif() {
  try {
    const raw = localStorage.getItem(KEY)
    return { ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) }
  } catch (e) {
    return { ...DEFAULTS }
  }
}

export function saveNotif(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch (e) {}
}

export function notifSupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
}

export function getPermission() {
  return typeof window !== 'undefined' && 'Notification' in window
    ? Notification.permission
    : 'unsupported'
}

export async function requestPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch (e) {
    return Notification.permission
  }
}

// Пример уведомления прямо на устройстве (сервер не нужен)
export async function showTest(title, body) {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
  ])
  if (reg) {
    await reg.showNotification(title, {
      body,
      icon: '/icon.svg',
      badge: '/icon.svg',
      tag: 'fitapp-test',
    })
  } else {
    new Notification(title, { body })
  }
}

// Ловим событие установки приложения как можно раньше (оно приходит один раз при загрузке)
let deferred = null
const subs = new Set()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    subs.forEach((f) => f(e))
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    subs.forEach((f) => f(null))
  })
}

export function getInstallPrompt() {
  return deferred
}

export function onInstallChange(f) {
  subs.add(f)
  return () => subs.delete(f)
}

export function isStandalone() {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
    )
  } catch (e) {
    return false
  }
}

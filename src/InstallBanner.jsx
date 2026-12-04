import { useState, useEffect } from 'react'
import { useLang } from './i18n.jsx'
import { getInstallPrompt, onInstallChange, isStandalone } from './install.js'

const KEY = 'installDismissed'

export default function InstallBanner() {
  const { t } = useLang()
  const [prompt, setPrompt] = useState(() => getInstallPrompt())
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY) === '1' || isStandalone()
    } catch (e) {
      return isStandalone()
    }
  })

  useEffect(() => onInstallChange((e) => setPrompt(e)), [])

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
  if (hidden || (!prompt && !isIos)) return null

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch (e) {}
    setHidden(true)
  }

  const install = async () => {
    if (!prompt) return
    prompt.prompt()
    try {
      await prompt.userChoice
    } catch (e) {}
    setPrompt(null)
    setHidden(true)
  }

  return (
    <div className="install fade">
      <div className="install-ico">📲</div>
      <div className="install-main">
        <div className="install-title">{t('installTitle')}</div>
        <div className="install-text">{prompt ? t('installText') : t('installIos')}</div>
        {prompt && (
          <button className="btn primary install-btn" onClick={install}>
            {t('installBtn')}
          </button>
        )}
      </div>
      <button className="x-btn" onClick={dismiss} aria-label="close">
        ✕
      </button>
    </div>
  )
}

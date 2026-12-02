import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { pickPhrase } from './reminders.js'
import { loadNotif, saveNotif } from './notify.js'

const TONES = ['soft', 'hard', 'sergeant']

export default function CoachTone() {
  const { lang, t } = useLang()
  const [tone, setTone] = useState(() => loadNotif().tone)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000))

  const choose = (x) => {
    setTone(x)
    saveNotif({ ...loadNotif(), tone: x })
  }

  return (
    <div className="fade">
      <h2 className="section-title">{t('coachTitle')}</h2>
      <div className="segmented">
        {TONES.map((x) => (
          <button key={x} className={tone === x ? 'active' : ''} onClick={() => choose(x)}>
            {t('tone_' + x)}
          </button>
        ))}
      </div>
      <div className="hint" style={{ margin: '8px 0 0' }}>
        {t('toneDesc_' + tone)}
      </div>
      <div className="sample">
        <div className="notif-label">{t('nExample')}</div>
        {pickPhrase(lang, tone, 'today', 0, seed)}
      </div>
      <button className="btn ghost wide" style={{ marginTop: 0 }} onClick={() => setSeed(seed + 1)}>
        {t('nAnother')}
      </button>
    </div>
  )
}

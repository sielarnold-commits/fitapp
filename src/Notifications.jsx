import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { pickPhrase } from './reminders.js'
import {
  loadNotif,
  saveNotif,
  notifSupported,
  getPermission,
  requestPermission,
  showTest,
} from './notify.js'

const TONES = ['soft', 'hard', 'sergeant']

export default function Notifications() {
  const { lang, t } = useLang()
  const [s, setS] = useState(() => loadNotif())
  const [perm, setPerm] = useState(() => getPermission())
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000))
  const [msg, setMsg] = useState('')
  const supported = notifSupported()

  const update = (patch) => {
    const ns = { ...s, ...patch, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }
    setS(ns)
    saveNotif(ns)
  }

  const toggle = async () => {
    setMsg('')
    if (s.enabled) {
      update({ enabled: false })
      return
    }
    if (!supported) {
      setMsg(t('nUnsupported'))
      return
    }
    const p = perm === 'granted' ? 'granted' : await requestPermission()
    setPerm(p)
    if (p !== 'granted') {
      setMsg(t('nDenied'))
      return
    }
    update({ enabled: true })
  }

  const phrase = pickPhrase(lang, s.tone, 'today', 0, seed)
  const timeValue = String(s.hour).padStart(2, '0') + ':' + String(s.minute).padStart(2, '0')

  const onTime = (v) => {
    const [h, m] = v.split(':').map(Number)
    if (!isNaN(h) && !isNaN(m)) update({ hour: h, minute: m })
  }

  const test = async () => {
    setMsg('')
    try {
      const p = perm === 'granted' ? 'granted' : await requestPermission()
      setPerm(p)
      if (p !== 'granted') {
        setMsg(t('nDenied'))
        return
      }
      await showTest('FitApp', phrase)
      setMsg(t('nTestSent'))
    } catch (e) {
      setMsg(t('nTestFail'))
    }
  }

  return (
    <div className="fade">
      <h2 className="section-title">{t('nTitle')}</h2>
      <div className="card">
        <div className="notif-row">
          <span>{t('nEnable')}</span>
          <button
            className={'switch' + (s.enabled ? ' on' : '')}
            role="switch"
            aria-checked={s.enabled}
            onClick={toggle}
          />
        </div>

        {s.enabled && (
          <>
            <div className="notif-row">
              <span>{t('nTime')}</span>
              <input
                className="time-input"
                type="time"
                value={timeValue}
                onChange={(e) => onTime(e.target.value)}
              />
            </div>
            <div className="notif-block">
              <div className="notif-label">{t('nTone')}</div>
              <div className="segmented">
                {TONES.map((x) => (
                  <button
                    key={x}
                    className={s.tone === x ? 'active' : ''}
                    onClick={() => update({ tone: x })}
                  >
                    {t('tone_' + x)}
                  </button>
                ))}
              </div>
              <div className="hint" style={{ margin: '8px 0 0' }}>
                {t('toneDesc_' + s.tone)}
              </div>
            </div>
          </>
        )}
      </div>

      {msg && <div className="form-err">{msg}</div>}
      {perm === 'denied' && !msg && <div className="form-err">{t('nDenied')}</div>}

      <div className="sample">
        <div className="notif-label">{t('nExample')}</div>
        {phrase}
      </div>
      <div className="notif-btns">
        <button className="btn ghost" onClick={() => setSeed(seed + 1)}>
          {t('nAnother')}
        </button>
        <button className="btn ghost" onClick={test}>
          🔔 {t('nTest')}
        </button>
      </div>

      <p className="hint" style={{ marginTop: 12 }}>
        {t('nOnlyDays')} {t('nSoon')}
      </p>
    </div>
  )
}

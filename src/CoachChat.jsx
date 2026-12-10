import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { handle } from './assistant.js'
import { nextSession, workoutTitle } from './plan.js'
import { EX_BY_ID } from './exercises.js'
import { askAI, aiEnabled } from './ai.js'
import { loadVoiceCfg, saveVoiceCfg, listVoices, bestVoice } from './voice.js'
import { PIPER_VOICES, isDownloaded, downloadVoice, synth, splitSentences } from './piper.js'
import { loadNotif, saveNotif } from './notify.js'
import { useMusic } from './Music.jsx'

const EMOJI = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u{FE0F}]/gu

const CHIPS = {
  ru: ['Что у меня сегодня?', 'Добавь подход', 'Отдых 90 секунд', 'Мотивируй меня', 'Помощь'],
  en: ['What do I have today?', 'Add a set', 'Rest 90 seconds', 'Motivate me', 'Help'],
}

export default function CoachChat({ plan, profile, onCustomize, onApplyTemplate, onResetDay }) {
  const { lang, t } = useLang()
  const nav = useNavigate()
  const loc = useLocation()
  const music = useMusic()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [micErr, setMicErr] = useState('')
  const [typing, setTyping] = useState(false)
  const [showVoice, setShowVoice] = useState(false)
  const [cfg, setCfg] = useState(() => loadVoiceCfg())
  const [voices, setVoices] = useState([])
  const [wantPiper, setWantPiper] = useState(false)
  const [have, setHave] = useState(false)
  const [dl, setDl] = useState({ busy: false, pct: 0, err: false })
  const audioRef = useRef(null)
  const playId = useRef(0)
  const pv = cfg['piper_' + lang] || PIPER_VOICES[lang][0].id
  const [voiceOn, setVoiceOn] = useState(() => {
    try {
      return localStorage.getItem('coachVoice') !== '0'
    } catch (e) {
      return true
    }
  })
  const recRef = useRef(null)
  const endRef = useRef(null)
  const idRef = useRef(0)
  const undoRef = useRef([])

  const SR =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ block: 'end' })
  }, [msgs, listening, open, typing])

  useEffect(() => {
    if (!showVoice) return
    let alive = true
    isDownloaded(pv).then((v) => {
      if (alive) setHave(v)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line
  }, [showVoice, pv])

  useEffect(() => {
    if (!canSpeak) return
    const load = () => setVoices(listVoices(lang))
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
    // eslint-disable-next-line
  }, [lang])

  // Текущая тренировка: открытая на экране или ближайшая
  const m = loc.pathname.match(/^\/workouts\/(d\d)$/)
  const current = m ? plan.find((s) => s.id === m[1]) : null
  const nx = nextSession(plan)
  const session = current || (nx ? nx.session : null)

  const add = (from, msg) => {
    idRef.current += 1
    setMsgs((list) => [...list, { id: idRef.current, from, text: msg }])
  }

  const speakSystem = (s, force) => {
    if ((!voiceOn && !force) || !canSpeak) return
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(s.replace(EMOJI, ''))
      u.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
      const v = bestVoice(lang, cfg.uri)
      if (v) u.voice = v
      const tone = loadNotif().tone
      const factor = tone === 'sergeant' ? 0.8 : tone === 'hard' ? 0.92 : 1.05
      u.pitch = Math.max(0.1, Math.min(2, cfg.pitch * factor))
      u.rate = Math.max(0.5, Math.min(2, cfg.rate * (tone === 'sergeant' ? 1.08 : 1)))
      window.speechSynthesis.speak(u)
    } catch (e) {}
  }

  const stopPiper = () => {
    playId.current += 1
    try {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    } catch (e) {}
  }

  // Естественный голос: озвучиваем по предложениям, следующее готовится, пока играет текущее
  const speakPiper = async (s) => {
    stopPiper()
    const my = playId.current
    const parts = splitSentences(s.replace(EMOJI, ''))
    try {
      const jobs = []
      jobs[0] = synth(parts[0], pv)
      for (let i = 0; i < parts.length; i++) {
        const blob = await jobs[i]
        if (playId.current !== my) return
        if (i + 1 < parts.length) jobs[i + 1] = synth(parts[i + 1], pv)
        await new Promise((resolve) => {
          const a = new Audio(URL.createObjectURL(blob))
          audioRef.current = a
          a.playbackRate = cfg.rate
          a.onended = () => {
            URL.revokeObjectURL(a.src)
            resolve()
          }
          a.onerror = resolve
          a.play().catch(resolve)
        })
        if (playId.current !== my) return
      }
    } catch (e) {
      setDl((d) => ({ ...d, err: true }))
      speakSystem(s, true)
    }
  }

  const speak = (s, force) => {
    if (!voiceOn && !force) return
    if (cfg.engine === 'piper') speakPiper(s)
    else speakSystem(s, force)
  }

  const pickPiper = () => {
    setWantPiper(true)
    if (have) changeCfg({ engine: 'piper' })
  }

  const doDownload = async () => {
    setDl({ busy: true, pct: 0, err: false })
    try {
      await downloadVoice(pv, (p) => setDl((d) => ({ ...d, pct: p })))
      setHave(true)
      changeCfg({ engine: 'piper' })
      setDl({ busy: false, pct: 100, err: false })
    } catch (e) {
      setDl({ busy: false, pct: 0, err: true })
    }
  }

  const changeCfg = (patch) => {
    const next = { ...cfg, ...patch }
    setCfg(next)
    saveVoiceCfg(next)
  }

  const stopAll = () => {
    stopPiper()
    try {
      if (recRef.current) recRef.current.stop()
    } catch (e) {}
    try {
      if (canSpeak) window.speechSynthesis.cancel()
    } catch (e) {}
    setListening(false)
  }

  const openChat = () => {
    setOpen(true)
    if (msgs.length === 0) add('coach', t('coachIntro'))
  }

  const closeChat = () => {
    stopAll()
    setOpen(false)
  }

  const send = async (raw) => {
    const q = String(raw || '').trim()
    if (!q) return
    add('user', q)
    setText('')
    const flags = {}
    let reply
    try {
      reply = handle(q, {
        lang,
        tone: loadNotif().tone,
        session,
        plan,
        profile,
        t,
        flags,
        act: {
          customize: (dayId, patch) => {
            // запоминаем, как было, чтобы можно было сказать «отмени»
            const before = plan.find((x) => x.id === dayId)
            if (before && patch.exercises) {
              undoRef.current = [...undoRef.current.slice(-9), { id: dayId, exercises: before.exercises.map((e) => ({ ...e })) }]
            }
            onCustomize(dayId, patch)
          },
          undo: () => {
            const last = undoRef.current.pop()
            if (!last) return false
            onCustomize(last.id, { exercises: last.exercises })
            return true
          },
          applyTemplate: (tplId, dayId) => onApplyTemplate(tplId, dayId, true),
          reset: onResetDay,
          navigate: (p) => nav(p),
          setTone: (x) => saveNotif({ ...loadNotif(), tone: x }),
          openMusic: () => {
            setOpen(false)
            music.openModal()
          },
          musicNext: music.next,
          musicStop: music.stop,
        },
      })
    } catch (e) {
      reply = lang === 'ru' ? 'Что-то пошло не так. Попробуй ещё раз.' : 'Something went wrong. Try again.'
    }

    // Команда не распознана: спрашиваем нейросеть (если она подключена)
    if (flags.unknown && aiEnabled()) {
      setTyping(true)
      try {
        const hist = [...msgs, { from: 'user', text: q }]
          .slice(-7)
          .map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', content: m.text }))
        const ctx = [
          t('lblGoal') + ': ' + t('goal_' + profile.goal),
          t('lblLevel') + ': ' + t('level_' + profile.level),
          session
            ? workoutTitle(session, t) + ' (' + session.exercises.map((e) => EX_BY_ID[e.id].n[lang]).join(', ') + ')'
            : '',
        ]
          .filter(Boolean)
          .join('; ')
        reply = await askAI({ messages: hist, lang, tone: loadNotif().tone, ctx })
      } catch (e) {
        if (e && (e.message === 'limit' || e.message === 'fail' || e.name === 'AbortError')) {
          reply = reply + ' ' + (e.message === 'limit' ? t('aiLimit') : t('aiFail'))
        }
      }
      setTyping(false)
    }

    add('coach', reply)
    speak(reply)
  }

  const toggleVoice = () => {
    const next = !voiceOn
    setVoiceOn(next)
    try {
      localStorage.setItem('coachVoice', next ? '1' : '0')
    } catch (e) {}
    if (!next && canSpeak) window.speechSynthesis.cancel()
  }

  const toggleMic = () => {
    setMicErr('')
    if (listening) {
      stopAll()
      return
    }
    if (!SR) {
      setMicErr(t('coachNoMic'))
      return
    }
    try {
      if (canSpeak) window.speechSynthesis.cancel()
      const rec = new SR()
      rec.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onresult = (e) => {
        const said = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : ''
        send(said)
      }
      rec.onerror = (e) => {
        setListening(false)
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setMicErr(t('coachMicDenied'))
        else if (e.error === 'no-speech') setMicErr(t('coachNoSpeech'))
        else setMicErr(t('coachMicFail'))
      }
      rec.onend = () => setListening(false)
      recRef.current = rec
      rec.start()
      setListening(true)
    } catch (e) {
      setListening(false)
      setMicErr(t('coachMicFail'))
    }
  }

  return (
    <>
      {!open && (
        <button className="fab" onClick={openChat} aria-label={t('coachName')}>
          🎙️
        </button>
      )}

      {open && (
        <div className="chat-overlay" onClick={closeChat}>
          <div className="chat" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="chat-head">
              <span className="chat-title">🥊 {t('coachName')}</span>
              <div className="chat-head-btns">
                {canSpeak && (
                  <button className={'chat-voice' + (showVoice ? ' on' : '')} onClick={() => setShowVoice(!showVoice)} aria-label={t('voiceSettings')}>
                    ⚙️
                  </button>
                )}
                {canSpeak && (
                  <button
                    className={'chat-voice' + (voiceOn ? ' on' : '')}
                    onClick={toggleVoice}
                    aria-label={voiceOn ? t('coachVoiceOff') : t('coachVoiceOn')}
                  >
                    {voiceOn ? '🔊' : '🔇'}
                  </button>
                )}
                <button className="wm-close" onClick={closeChat} aria-label={t('wmClose')}>
                  ✕
                </button>
              </div>
            </div>

            {showVoice && (
              <div className="voice-panel">
                <div className="segmented" style={{ marginBottom: 10 }}>
                  <button className={cfg.engine !== 'piper' ? 'active' : ''} onClick={() => changeCfg({ engine: 'system' })}>
                    {t('engSystem')}
                  </button>
                  <button className={cfg.engine === 'piper' || wantPiper ? 'active' : ''} onClick={pickPiper}>
                    {t('engPiper')}
                  </button>
                </div>

                {cfg.engine === 'piper' || wantPiper ? (
                  <>
                    <label className="vp-row">
                      <span>{t('voiceChoose')}</span>
                      <select value={pv} onChange={(e) => changeCfg({ ['piper_' + lang]: e.target.value })}>
                        {PIPER_VOICES[lang].map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!have ? (
                      <>
                        <p className="hint" style={{ margin: '0 0 8px' }}>{t('piperNeed')}</p>
                        <button className="btn primary" style={{ padding: 12, fontSize: 14 }} disabled={dl.busy} onClick={doDownload}>
                          {dl.busy ? t('piperDownloading') + ' ' + dl.pct + '%' : '⬇ ' + t('piperDownload')}
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="hint" style={{ margin: '0 0 8px' }}>✓ {t('piperReady')}</p>
                        <label className="vp-row">
                          <span>{t('voiceRate')}: {cfg.rate.toFixed(1)}</span>
                          <input type="range" min="0.8" max="1.4" step="0.1" value={cfg.rate} onChange={(e) => changeCfg({ rate: Number(e.target.value) })} />
                        </label>
                        <button className="btn ghost" style={{ padding: 10, fontSize: 13 }} onClick={() => speak(t('voiceTestText'), true)}>
                          🔊 {t('voiceTest')}
                        </button>
                      </>
                    )}
                    {dl.err && <div className="form-err">{t('piperFail')}</div>}
                  </>
                ) : voices.length === 0 ? (
                  <p className="hint" style={{ margin: 0 }}>{t('voiceNone')}</p>
                ) : (
                  <>
                    <label className="vp-row">
                      <span>{t('voiceChoose')}</span>
                      <select
                        value={cfg.uri || (bestVoice(lang, '') ? bestVoice(lang, '').voiceURI : '')}
                        onChange={(e) => changeCfg({ uri: e.target.value })}
                      >
                        {voices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="vp-row">
                      <span>{t('voiceRate')}: {cfg.rate.toFixed(1)}</span>
                      <input type="range" min="0.7" max="1.4" step="0.1" value={cfg.rate} onChange={(e) => changeCfg({ rate: Number(e.target.value) })} />
                    </label>
                    <label className="vp-row">
                      <span>{t('voicePitch')}: {cfg.pitch.toFixed(1)}</span>
                      <input type="range" min="0.6" max="1.4" step="0.1" value={cfg.pitch} onChange={(e) => changeCfg({ pitch: Number(e.target.value) })} />
                    </label>
                    <button className="btn ghost" style={{ padding: 10, fontSize: 13 }} onClick={() => speak(t('voiceTestText'), true)}>
                      🔊 {t('voiceTest')}
                    </button>
                    <p className="hint" style={{ margin: '8px 0 0' }}>{t('voiceHint')}</p>
                  </>
                )}
              </div>
            )}

            <div className="chat-list">
              {msgs.map((x) => (
                <div key={x.id} className={'bubble ' + x.from}>
                  {x.text}
                </div>
              ))}
              {typing && <div className="bubble coach dim">💭 {t('aiTyping')}</div>}
              {listening && <div className="bubble coach dim">🎙️ {t('coachListening')}</div>}
              {micErr && <div className="form-err">{micErr}</div>}
              <div ref={endRef} />
            </div>

            <div className="chat-chips">
              {CHIPS[lang].map((c) => (
                <button key={c} className="exchip" onClick={() => send(c)}>
                  {c}
                </button>
              ))}
            </div>

            <form
              className="chat-input"
              onSubmit={(e) => {
                e.preventDefault()
                send(text)
              }}
            >
              <input
                type="text"
                value={text}
                placeholder={t('coachPlaceholder')}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" className="send-btn" aria-label={t('coachSend')}>
                ➤
              </button>
              <button
                type="button"
                className={'mic-btn' + (listening ? ' listening' : '')}
                onClick={toggleMic}
                aria-label={t('coachMic')}
              >
                🎙️
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

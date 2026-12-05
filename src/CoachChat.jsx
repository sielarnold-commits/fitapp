import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLang } from './i18n.jsx'
import { handle } from './assistant.js'
import { nextSession } from './plan.js'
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

  const SR =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ block: 'end' })
  }, [msgs, listening, open])

  // Текущая тренировка: открытая на экране или ближайшая
  const m = loc.pathname.match(/^\/workouts\/(d\d)$/)
  const current = m ? plan.find((s) => s.id === m[1]) : null
  const nx = nextSession(plan)
  const session = current || (nx ? nx.session : null)

  const add = (from, msg) => {
    idRef.current += 1
    setMsgs((list) => [...list, { id: idRef.current, from, text: msg }])
  }

  const speak = (s) => {
    if (!voiceOn || !canSpeak) return
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(s.replace(EMOJI, ''))
      u.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
      const v = window.speechSynthesis
        .getVoices()
        .find((x) => x.lang && x.lang.toLowerCase().startsWith(lang))
      if (v) u.voice = v
      const tone = loadNotif().tone
      u.pitch = tone === 'sergeant' ? 0.7 : tone === 'hard' ? 0.85 : 1.05
      u.rate = tone === 'sergeant' ? 1.1 : 1
      window.speechSynthesis.speak(u)
    } catch (e) {}
  }

  const stopAll = () => {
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

  const send = (raw) => {
    const q = String(raw || '').trim()
    if (!q) return
    add('user', q)
    setText('')
    let reply
    try {
      reply = handle(q, {
        lang,
        tone: loadNotif().tone,
        session,
        plan,
        profile,
        t,
        act: {
          customize: onCustomize,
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

            <div className="chat-list">
              {msgs.map((x) => (
                <div key={x.id} className={'bubble ' + x.from}>
                  {x.text}
                </div>
              ))}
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

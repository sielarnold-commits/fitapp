import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from './i18n.jsx'
import {
  searchTracks,
  trendingTracks,
  streamUrl,
  loadFavs,
  saveFavs,
  favKey,
  providerLinks,
} from './music.js'

const MusicCtx = createContext(null)

export function useMusic() {
  return useContext(MusicCtx)
}

// Плеер живёт на уровне всего приложения, чтобы музыка играла при переходах между экранами
export function MusicProvider({ children }) {
  const audio = useMemo(() => new Audio(), [])
  const [track, setTrack] = useState(null)
  const [queue, setQueue] = useState([])
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState('')
  const [favs, setFavs] = useState(() => loadFavs())
  const queueRef = useRef([])
  const trackRef = useRef(null)

  useEffect(() => {
    queueRef.current = queue
    trackRef.current = track
  }, [queue, track])

  const play = async (tr, list) => {
    try {
      setErr('')
      const q = list && list.length ? list : [tr]
      queueRef.current = q
      trackRef.current = tr
      setQueue(q)
      setTrack(tr)
      audio.src = await streamUrl(tr.id)
      await audio.play()
    } catch (e) {
      setPlaying(false)
      setErr('play')
    }
  }

  const step = (dir) => {
    const q = queueRef.current
    const cur = trackRef.current
    if (!q.length || !cur) return
    const i = q.findIndex((x) => x.id === cur.id)
    const nextTr = q[(i + dir + q.length) % q.length]
    if (nextTr) play(nextTr, q)
  }

  const toggle = () => {
    if (!trackRef.current) return
    if (audio.paused) audio.play().catch(() => setErr('play'))
    else audio.pause()
  }

  const stop = () => {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    trackRef.current = null
    setTrack(null)
    setPlaying(false)
  }

  useEffect(() => {
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnd = () => step(1)
    const onErr = () => {
      if (audio.src) setErr('play')
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnd)
    audio.addEventListener('error', onErr)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnd)
      audio.removeEventListener('error', onErr)
    }
    // eslint-disable-next-line
  }, [audio])

  // Кнопки на экране блокировки Android
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.title,
        artist: track.artist,
        artwork: track.art ? [{ src: track.art, sizes: '150x150', type: 'image/jpeg' }] : [],
      })
      navigator.mediaSession.setActionHandler('play', toggle)
      navigator.mediaSession.setActionHandler('pause', toggle)
      navigator.mediaSession.setActionHandler('nexttrack', () => step(1))
      navigator.mediaSession.setActionHandler('previoustrack', () => step(-1))
    } catch (e) {}
    // eslint-disable-next-line
  }, [track])

  const isFav = (tr) => favs.some((f) => favKey(f) === favKey(tr))
  const toggleFav = (tr) => {
    const k = favKey(tr)
    const next = favs.some((f) => favKey(f) === k) ? favs.filter((f) => favKey(f) !== k) : [tr, ...favs]
    setFavs(next)
    saveFavs(next)
  }

  const value = {
    track, queue, playing, open, err, favs,
    openModal: () => setOpen(true),
    closeModal: () => setOpen(false),
    play, toggle, stop, isFav, toggleFav,
    next: () => step(1),
    prev: () => step(-1),
  }

  return <MusicCtx.Provider value={value}>{children}</MusicCtx.Provider>
}

function fmt(sec) {
  if (!sec) return ''
  return Math.floor(sec / 60) + ':' + String(Math.round(sec % 60)).padStart(2, '0')
}

function Cover({ tr }) {
  return tr.art ? <img className="mu-art" src={tr.art} alt="" loading="lazy" /> : <div className="mu-art ph">🎵</div>
}

function TrackRow({ tr, list }) {
  const m = useMusic()
  const active = m.track && m.track.id === tr.id
  return (
    <div className={'mu-row' + (active ? ' active' : '')}>
      <button className="mu-main" onClick={() => m.play(tr, list)}>
        <Cover tr={tr} />
        <span className="mu-text">
          <span className="mu-title">{active && m.playing ? '▶ ' : ''}{tr.title}</span>
          <span className="mu-artist">
            {tr.artist}
            {tr.dur ? ' · ' + fmt(tr.dur) : ''}
          </span>
        </span>
      </button>
      <button className={'mu-star' + (m.isFav(tr) ? ' on' : '')} onClick={() => m.toggleFav(tr)} aria-label="favorite">
        {m.isFav(tr) ? '★' : '☆'}
      </button>
    </div>
  )
}

const CHIPS = [
  { ru: 'Для тренировки', en: 'Workout', q: 'workout' },
  { ru: 'Электроника', en: 'Electronic', q: 'electronic' },
  { ru: 'Хип-хоп', en: 'Hip-hop', q: 'hip hop' },
  { ru: 'Рок', en: 'Rock', q: 'rock' },
  { ru: 'Метал', en: 'Metal', q: 'metal' },
  { ru: 'Басы', en: 'Bass', q: 'bass' },
]

export function MusicModal() {
  const m = useMusic()
  const { lang, t } = useLang()
  const [tab, setTab] = useState('search')
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState(false)

  const run = async (kind, query) => {
    setLoading(true)
    setErr(false)
    try {
      const list = kind === 'trend' ? await trendingTracks() : await searchTracks(query)
      setResults(list)
      setTitle(kind === 'trend' ? t('musicTrending') : '«' + query + '»')
    } catch (e) {
      setErr(true)
      setResults([])
    }
    setLoading(false)
  }

  useEffect(() => {
    if (m.open && results.length === 0 && !loading && !err) run('trend')
    // eslint-disable-next-line
  }, [m.open])

  if (!m.open) return null

  const query = q.trim()
  const extFav = query ? { kind: 'q', title: query, artist: '', q: query } : null

  return (
    <div className="wm-overlay" onClick={m.closeModal}>
      <div className="wm mu" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="wm-head">
          <div className="wm-ico">🎵</div>
          <div className="wm-title">
            <h2>{t('musicTitle')}</h2>
          </div>
          <button className="wm-close" onClick={m.closeModal} aria-label={t('wmClose')}>
            ✕
          </button>
        </div>

        <div className="wm-tabs">
          <button className={'wm-tab' + (tab === 'search' ? ' active' : '')} onClick={() => setTab('search')}>
            🔎 {t('tabSearch')}
          </button>
          <button className={'wm-tab' + (tab === 'favs' ? ' active' : '')} onClick={() => setTab('favs')}>
            ★ {t('tabFavs')} ({m.favs.length})
          </button>
        </div>

        {tab === 'search' && (
          <>
            <form
              className="mu-search"
              onSubmit={(e) => {
                e.preventDefault()
                if (query) run('search', query)
              }}
            >
              <input
                type="text"
                value={q}
                placeholder={t('musicSearchPh')}
                onChange={(e) => setQ(e.target.value)}
              />
              <button type="submit" className="btn primary">
                {t('musicSearchBtn')}
              </button>
            </form>

            <div className="exchips" style={{ marginBottom: 10 }}>
              {CHIPS.map((c) => (
                <button
                  key={c.q}
                  className="exchip"
                  onClick={() => {
                    setQ(c.q)
                    run('search', c.q)
                  }}
                >
                  {c[lang]}
                </button>
              ))}
            </div>

            {title && <div className="mu-sub">{title}</div>}
            {loading && <p className="hint">{t('musicLoading')}</p>}
            {err && <div className="form-err">{t('musicErr')}</div>}
            {!loading && !err && results.length === 0 && title && <p className="hint">{t('musicNoResults')}</p>}
            {results.map((tr) => (
              <TrackRow key={tr.id} tr={tr} list={results} />
            ))}

            <div className="mu-famous">
              <div className="mu-sub">{t('musicFamous')}</div>
              <p className="hint" style={{ margin: '4px 0 8px' }}>
                {t('musicFamousHint')}
              </p>
              {query ? (
                <>
                  <div className="mu-links">
                    {providerLinks(query).map((p) => (
                      <a key={p.id} className="btn ghost" href={p.url} target="_blank" rel="noopener noreferrer">
                        {p.name}
                      </a>
                    ))}
                  </div>
                  <button
                    className={'btn ghost wide' + (m.isFav(extFav) ? ' on' : '')}
                    style={{ marginTop: 8 }}
                    onClick={() => m.toggleFav(extFav)}
                  >
                    {m.isFav(extFav) ? '★ ' : '☆ '}
                    {t('musicSaveSearch')} «{query}»
                  </button>
                </>
              ) : (
                <p className="hint">{t('musicTypeFirst')}</p>
              )}
            </div>
            <p className="hint" style={{ marginTop: 14 }}>{t('musicCredit')}</p>
          </>
        )}

        {tab === 'favs' && (
          <>
            {m.favs.length === 0 && <p className="hint">{t('musicEmptyFavs')}</p>}
            {m.favs
              .filter((f) => f.kind === 'audius')
              .map((tr) => (
                <TrackRow key={'a' + tr.id} tr={tr} list={m.favs.filter((f) => f.kind === 'audius')} />
              ))}
            {m.favs
              .filter((f) => f.kind === 'q')
              .map((f) => (
                <div key={'q' + f.q} className="mu-fav-q">
                  <div className="mu-fav-head">
                    <span className="mu-title">🎼 {f.title}</span>
                    <button className="mu-star on" onClick={() => m.toggleFav(f)} aria-label="remove">
                      ★
                    </button>
                  </div>
                  <div className="mu-links">
                    {providerLinks(f.q).map((p) => (
                      <a key={p.id} className="btn ghost" href={p.url} target="_blank" rel="noopener noreferrer">
                        {p.name}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
          </>
        )}
      </div>
    </div>
  )
}

export function MiniPlayer() {
  const m = useMusic()
  const { t } = useLang()
  if (!m.track) return null
  return (
    <div className="mini">
      <button className="mini-info" onClick={m.openModal}>
        <Cover tr={m.track} />
        <span className="mu-text">
          <span className="mu-title">{m.track.title}</span>
          <span className="mu-artist">{m.err ? t('musicPlayErr') : m.track.artist}</span>
        </span>
      </button>
      <button className="mini-btn" onClick={m.prev} aria-label="prev">⏮</button>
      <button className="mini-btn main" onClick={m.toggle} aria-label="play/pause">{m.playing ? '⏸' : '▶'}</button>
      <button className="mini-btn" onClick={m.next} aria-label="next">⏭</button>
      <button className="mini-btn" onClick={m.stop} aria-label="stop">✕</button>
    </div>
  )
}

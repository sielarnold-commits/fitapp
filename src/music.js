// Музыка: бесплатный открытый каталог Audius (полные треки, без ключа).
// Известные треки из Spotify и YouTube Music открываются через поиск в самом сервисе.

const APP = 'FitApp'
const FALLBACK = 'https://discoveryprovider.audius.co'
const FKEY = 'musicFavs'

let hostPromise = null

function getHost() {
  if (!hostPromise) {
    hostPromise = fetch('https://api.audius.co')
      .then((r) => r.json())
      .then((j) => {
        const list = j && j.data
        return Array.isArray(list) && list.length ? list[Math.floor(Math.random() * list.length)] : FALLBACK
      })
      .catch(() => FALLBACK)
  }
  return hostPromise
}

async function api(path) {
  let host = await getHost()
  try {
    const r = await fetch(host + path)
    if (!r.ok) throw new Error('bad status')
    return await r.json()
  } catch (e) {
    hostPromise = Promise.resolve(FALLBACK)
    const r = await fetch(FALLBACK + path)
    if (!r.ok) throw new Error('bad status')
    return await r.json()
  }
}

function norm(t) {
  return {
    kind: 'audius',
    id: String(t.id),
    title: t.title || '',
    artist: (t.user && t.user.name) || '',
    art: (t.artwork && (t.artwork['150x150'] || t.artwork['480x480'])) || '',
    dur: t.duration || 0,
  }
}

const usable = (t) => t && t.id && t.is_streamable !== false && !t.is_delete

export async function searchTracks(q) {
  const j = await api('/v1/tracks/search?query=' + encodeURIComponent(q) + '&limit=25&app_name=' + APP)
  return (j.data || []).filter(usable).map(norm)
}

export async function trendingTracks() {
  const j = await api('/v1/tracks/trending?time=week&limit=25&app_name=' + APP)
  return (j.data || []).filter(usable).map(norm)
}

export async function streamUrl(id) {
  const host = await getHost()
  return host + '/v1/tracks/' + encodeURIComponent(id) + '/stream?app_name=' + APP
}

// ---- избранное ----
export function loadFavs() {
  try {
    const raw = localStorage.getItem(FKEY)
    return raw ? JSON.parse(raw) || [] : []
  } catch (e) {
    return []
  }
}

export function saveFavs(list) {
  try {
    localStorage.setItem(FKEY, JSON.stringify(list))
  } catch (e) {}
}

export const favKey = (t) => (t.kind === 'audius' ? 'a:' + t.id : 'q:' + t.q.toLowerCase())

// ---- ссылки на известные треки в музыкальных сервисах ----
export function providerLinks(q) {
  const e = encodeURIComponent(q)
  return [
    { id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com/search/' + e },
    { id: 'ytm', name: 'YouTube Music', url: 'https://music.youtube.com/search?q=' + e },
    { id: 'yandex', name: 'Яндекс Музыка', url: 'https://music.yandex.ru/search?text=' + e },
  ]
}

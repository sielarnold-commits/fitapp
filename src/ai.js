import { AI_URL } from './config.js'

const KEY = 'aiCount'
const DAILY_LIMIT = 25 // ответов нейросети на человека в день (общий бесплатный лимит у всех один)

export const aiEnabled = () => !!AI_URL

const today = () => new Date().toISOString().slice(0, 10)

function readCount() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    return raw && raw.d === today() ? raw.n : 0
  } catch (e) {
    return 0
  }
}

function bump() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ d: today(), n: readCount() + 1 }))
  } catch (e) {}
}

export const aiLeft = () => Math.max(0, DAILY_LIMIT - readCount())

// messages: [{role:'user'|'assistant', content}]
export async function askAI({ messages, lang, tone, ctx }) {
  if (!AI_URL) throw new Error('off')
  if (aiLeft() <= 0) throw new Error('limit')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 25000)
  try {
    const r = await fetch(AI_URL.replace(/\/$/, '') + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, lang, tone, ctx }),
      signal: ctl.signal,
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok || !j.reply) throw new Error(j.error === 'limit' ? 'limit' : 'fail')
    bump()
    return j.reply
  } finally {
    clearTimeout(timer)
  }
}

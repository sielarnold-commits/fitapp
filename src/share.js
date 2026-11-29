// Карточка с итогами тренировки: картинка для соцсетей
export async function shareCard({ title, stats, footer }) {
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

  g.fillStyle = '#0f0f12'
  g.fillRect(0, 0, W, H)

  g.fillStyle = '#c6ff3d'
  g.font = '800 64px ' + font
  g.fillText('FitApp', 80, 140)

  g.fillStyle = '#f2f2f5'
  g.font = '800 96px ' + font
  g.fillText(title, 80, 400, W - 160)

  stats.forEach((s, i) => {
    const y = 640 + i * 230
    g.fillStyle = '#c6ff3d'
    g.font = '800 150px ' + font
    g.fillText(s.value, 80, y)
    g.fillStyle = '#8a8a96'
    g.font = '600 48px ' + font
    g.fillText(s.label, 80, y + 60)
  })

  g.fillStyle = '#8a8a96'
  g.font = '600 44px ' + font
  g.fillText(footer, 80, H - 90)

  const blob = await new Promise((res) => c.toBlob(res, 'image/png'))
  if (!blob) return
  const file = new File([blob], 'fitapp-workout.png', { type: 'image/png' })

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if (e && e.name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'fitapp-workout.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

import { useMemo } from 'react'

const COLORS = ['#c6ff3d', '#f2f2f5', '#ff8a4c', '#7dd3fc']

export default function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.5,
        color: COLORS[i % COLORS.length],
        size: 6 + Math.random() * 6,
      })),
    []
  )
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          style={{
            left: b.left + '%',
            background: b.color,
            width: b.size,
            height: b.size * 1.6,
            animationDelay: b.delay + 's',
            animationDuration: b.dur + 's',
          }}
        />
      ))}
    </div>
  )
}

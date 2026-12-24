import { useEffect, useRef, useState, type RefObject } from 'react'
import type { LiveState } from '../audio/live'

const BARS = 20

/** Pegelanzeige mit Klartext, damit man weiß, ob man lauter werden soll. */
export function LevelMeter({ live }: { live: RefObject<LiveState> }) {
  const ref = useRef<HTMLDivElement>(null)
  const [text, setText] = useState('Ich höre zu')

  useEffect(() => {
    let quietSince = performance.now()
    const timer = setInterval(() => {
      const { level, points } = live.current
      // -50 dB bis -6 dB auf 0..1
      const v = Math.max(0, Math.min(1, (20 * Math.log10(level + 1e-6) + 50) / 44))
      const bars = ref.current?.children ?? []
      for (let i = 0; i < bars.length; i++) (bars[i] as HTMLElement).style.opacity = i < v * BARS ? '1' : '0.2'
      const now = performance.now()
      if (v > 0.2) quietSince = now
      const tones = points.slice(-20).filter((p) => p !== null).length
      setText(level > 0.6 ? 'Zu laut, etwas Abstand' : now - quietSince > 1200 ? 'Zu leise, komm näher' : tones >= 8 ? 'Melodie ist gut zu hören' : v > 0.3 && points.length > 30 ? 'Kaum klare Töne' : 'Ich höre zu')
    }, 60)
    return () => clearInterval(timer)
  }, [live])

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={ref} className="flex h-4 items-stretch gap-1" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => (
          <span key={i} className={`w-1.5 rounded-full ${i > 17 ? 'bg-ink' : i > 14 ? 'bg-butter' : 'bg-worm'}`} />
        ))}
      </div>
      <p className="text-soft" aria-live="polite">{text}</p>
    </div>
  )
}

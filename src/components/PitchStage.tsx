import { useEffect, useRef, type RefObject } from 'react'
import { LIVE_STEP, type LiveState } from '../audio/live'
import { DEMO_SONGS } from '../data/demoSongs'
import { notationToContour } from '../audio/melody'

type Series = (number | null)[]

interface Props {
  mode: 'idle' | 'live' | 'still'
  live: RefObject<LiveState>
  contour?: Series
  reference?: number[]
}

const LIVE_WINDOW = 6 // Sekunden sichtbar
const IDLE = notationToContour(DEMO_SONGS[0].notation, 126).slice(0, 72)

/** Lücken überbrücken, damit der Wurm am Stück bleibt */
function fillGaps(values: Series): number[] {
  const first = values.find((v) => v !== null) ?? 60
  let last: number = first
  return values.map((v) => (last = v ?? last))
}

const soften = (v: number[]) =>
  v.map((_, i) => {
    const near = v.slice(Math.max(0, i - 2), i + 3)
    return near.reduce((a, b) => a + b, 0) / near.length
  })

/** Die Melodie als Ohrwurm auf Notenlinien: live, beim Zuschneiden und im Ergebnisvergleich. */
export function PitchStage({ mode, live, contour, reference }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let w = 0
    let h = 0
    let range = { mid: 66, span: 16 }

    const line = (pts: [number, number][]) => {
      g.beginPath()
      g.moveTo(...pts[0])
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i]
        const [nx, ny] = pts[i + 1]
        g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
      }
      g.lineTo(...pts[pts.length - 1])
    }

    const fit = (values: number[], ease: number) => {
      if (!values.length) return
      const lo = Math.min(...values)
      const hi = Math.max(...values)
      const span = Math.max(12, hi - lo + 4)
      range = { mid: range.mid + ((lo + hi) / 2 - range.mid) * ease, span: range.span + (span - range.span) * ease }
    }
    const yOf = (midi: number) => h * 0.5 - ((midi - range.mid) / range.span) * h * 0.72

    const worm = (pts: [number, number][], size: number) => {
      if (pts.length < 2) return
      g.lineCap = g.lineJoin = 'round'
      line(pts)
      g.strokeStyle = '#ff9aa8'
      g.lineWidth = size
      g.stroke()
      // Ringe im gleichen Abstand quer zum Körper
      g.strokeStyle = '#d96c80'
      g.lineWidth = Math.max(1.5, size * 0.1)
      let walked = 0
      for (let i = 1; i < pts.length - 1; i++) {
        const dx = pts[i + 1][0] - pts[i - 1][0]
        const dy = pts[i + 1][1] - pts[i - 1][1]
        const len = Math.hypot(dx, dy) || 1
        walked += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
        if (walked < size * 0.95) continue
        walked = 0
        const k = size * 0.36
        g.beginPath()
        g.moveTo(pts[i][0] - (dy / len) * k, pts[i][1] + (dx / len) * k)
        g.lineTo(pts[i][0] + (dy / len) * k, pts[i][1] - (dx / len) * k)
        g.stroke()
      }
      const [hx, hy] = pts[pts.length - 1]
      const r = size * 0.8
      g.fillStyle = '#ff9aa8'
      g.beginPath()
      g.arc(hx, hy, r, 0, 7)
      g.fill()
      g.fillStyle = '#241226'
      for (const ex of [-0.05, 0.5]) {
        g.beginPath()
        g.arc(hx + r * ex, hy - r * 0.22, r * 0.14, 0, 7)
        g.fill()
      }
      g.strokeStyle = '#241226'
      g.lineWidth = r * 0.12
      g.beginPath()
      g.arc(hx + r * 0.22, hy + r * 0.08, r * 0.34, 0.25, Math.PI - 0.25)
      g.stroke()
    }

    const draw = (now: number) => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      if (canvas.clientWidth !== w || canvas.clientHeight !== h || canvas.width !== Math.round(w * dpr)) {
        w = canvas.clientWidth
        h = canvas.clientHeight
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      g.strokeStyle = '#573560'
      g.lineWidth = 1.5
      for (let i = -2; i <= 2; i++) {
        g.beginPath()
        g.moveTo(0, h * (0.5 + i * 0.14))
        g.lineTo(w, h * (0.5 + i * 0.14))
        g.stroke()
      }
      const size = Math.max(14, Math.min(24, w / 42))
      const pad = size * 1.6

      if (mode === 'live') {
        const { points, wave, level } = live.current
        if (wave.length) {
          g.beginPath()
          const gain = 0.16 * h * Math.min(6, 0.35 / Math.max(0.02, level))
          for (let x = 0; x <= w; x += 3) {
            const v = wave[Math.floor((x / w) * (wave.length - 1))] ?? 0
            g.lineTo(x, h * 0.5 + v * gain)
          }
          g.strokeStyle = '#8a5b90'
          g.lineWidth = 2
          g.stroke()
        }
        const visible = points.slice(-Math.round(LIVE_WINDOW / LIVE_STEP))
        const firstTone = visible.findIndex((p) => p !== null)
        if (firstTone >= 0) {
          const v = soften(fillGaps(visible.slice(firstTone)))
          fit(v, points.length < 10 ? 1 : 0.08)
          const head = w * 0.82
          const px = head / (LIVE_WINDOW / LIVE_STEP)
          worm(v.map((m, i) => [head - (v.length - 1 - i) * px, yOf(m)]), size)
        }
      } else {
        const v = mode === 'idle' ? soften(soften(IDLE)) : soften(fillGaps(contour ?? []))
        fit(reference ? [...v, ...reference] : v, 1)
        if (mode === 'idle') range.span *= 1.5
        const right = mode === 'idle' ? w * 0.9 : w - pad
        const left = mode === 'idle' ? -pad : pad * 0.6
        const x = (i: number, n: number) => left + (i / Math.max(1, n - 1)) * (right - left)
        worm(
          v.map((m, i) => [x(i, v.length), yOf(m) + (mode === 'idle' && !calm ? Math.sin(now / 520 - i * 0.28) * size * 0.28 : 0)]),
          size,
        )
        if (reference && reference.length > 1) {
          line(reference.map((m, i) => [x(i, reference.length), yOf(m)]))
          g.strokeStyle = '#f6d06f'
          g.lineWidth = 3
          g.stroke()
        }
      }
      if (mode === 'live' || (mode === 'idle' && !calm)) frame = requestAnimationFrame(draw)
    }

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    })
    observer.observe(canvas)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [mode, live, contour, reference])

  const label = { idle: 'Eine Melodie als Wurm auf Notenlinien', live: 'Live-Tonhöhenverlauf', still: reference ? 'Deine Melodie und die Katalog-Melodie im Vergleich' : 'Tonhöhenverlauf deiner Melodie' }[mode]
  return <canvas ref={ref} role="img" aria-label={label} className="block h-full w-full" />
}

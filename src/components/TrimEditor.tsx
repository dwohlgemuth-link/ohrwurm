import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Review } from '../hooks/useSearchFlow'
import { MAX_TRIM_SECONDS, MIN_SECONDS, trimClip } from '../audio/clip'
import { playSamples, stopPlayback } from '../audio/context'
import { Icon } from './Icon'

interface Props {
  review: Review
  isDemoProvider: boolean
  onTrim: (start: number, end: number) => void
  onSuggest: () => void
  onRecognize: () => void
  onRetry: () => void
}

const seconds = (s: number) => `${s.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`
type Grip = 'start' | 'end' | 'move'

export function TrimEditor({ review, isDemoProvider, onTrim, onSuggest, onRecognize, onRetry }: Props) {
  const { clip, start, end } = review
  const duration = clip.samples.length / clip.sampleRate
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ grip: Grip; x: number; start: number; end: number } | null>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => stopPlayback, [])

  const peaks = useMemo(() => {
    const count = 140
    const block = Math.max(1, Math.floor(clip.samples.length / count))
    const values = Array.from({ length: count }, (_, i) => {
      let max = 0
      for (let k = i * block; k < Math.min(clip.samples.length, (i + 1) * block); k += 4) max = Math.max(max, Math.abs(clip.samples[k]))
      return max
    })
    const top = Math.max(...values, 0.01)
    return values.map((v) => v / top)
  }, [clip])

  const min = Math.min(MIN_SECONDS, duration)
  const apply = (grip: Grip, delta: number, from: { start: number; end: number }) => {
    if (playing) stopPlayback()
    let s = from.start
    let e = from.end
    if (grip === 'start') s = Math.max(0, e - MAX_TRIM_SECONDS, Math.min(e - min, s + delta))
    if (grip === 'end') e = Math.min(duration, s + MAX_TRIM_SECONDS, Math.max(s + min, e + delta))
    if (grip === 'move') {
      const d = Math.max(-s, Math.min(duration - e, delta))
      s += d
      e += d
    }
    onTrim(s, e)
  }

  const handlers = (grip: Grip) => ({
    onPointerDown: (ev: PointerEvent) => {
      ev.stopPropagation()
      ev.currentTarget.setPointerCapture(ev.pointerId)
      drag.current = { grip, x: ev.clientX, start, end }
    },
    onPointerMove: (ev: PointerEvent) => {
      const d = drag.current
      if (d?.grip === grip) apply(grip, ((ev.clientX - d.x) / box.current!.clientWidth) * duration, d)
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
  })
  const keys = (grip: Grip) => (ev: KeyboardEvent) => {
    const step = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 }[ev.key]
    if (step === undefined) return
    ev.preventDefault()
    apply(grip, step, { start, end })
  }

  const togglePlay = () => {
    if (playing) return stopPlayback()
    setPlaying(true)
    playSamples(trimClip(clip, start, end).samples, clip.sampleRate, () => setPlaying(false))
  }

  const pct = (t: number) => (t / duration) * 100
  const handle = (grip: 'start' | 'end') => (
    <div
      role="slider" tabIndex={0} aria-label={grip === 'start' ? 'Anfang' : 'Ende'}
      aria-valuemin={0} aria-valuemax={Math.round(duration * 10) / 10} aria-valuenow={Math.round((grip === 'start' ? start : end) * 10) / 10}
      aria-valuetext={seconds(grip === 'start' ? start : end)}
      {...handlers(grip)} onKeyDown={keys(grip)}
      className="absolute inset-y-0 z-10 grid w-11 -translate-x-1/2 cursor-ew-resize touch-none place-items-center rounded-lg"
      style={{ left: `${pct(grip === 'start' ? start : end)}%` }}
    >
      <span className="h-full w-2 rounded-full bg-butter" />
    </div>
  )

  return (
    <section aria-label="Ausschnitt wählen" className="mx-auto w-full max-w-3xl">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="min-w-0 truncate font-semibold">{clip.label}</p>
        <p className="tabular-nums text-soft">{seconds(end - start)} von {seconds(duration)} ausgewählt</p>
      </div>
      <div className="px-4">
        <div ref={box} className="relative h-24 rounded-lg bg-panel">
          <svg viewBox="0 0 140 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            {peaks.map((p, i) => {
              const inside = ((i + 0.5) / 140) * duration >= start && ((i + 0.5) / 140) * duration <= end
              return <rect key={i} x={i + 0.2} width={0.6} y={20 - Math.max(0.5, p * 17)} height={Math.max(1, p * 34)} fill={inside ? '#ff9aa8' : '#65436a'} />
            })}
          </svg>
          <div {...handlers('move')} className="absolute inset-y-0 cursor-grab touch-none border-y-2 border-butter" style={{ left: `${pct(start)}%`, width: `${pct(end - start)}%` }} />
          {handle('start')}
          {handle('end')}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-main px-7 text-lg" onClick={onRecognize}>Melodie erkennen</button>
        <button type="button" className="btn" onClick={togglePlay}><Icon name={playing ? 'stop' : 'play'} filled />{playing ? 'Stopp' : 'Anhören'}</button>
        <button type="button" className="btn" onClick={onSuggest}><Icon name="sparkle" />Markanteste Stelle</button>
        <button type="button" className="btn" onClick={onRetry}><Icon name="redo" />{clip.source === 'mic' ? 'Neu aufnehmen' : 'Verwerfen'}</button>
      </div>
      {isDemoProvider && (
        <p className="mx-auto mt-4 max-w-xl text-center text-soft">
          Verglichen wird nur mit dem kleinen Demo-Katalog. Aktuelle Songs kann er nicht finden.
          {clip.source === 'upload' && ' Am besten klappt eine einzelne Stimme ohne Begleitung.'}
        </p>
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import type { RankedResult } from '../types'
import { playSamples, stopPlayback } from '../audio/context'
import { renderMelody } from '../audio/synth'
import { listenLinks } from '../services/links'
import { Cover } from './Cover'
import { Icon } from './Icon'

const MARK = { match: ['✓', 'text-leaf'], partial: ['~', 'text-butter'], miss: ['✕', 'text-worm'], unknown: ['?', 'text-soft'] } as const

const percent = (v: number) => Math.round(v * 100)

interface Props {
  result: RankedResult
  selected: boolean
  onSelect: () => void
}

export function ResultCard({ result, selected, onSelect }: Props) {
  const { song, score, melodyScore, hintDelta, hintChecks, evidence, notation } = result
  const [playing, setPlaying] = useState(false)
  useEffect(() => () => { if (playing) stopPlayback() }, [playing])
  useEffect(() => { if (!selected && playing) stopPlayback() }, [selected, playing])

  const togglePlay = () => {
    if (playing) return stopPlayback()
    const [bpm, notes] = notation!.split('|')
    setPlaying(true)
    playSamples(renderMelody(notes, { voice: 'klavier', bpm: Number(bpm), maxSeconds: 12, sampleRate: 32000 }), 32000, () => setPlaying(false))
  }
  const moved = result.melodyRank - result.rank
  const delta = percent(score) - percent(melodyScore)
  const facts = [song.year, song.genre].filter(Boolean).join(', ')

  return (
    <li className={`rounded-2xl ${selected ? 'bg-panel' : ''}`}>
      <button type="button" onClick={onSelect} aria-expanded={selected} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl p-4 text-left hover:bg-panel">
        <Cover candidate={result} className={selected ? 'size-20 sm:size-24' : 'size-14'} />
        <span className="min-w-0">
          <span className={`block font-display font-semibold leading-tight ${selected ? 'text-xl sm:text-2xl' : 'text-lg'}`}>{song.title}</span>
          <span className="mt-0.5 block text-soft">{song.artist}</span>
          {facts && <span className="block text-soft">{facts}</span>}
        </span>
        <span className="text-right">
          <span className={`block font-display font-bold tabular-nums ${selected ? 'text-3xl' : 'text-xl'}`}>{percent(score)} %</span>
          {moved !== 0 && Math.abs(hintDelta) > 0.005 && (
            <span className={`text-sm ${moved > 0 ? 'text-butter' : 'text-soft'}`}>{moved > 0 ? `${moved} hoch` : `${-moved} runter`}</span>
          )}
        </span>
      </button>

      {selected && (
        <div className="px-4 pb-5">
          <div className="relative h-3 overflow-hidden rounded-full bg-ground" aria-hidden="true">
            <span className="absolute inset-y-0 left-0 bg-butter transition-[width] duration-300" style={{ width: `${score * 100}%` }} />
            <span className="absolute inset-y-0 left-0 bg-worm transition-[width] duration-300" style={{ width: `${Math.min(score, melodyScore) * 100}%` }} />
          </div>
          <p className="mt-2 text-soft">
            Konfidenz: Melodie {percent(melodyScore)} %{hintChecks.length > 0 && `, Hinweise ${delta >= 0 ? '+' : '−'}${Math.abs(delta)}`}
          </p>

          <h3 className="mt-4 font-semibold">Warum passt das?</h3>
          <ul className="mt-1 space-y-1">
            {evidence.map((e) => <li key={e} className="flex gap-2"><span className="w-4 shrink-0 text-center text-worm" aria-hidden="true">♪</span>{e}</li>)}
            {hintChecks.map((h) => (
              <li key={h.field} className="flex gap-2"><span className={`w-4 shrink-0 text-center font-bold ${MARK[h.verdict][1]}`} aria-hidden="true">{MARK[h.verdict][0]}</span>{h.text}</li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2">
            {notation && <button type="button" className="btn btn-main" onClick={togglePlay}><Icon name={playing ? 'stop' : 'play'} filled />{playing ? 'Stopp' : 'Melodie anhören'}</button>}
            {listenLinks(song).map((l) => (
              <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="btn">{l.name}<Icon name="external" size={16} /></a>
            ))}
          </div>
          {song.previewUrl && <audio controls preload="none" src={song.previewUrl} className="mt-4 w-full" />}
        </div>
      )}
    </li>
  )
}

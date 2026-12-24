import { useState, type ReactNode } from 'react'
import type { HintField, Hints } from '../types'
import { activeHintFields, EMPTY_HINTS, HINT_LABELS } from '../services/hintScoring'
import { Icon } from './Icon'

const OPTIONS: Partial<Record<HintField, [value: string, label: string][]>> = {
  genre: ['Klassik', 'Oper', 'Weihnachten', 'Kinderlied', 'Folk', 'Gospel', 'Jazz', 'Pop', 'Rock', 'Hip-Hop', 'Electronic', 'Schlager', 'Metal', 'R&B', 'Filmmusik'].map((g) => [g, g]),
  decade: [
    ['1500-1799', 'vor 1800'], ['1800-1849', '1800 bis 1849'], ['1850-1899', '1850 bis 1899'], ['1900-1949', '1900 bis 1949'],
    ...[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((d): [string, string] => [String(d), `${d}er`]),
  ],
  language: ['Deutsch', 'Englisch', 'Französisch', 'Spanisch', 'Italienisch', 'Russisch', 'Instrumental'].map((l) => [l, l === 'Instrumental' ? 'Ohne Gesang' : l]),
  tempo: [['langsam', 'Langsam'], ['mittel', 'Mittel'], ['schnell', 'Schnell']],
  mood: ['fröhlich', 'ruhig', 'melancholisch', 'feierlich', 'dramatisch', 'düster', 'elegant'].map((m) => [m, m[0].toUpperCase() + m.slice(1)]),
}

interface Props {
  hints: Hints
  onChange: (h: Hints) => void
  /** Ergebnisse sind sichtbar, Änderungen wirken sofort */
  liveEffect: boolean
}

export function HintAssistant({ hints, onChange, liveEffect }: Props) {
  const [open, setOpen] = useState(() => matchMedia('(min-width: 1024px)').matches)
  const active = activeHintFields(hints)
  const set = (patch: Partial<Hints>) => onChange({ ...hints, ...patch })

  const wrap = (field: HintField, control: ReactNode, wide = false) => (
    <label key={field} className={wide ? 'col-span-2' : ''}>
      <span className="mb-1 block text-soft">{HINT_LABELS[field]}</span>
      {control}
    </label>
  )
  const select = (field: HintField) =>
    wrap(field, (
      <select className="field" value={hints[field]} onChange={(e) => set({ [field]: e.target.value })}>
        <option value="">Egal</option>
        {OPTIONS[field]!.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    ))
  const input = (field: HintField, placeholder: string) =>
    wrap(field, <input className="field" maxLength={120} value={hints[field]} placeholder={placeholder} onChange={(e) => set({ [field]: e.target.value })} />, true)

  return (
    <section id="hinweise" className="rounded-2xl bg-panel p-5">
      <h2>
        <button type="button" aria-expanded={open} aria-controls="hinweis-felder" onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-3 text-left text-xl font-semibold">
          <span className="flex-1">Weißt du noch etwas?</span>
          {active.length > 0 && <span className="rounded-full bg-butter px-3 py-0.5 font-sans text-sm text-ground">{active.length} {active.length === 1 ? 'Hinweis' : 'Hinweise'}</span>}
          <span className={`transition-transform ${open ? 'rotate-180' : ''}`}><Icon name="down" /></span>
        </button>
      </h2>
      {!open && <p className="text-soft">Genre, Jahrzehnt oder ein Textfetzen sortieren die Treffer um.</p>}
      <div id="hinweis-felder" hidden={!open} className="mt-3">
        <div className="grid grid-cols-2 gap-4 [&>*]:min-w-0">
          {input('lyrics', 'Wörter, an die du dich erinnerst')}
          {input('artist', 'auch ungefähr geschrieben')}
          {select('genre')}
          {select('decade')}
          {select('language')}
          {select('tempo')}
          {select('mood')}
        </div>
        <fieldset className="mt-5">
          <legend className="mb-1 text-soft">Was sollen die Hinweise tun?</legend>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-ground p-1">
            {([['weight', 'Gewichten'], ['filter', 'Filtern']] as const).map(([mode, label]) => (
              <label key={mode} className="cursor-pointer rounded-full text-center has-checked:bg-butter has-checked:font-semibold has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-ink">
                <input type="radio" name="modus" className="sr-only" checked={hints.mode === mode} onChange={() => set({ mode })} />
                <span className="flex min-h-10 items-center justify-center">{label}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-soft">
            {hints.mode === 'weight' ? 'Passende Songs steigen, unpassende sinken.' : 'Songs, die einem Hinweis widersprechen, fallen weg.'}
          </p>
        </fieldset>
        <label className="mt-4 block">
          <span className="flex justify-between text-soft"><span>Einfluss</span><span className="tabular-nums">{Math.round(hints.strength * 100)} %</span></span>
          <input type="range" min={0} max={1} step={0.05} value={hints.strength} onChange={(e) => set({ strength: Number(e.target.value) })} className="h-11 w-full accent-butter" />
        </label>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p className="text-soft">{liveEffect ? 'Wirkt sofort auf die Trefferliste.' : ''}</p>
          {active.length > 0 && <button type="button" className="min-h-11 shrink-0 font-semibold underline underline-offset-4" onClick={() => onChange({ ...EMPTY_HINTS, mode: hints.mode, strength: hints.strength })}>Hinweise leeren</button>}
        </div>
      </div>
    </section>
  )
}

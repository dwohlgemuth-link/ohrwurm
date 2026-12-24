import type { HistoryEntry } from '../types'
import { activeHintFields, HINT_LABELS, rankCandidates } from '../services/hintScoring'
import { MATCH_THRESHOLD } from '../services/recognitionService'
import { Icon } from './Icon'

interface Props {
  entries: HistoryEntry[]
  canStore: boolean
  onOpen: (e: HistoryEntry) => void
  onStar: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
}

const date = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function HistoryPanel({ entries, canStore, onOpen, onStar, onRemove, onClear }: Props) {
  const row = (e: HistoryEntry) => {
    const best = rankCandidates(e.candidates, e.hints)[0]
    const hit = best && best.score >= MATCH_THRESHOLD ? best : null
    const used = activeHintFields(e.hints).map((f) => HINT_LABELS[f])
    return (
      <li key={e.id} className="flex items-center border-t border-line/60">
        <button type="button" onClick={() => onOpen(e)} className="min-w-0 flex-1 py-3 text-left">
          <span className="block truncate font-semibold">{hit ? hit.song.title : 'Keine Übereinstimmung'}</span>
          <span className="block truncate text-soft">{e.label}, {date.format(e.createdAt)}</span>
          {used.length > 0 && <span className="block truncate text-soft">Hinweise: {used.join(', ')}</span>}
        </button>
        <button type="button" onClick={() => onStar(e.id)} aria-pressed={e.starred} aria-label="Speichern" className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-raised ${e.starred ? 'text-butter' : 'text-soft'}`}><Icon name="star" filled={e.starred} /></button>
        <button type="button" onClick={() => onRemove(e.id)} aria-label="Löschen" className="grid size-11 shrink-0 place-items-center rounded-full text-soft hover:bg-raised"><Icon name="trash" /></button>
      </li>
    )
  }
  const starred = entries.filter((e) => e.starred)
  const recent = entries.filter((e) => !e.starred)
  return (
    <>
      <p className="text-soft">Liegt nur in diesem Browser. Aufnahmen werden nicht gespeichert, nur Melodieverlauf und Treffer.</p>
      {!canStore && <p className="mt-3 rounded-lg bg-raised p-3">Dein Browser speichert gerade nichts, etwa im privaten Modus. Der Verlauf geht beim Schließen verloren.</p>}
      {entries.length === 0 && <p className="mt-8">Noch nichts gesucht. Pfeif etwas, dann steht es hier.</p>}
      {starred.length > 0 && <><h3 className="mt-6 mb-2 text-lg font-semibold">Gespeichert</h3><ul>{starred.map(row)}</ul></>}
      {recent.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 text-lg font-semibold">Zuletzt</h3>
          <ul>{recent.map(row)}</ul>
          <button type="button" className="btn mt-5" onClick={onClear}>Zuletzt Gesuchtes löschen</button>
        </>
      )}
    </>
  )
}

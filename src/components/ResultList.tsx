import type { RankedResult } from '../types'
import type { RecognitionProvider } from '../services/recognitionService'
import { ResultCard } from './ResultCard'

interface Props {
  results: RankedResult[]
  totalCandidates: number
  matched: boolean
  confident: boolean
  provider: RecognitionProvider
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ResultList({ results, totalCandidates, matched, confident, provider, selectedId, onSelect }: Props) {
  const shown = results.slice(0, 5)
  const hidden = totalCandidates - results.length
  return (
    <section aria-labelledby="treffer-titel">
      <h2 id="treffer-titel" className="text-xl font-semibold">
        {matched ? (confident ? 'Das ist es wahrscheinlich' : 'Könnte einer davon sein') : 'Am nächsten dran'}
      </h2>
      <p className="mt-1 text-soft">
        {provider.isDemo ? 'Quelle: Demo-Katalog, keine echte Musikdatenbank.' : `Quelle: ${provider.label}.`}
        {hidden > 0 && ` ${hidden} ${hidden === 1 ? 'Song' : 'Songs'} durch deine Hinweise ausgefiltert.`}
      </p>
      {shown.length > 0 ? (
        <ol className="-mx-4 mt-3 space-y-1 sm:mx-0">
          {shown.map((r) => <ResultCard key={r.song.id} result={r} selected={r.song.id === selectedId} onSelect={() => onSelect(r.song.id)} />)}
        </ol>
      ) : (
        <p className="mt-4 rounded-2xl bg-panel p-5">
          {hidden > 0 ? 'Kein Song passt zu allen Hinweisen. Stell auf „Gewichten“ um oder entferne einen Hinweis.' : 'Kein einziger ähnlicher Song. Versuch den Refrain, etwas länger und auf „da da da“.'}
        </p>
      )}
    </section>
  )
}

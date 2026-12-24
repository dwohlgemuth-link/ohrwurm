import { useEffect, useMemo, useRef, useState } from 'react'
import { ERROR_TEXTS } from './errors'
import { useHistory } from './hooks/useHistory'
import { useSearchFlow } from './hooks/useSearchFlow'
import { EMPTY_HINTS, rankCandidates } from './services/hintScoring'
import { CONFIDENT_THRESHOLD, demoProvider, getProvider, MATCH_THRESHOLD } from './services/recognitionService'
import { DemoMelodies } from './components/DemoMelodies'
import { HintAssistant } from './components/HintAssistant'
import { HistoryPanel } from './components/HistoryPanel'
import { Icon } from './components/Icon'
import { MicBlocked } from './components/MicBlocked'
import { LevelMeter } from './components/LevelMeter'
import { PitchStage } from './components/PitchStage'
import { RecordButton } from './components/RecordButton'
import { ResultList } from './components/ResultList'
import { Sheet } from './components/Sheet'
import { SourcePanel } from './components/SourcePanel'
import { TrimEditor } from './components/TrimEditor'

export function App() {
  const [hints, setHints] = useState(EMPTY_HINTS)
  const [sheet, setSheet] = useState<'history' | 'source' | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const history = useHistory()
  const flow = useSearchFlow(hints, history.add)
  const { phase, review, result, error } = flow
  const blockedStart = phase === 'idle' && flow.micBlocked
  const blocked = blockedStart || (phase === 'error' && !!error?.code.startsWith('mic_'))
  const fileInput = useRef<HTMLInputElement>(null)
  const openFile = () => fileInput.current?.click()
  const top = useRef<HTMLDivElement>(null)

  const ranked = useMemo(() => (result ? rankCandidates(result.candidates, hints) : []), [result, hints])
  const matched = ranked.length > 0 && ranked[0].score >= MATCH_THRESHOLD
  const current = ranked.find((r) => r.song.id === selected) ?? ranked[0] ?? null
  useEffect(() => setSelected(null), [result])
  useEffect(() => {
    if (phase === 'asking' || phase === 'listening' || phase === 'review') top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [phase])

  const provider = getProvider(flow.providerId)
  const resultProvider = getProvider(result?.providerId ?? flow.providerId)
  const starred = history.entries.find((e) => e.id === result?.id)

  const status = {
    idle: blockedStart ? ERROR_TEXTS.mic_blocked.title : 'Bereit',
    asking: 'Wartet auf Mikrofon…',
    listening: 'Hört zu…',
    preparing: 'Bereitet Aufnahme vor…',
    review: 'Ausschnitt wählen',
    analyzing: 'Analysiert Melodie…',
    done: matched ? 'Treffer' : 'Keine Übereinstimmung',
    error: error ? ERROR_TEXTS[error.code].title : '',
  }[phase]
  const lead = {
    idle: blockedStart ? ERROR_TEXTS.mic_blocked.help : 'Pfeif, summ oder sing die Stelle, die dir nicht aus dem Kopf geht.',
    asking: 'Tippe auf „Erlauben“. Kommt keine Frage, nimm den Upload oder eine Demo-Melodie.',
    listening: flow.isDemoInput ? 'Test-Melodie läuft. Tippe auf Stopp, um sofort zu analysieren.' : 'Am besten 6 bis 12 Sekunden vom Refrain.',
    preparing: '',
    review: 'Zieh die Griffe auf den markantesten Teil.',
    analyzing: 'Tonhöhen werden gemessen und verglichen.',
    done: matched
      ? 'Der Wurm ist deine Melodie, die gelbe Linie der gewählte Song.'
      : resultProvider.isDemo ? 'Im Demo-Katalog klingt nichts ähnlich genug.' : 'Der Dienst hat nichts Passendes gefunden.',
    error: error ? ERROR_TEXTS[error.code].help : '',
  }[phase]

  const reviewContour = useMemo(() => {
    if (!review) return undefined
    const { track, start, end } = review
    return track.midi.slice(Math.floor(start / track.hop), Math.ceil(end / track.hop))
  }, [review])
  const alignment = phase === 'done' ? current?.alignment : null
  const contour = phase === 'done' ? (alignment?.query ?? result?.contour) : reviewContour
  const busy = phase === 'preparing' || phase === 'analyzing'
  const apiFailed = error?.code === 'api_unreachable' || error?.code === 'api_rejected'

  const againButton = flow.micBlocked
    ? <button type="button" className="btn btn-main" onClick={openFile}><Icon name="upload" />Audiodatei hochladen</button>
    : <button type="button" className="btn btn-main" onClick={flow.startRecording}><Icon name="mic" />Neu aufnehmen</button>

  return (
    <>
      <header ref={top} className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-4">
        <button type="button" onClick={flow.reset} className="mr-auto min-h-11 font-display text-2xl font-bold">Ohrwurm</button>
        <button type="button" onClick={() => setSheet('source')} className={`min-h-11 rounded-full px-4 font-semibold ${provider.isDemo ? 'bg-butter text-ground' : 'bg-raised'}`}>
          {provider.isDemo ? 'Demo-Modus' : provider.label}
        </button>
        <button type="button" onClick={() => setSheet('history')} aria-label="Verlauf" className="btn px-3 sm:px-4"><Icon name="history" /><span className="max-sm:sr-only">Verlauf</span></button>
      </header>

      <main>
        <section aria-label="Aufnahme">
          <div className="mx-auto max-w-3xl px-5 pt-6 text-center" aria-live="polite">
            <h1 className="text-[clamp(2.25rem,7vw,3.5rem)] leading-none font-bold text-balance">{status}</h1>
            <p className="mx-auto mt-3 min-h-[1.5em] max-w-xl text-lg text-balance text-soft">{lead}</p>
            {error?.detail && phase === 'error' && <p className="text-soft">Meldung: {error.detail}</p>}
          </div>

          <div className={`mt-4 transition-[height] duration-300 ${blocked ? 'h-28 sm:h-40' : phase === 'done' || phase === 'review' ? 'h-44 sm:h-52' : 'h-48 sm:h-64'} ${busy ? 'animate-pulse' : ''}`}>
            <PitchStage mode={phase === 'listening' ? 'live' : contour?.length && phase !== 'error' ? 'still' : 'idle'} live={flow.live} contour={contour} reference={alignment?.reference} />
          </div>

          <div className="flex flex-col items-center gap-5 px-5 pt-5">
            {phase === 'asking' && (
              <>
                <button type="button" className="btn btn-main" onClick={openFile}><Icon name="upload" />Audiodatei hochladen</button>
                <button type="button" className="btn" onClick={flow.reset}>Abbrechen</button>
              </>
            )}
            {blocked && <MicBlocked onUpload={openFile} onDemo={flow.playDemo} onRetry={flow.startRecording} />}
            {phase === 'idle' && !blocked && (
              <>
                <RecordButton listening={false} elapsed={0} limit={1} onClick={flow.startRecording} />
                <button type="button" className="btn" onClick={openFile}><Icon name="upload" />Audiodatei hochladen</button>
              </>
            )}
            {phase === 'listening' && (
              <>
                <RecordButton listening elapsed={flow.elapsed} limit={flow.limit} onClick={flow.stopListening} />
                <LevelMeter live={flow.live} />
                <button type="button" className="min-h-11 px-4 font-semibold underline underline-offset-4" onClick={flow.reset}>Abbrechen</button>
              </>
            )}
            {phase === 'review' && review && (
              <TrimEditor review={review} isDemoProvider={provider.isDemo} onTrim={flow.setTrim} onSuggest={flow.suggestTrim} onRecognize={() => flow.recognize()} onRetry={review.clip.source === 'mic' ? flow.startRecording : flow.reset} />
            )}
            {busy && <button type="button" className="btn" onClick={flow.reset}>Abbrechen</button>}
            {phase === 'done' && (
              <div className="flex flex-wrap justify-center gap-3">
                {againButton}
                {review && <button type="button" className="btn" onClick={flow.backToReview}>Ausschnitt ändern</button>}
                {starred && <button type="button" className="btn" aria-pressed={starred.starred} onClick={() => history.toggleStar(starred.id)}><Icon name="star" filled={starred.starred} />{starred.starred ? 'Gespeichert' : 'Speichern'}</button>}
              </div>
            )}
            {phase === 'error' && !blocked && (
              <div className="flex flex-wrap justify-center gap-3">
                {apiFailed && <button type="button" className="btn btn-main" onClick={() => flow.recognize()}><Icon name="redo" />Noch einmal versuchen</button>}
                {apiFailed && <button type="button" className="btn" onClick={() => flow.recognize(demoProvider)}>Mit Demo-Katalog vergleichen</button>}
                {!apiFailed && againButton}
                {review && <button type="button" className="btn" onClick={flow.backToReview}>Ausschnitt ändern</button>}
                {!flow.micBlocked && <button type="button" className="btn" onClick={openFile}><Icon name="upload" />Audiodatei hochladen</button>}
              </div>
            )}
            <input ref={fileInput} type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.mp4" className="hidden" aria-label="Audiodatei" onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void flow.loadFile(file)
            }} />
          </div>
        </section>

        <div className="mx-auto mt-12 grid max-w-6xl items-start gap-x-12 gap-y-10 px-5 pb-20 lg:grid-cols-[minmax(0,1fr)_24rem]">
          {phase === 'done' && (
            <div className="min-w-0">
              <ResultList results={ranked} totalCandidates={result?.candidates.length ?? 0} matched={matched} confident={matched && ranked[0].score >= CONFIDENT_THRESHOLD} provider={resultProvider} selectedId={current?.song.id ?? null} onSelect={setSelected} />
            </div>
          )}
          <div className={`min-w-0 lg:col-start-2 ${phase === 'done' ? '' : 'lg:order-2'}`}>
            <HintAssistant hints={hints} onChange={setHints} liveEffect={phase === 'done'} />
          </div>
          <div className={`min-w-0 lg:col-start-1 ${phase === 'done' ? '' : 'lg:row-start-1'}`}>
            <DemoMelodies onPlay={flow.playDemo} disabled={busy || phase === 'listening'} />
          </div>
        </div>
      </main>

      <Sheet title="Verlauf" open={sheet === 'history'} onClose={() => setSheet(null)}>
        <HistoryPanel entries={history.entries} canStore={history.canStore} onStar={history.toggleStar} onRemove={history.remove} onClear={history.clearUnstarred} onOpen={(e) => {
          setHints(e.hints)
          flow.openResult(e)
          setSheet(null)
        }} />
      </Sheet>
      <Sheet title="Quelle" open={sheet === 'source'} onClose={() => setSheet(null)}>
        <SourcePanel providerId={flow.providerId} onChange={flow.setProviderId} />
      </Sheet>
    </>
  )
}

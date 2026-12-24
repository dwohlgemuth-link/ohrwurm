import { DEMO_CLIPS, type DemoClip } from '../data/demoSongs'
import { Icon } from './Icon'

interface Props {
  onUpload: () => void
  onDemo: (d: DemoClip) => void
  onRetry: () => void
}

/** Ersatz für den Aufnahme-Button, wenn das Mikrofon gesperrt ist: sofort weitermachen statt Sackgasse. */
export function MicBlocked({ onUpload, onDemo, onRetry }: Props) {
  return (
    <div className="w-full max-w-md">
      <button type="button" className="btn btn-main min-h-16 w-full text-xl" onClick={onUpload}><Icon name="upload" size={26} />Audiodatei hochladen</button>
      <p className="mt-2 text-center text-soft">MP3, M4A oder WAV, auch eine Sprachmemo aus „Dateien“</p>
      <h2 className="mt-6 text-lg font-semibold">Oder eine Demo-Melodie</h2>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {DEMO_CLIPS.slice(0, 4).map((d) => (
          <button key={d.id} type="button" className="btn min-h-14 justify-start px-4 text-left leading-tight" onClick={() => onDemo(d)} aria-label={`Demo abspielen: ${d.title}`}>
            <Icon name="play" filled />{d.title.split(',')[0]}
          </button>
        ))}
      </div>
      <button type="button" className="mx-auto mt-4 block min-h-11 px-4 font-semibold underline underline-offset-4" onClick={onRetry}>Mikrofon trotzdem versuchen</button>
    </div>
  )
}

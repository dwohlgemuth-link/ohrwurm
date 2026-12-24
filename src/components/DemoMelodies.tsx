import { DEMO_CLIPS, type DemoClip } from '../data/demoSongs'
import { Icon } from './Icon'

export function DemoMelodies({ onPlay, disabled }: { onPlay: (d: DemoClip) => void; disabled: boolean }) {
  return (
    <section aria-labelledby="demo-titel">
      <h2 id="demo-titel" className="text-xl font-semibold">Ohne Mikrofon testen</h2>
      <p className="mt-1 max-w-prose text-soft">Künstlich erzeugte Test-Melodien, absichtlich schief. Sie laufen durch dieselbe Analyse wie deine Aufnahme.</p>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {DEMO_CLIPS.map((d) => (
          <li key={d.id} className="border-t border-line/60">
            <button type="button" disabled={disabled} onClick={() => onPlay(d)} aria-label={`Demo abspielen: ${d.title}, ${d.description}`} className="group flex min-h-16 w-full items-center gap-4 py-2 text-left disabled:opacity-50">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-raised text-worm group-hover:bg-worm group-hover:text-ground"><Icon name="play" filled /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{d.title}</span>
                <span className="block text-soft">{d.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

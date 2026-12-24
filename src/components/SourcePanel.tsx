import { hasRealProvider, providers } from '../services/recognitionService'
import { DEMO_SONGS } from '../data/demoSongs'

export function SourcePanel({ providerId, onChange }: { providerId: string; onChange: (id: string) => void }) {
  return (
    <>
      <p className="text-soft">Hier steht, womit deine Melodie verglichen wird.</p>
      <fieldset className="mt-4 space-y-2">
        <legend className="sr-only">Quelle wählen</legend>
        {providers.map((p) => (
          <label key={p.id} className="flex cursor-pointer gap-3 rounded-xl bg-raised p-4">
            <input type="radio" name="quelle" checked={p.id === providerId} onChange={() => onChange(p.id)} className="mt-1 size-5 shrink-0 accent-worm" />
            <span><span className="block font-semibold">{p.label}</span><span className="block text-soft">{p.description}</span></span>
          </label>
        ))}
      </fieldset>
      {!hasRealProvider && (
        <p className="mt-4 rounded-xl border border-line p-4">
          Aktuelle Songs erkennt die App erst mit einem angebundenen Erkennungsdienst. Die Datei dafür liegt im Projekt bereit.
        </p>
      )}
      <h3 className="mt-7 text-lg font-semibold">Diese {DEMO_SONGS.length} Melodien kennt der Demo-Katalog</h3>
      <ul className="mt-2">
        {DEMO_SONGS.map((s) => <li key={s.id} className="border-t border-line/60 py-2">{s.title}</li>)}
      </ul>
    </>
  )
}

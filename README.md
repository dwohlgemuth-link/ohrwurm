# Ohrwurm

Songs per Pfeifen, Summen oder Mitsingen finden. React 19, TypeScript, Tailwind CSS 4, Vite.

**Ausprobieren:** https://dwohlgemuth-link.github.io/ohrwurm/

<img src="docs/screenshot.png" width="320" alt="Trefferansicht: die eigene Melodie als rosa Wurm, der gefundene Song als gelbe Linie" />

Läuft komplett im Browser. Der eingebaute Katalog ist eine Demo mit 27 gemeinfreien Melodien, aktuelle Songs erkennt die App erst mit einem angebundenen Dienst.

## Starten

Voraussetzung: Node.js 22.12 oder neuer.

```bash
cd ~/Dev/ohrwurm
npm install
npm run dev        # http://localhost:5173
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklung |
| `npm test` | Tests für Tonhöhe, Abgleich, Hinweise und API |
| `npm run build` | Produktion nach `dist/` |
| `npm run build:single` | Alles in einer HTML-Datei nach `dist-single/` |

Das Mikrofon funktioniert nur über `localhost` oder HTTPS. Am Handy testest du also am besten eine veröffentlichte Version.

## Was echt ist und was Demo

- **Echt:** Aufnahme, Upload, Pegel, Tonhöhenerkennung (YIN), Zuschneiden, Melodie-Abgleich, Hinweis-Gewichtung.
- **Demo:** der Katalog. Er enthält 27 gemeinfreie Melodien als Noten. Aktuelle Songs findet erst ein angebundener Dienst.
- Die Konfidenz ist eine Ähnlichkeit zur Melodie, keine statistische Wahrscheinlichkeit. Kurve und Schwelle sind mit künstlich verstimmten Melodien eingestellt, nicht mit echten Sängern. Stellschrauben: `costToScore` in `src/audio/melody.ts`, `MATCH_THRESHOLD` in `src/services/recognitionService.ts`.
- Mehrstimmige Aufnahmen (fertige Songs mit Begleitung) erkennt die lokale Analyse schlecht.

## Aufbau

```
src/
  App.tsx                       Seite und Zustandstexte
  types.ts, errors.ts           gemeinsame Typen, alle Fehlermeldungen
  audio/
    pitch.ts                    YIN, Glättung, Lautheit
    melody.ts                   Noten, Melodie-Abgleich (Subsequenz-DTW)
    clip.ts                     Dekodieren, Zuschneiden, Qualitätsprüfung, WAV
    recorder.ts, live.ts        MediaRecorder, Live-Messung
    micAccess.ts                erkennt gesperrte Mikrofone und In-App-Browser
    synth.ts, context.ts        Test-Melodien, Wiedergabe
  services/
    recognitionService.ts       Interface und Liste der Dienste
    adapters/demoAdapter.ts     lokaler Abgleich mit dem Demo-Katalog
    adapters/httpAdapter.ts     POST an ein Backend, prüft die Antwort
    hintScoring.ts              Hinweise gewichten oder filtern
    historyStore.ts, links.ts   LocalStorage, Such-Links
  hooks/                        useSearchFlow (Ablauf), useHistory
  components/                   Oberfläche
  data/demoSongs.ts             Demo-Katalog und Test-Melodien
api/recognize.ts                Vercel-Funktion für ACRCloud
tests/
```

## GitHub Pages

Jeder Push auf `main` testet, baut und veröffentlicht die App (`.github/workflows/pages.yml`). Einmalig nötig: **Settings > Pages > Source: GitHub Actions**.

## Echte Erkennung anbinden

Ohne diesen Schritt läuft alles im Demo-Modus. `api/recognize.ts` ist die einzige Serverdatei und spricht mit [ACRCloud](https://docs.acrcloud.com/), das auch gesummte Melodien erkennt. Mit einem echten Konto ist sie noch nicht getestet.

1. Bei ACRCloud ein Projekt vom Typ „Audio & Video Recognition“ mit „Cover Song (humming) Identification“ anlegen.
2. Projekt zu Vercel bringen (`npx vercel`).
3. Die Werte aus `.env.example` in Vercel als Environment Variables eintragen.
4. Neu deployen: `npx vercel --prod`.

Pages kann keine Serverdateien ausführen. Soll die App dort bleiben und nur die Erkennung bei Vercel laufen:

- in Vercel `ALLOWED_ORIGIN` auf `https://dwohlgemuth-link.github.io` setzen
- auf GitHub unter Settings > Secrets and variables > Actions > Variables `VITE_RECOGNITION_API_URL` auf `https://DEIN-PROJEKT.vercel.app/api/recognize` setzen und den Workflow neu starten

Lokal testen: `.env.example` nach `.env` kopieren, ausfüllen, `npx vercel dev`.

Fällt die API aus, fragt die App nach und wechselt nie still in den Demo-Modus. Werte mit `VITE_` sind im Browser lesbar, Schlüssel gehören nur in die `ACR_`-Variablen. Für eine öffentliche App solltest du zusätzlich die Anfragen pro Person begrenzen.

### Anderer Dienst

Entweder `identify()` in `api/recognize.ts` austauschen oder einen eigenen Adapter schreiben:

```ts
export const meinAdapter: RecognitionProvider = {
  id: 'mein-dienst',
  label: 'Mein Dienst',
  description: 'Kurz erklärt',
  isDemo: false,
  async recognize({ clip, track, hints }, signal) {
    return [] // Candidate[]
  },
}
```

Danach in `providers` in `recognitionService.ts` eintragen. Gewichtung, Verlauf und Oberfläche funktionieren unverändert.

### Vertrag für `/api/recognize`

`POST`, `multipart/form-data`: `audio` (WAV, 16 kHz, mono), `melody` (JSON-Noten), `hints` (JSON).

```json
{ "matches": [{ "id": "1", "title": "…", "artist": "…", "score": 0.81, "year": 1999, "genre": "Pop" }] }
```

Optional: `language`, `tempo`, `moods`, `coverUrl`, `previewUrl`, `evidence`. Kein Treffer ist eine leere Liste, Fehler sind 4xx/5xx mit `{ "error": "…" }`.

## Datenschutz

Im Demo-Modus verlässt keine Aufnahme das Gerät. Mit API geht der gewählte Ausschnitt an dein Backend und von dort an den Dienst. Der Verlauf enthält Melodieverlauf und Treffer, aber kein Audio.

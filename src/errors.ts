/** Alle Fehler, die Nutzende sehen können: was passiert ist und was hilft. */
export const ERROR_TEXTS = {
  mic_denied: {
    title: 'Mikrofon ist gesperrt',
    help: 'Du oder dein Browser haben den Zugriff abgelehnt. In Safari änderst du das über das Menü in der Adressleiste unter „Website-Einstellungen“.',
  },
  mic_blocked: {
    title: 'Mikrofon ist hier gesperrt',
    help: 'Diese App oder Ansicht gibt es nicht frei. Öffne die Seite direkt in Safari, um aufzunehmen. Alles andere geht auch hier.',
  },
  mic_missing: { title: 'Kein Mikrofon gefunden', help: 'Schließ ein Mikrofon an oder lade eine Audiodatei hoch.' },
  mic_busy: { title: 'Mikrofon ist belegt', help: 'Schließ andere Apps, die gerade aufnehmen, und starte neu.' },
  mic_unsupported: {
    title: 'Aufnahme hier nicht möglich',
    help: 'Der Browser nimmt nur über HTTPS oder localhost auf. Ein Upload funktioniert trotzdem.',
  },
  too_short: { title: 'Zu kurz', help: 'Es braucht mindestens 2 Sekunden. Am besten klappen 6 bis 12 Sekunden vom Refrain.' },
  too_quiet: { title: 'Zu leise', help: 'Geh näher ans Mikrofon oder pfeif etwas kräftiger.' },
  noisy: {
    title: 'Zu viele Hintergrundgeräusche',
    help: 'Es war kaum ein klarer Ton herauszuhören. Such dir eine ruhigere Ecke und summe auf „da da da“.',
  },
  no_melody: {
    title: 'Keine Melodie gefunden',
    help: 'Der Ausschnitt hat zu wenige verschiedene Töne. Nimm einen längeren Teil oder die markanteste Stelle.',
  },
  decode_failed: { title: 'Datei nicht lesbar', help: 'Dein Browser kann dieses Format nicht öffnen. MP3, WAV und M4A gehen fast überall.' },
  file_too_big: { title: 'Datei zu groß', help: 'Bis 25 MB sind möglich. Schneide die Datei vorher auf die gewünschte Stelle.' },
  not_audio: { title: 'Das ist keine Audiodatei', help: 'Wähle zum Beispiel eine MP3-, WAV- oder M4A-Datei.' },
  api_unreachable: {
    title: 'Erkennungsdienst nicht erreichbar',
    help: 'Prüf deine Verbindung und ob das Backend läuft. Deine Aufnahme ist noch da.',
  },
  api_rejected: { title: 'Erkennungsdienst meldet einen Fehler', help: 'Der Dienst hat die Anfrage nicht verarbeitet. Deine Aufnahme ist noch da.' },
  unknown: { title: 'Das hat nicht geklappt', help: 'Versuch es noch einmal oder nimm neu auf.' },
} as const

export type ErrorCode = keyof typeof ERROR_TEXTS

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly detail?: string,
  ) {
    super(ERROR_TEXTS[code].title)
  }
}

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err
  const name = err instanceof Error ? err.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return new AppError('mic_denied')
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return new AppError('mic_missing')
  if (name === 'NotSupportedError') return new AppError('mic_unsupported')
  if (name === 'NotReadableError') return new AppError('mic_busy')
  console.error(err)
  return new AppError('unknown')
}

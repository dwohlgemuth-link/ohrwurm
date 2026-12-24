import type { SongMeta } from '../types'

/**
 * DEMO-KATALOG. Kein Zugriff auf eine echte Musikdatenbank.
 *
 * Nur gemeinfreie Melodien: Sie dürfen als Noten in einer App liegen, aktuelle Songs nicht.
 * Notation: Ton + Oktave, optional "/Schläge" (Standard 1). B = deutsches H, Bb = deutsches B.
 */
export interface DemoSong extends SongMeta {
  notation: string
  bpm: number
}

type Row = [
  id: string, title: string, artist: string, year: number, genre: string, language: string,
  tempo: string, moods: string, lyrics: string | null, bpm: number, notation: string,
]

const rows: Row[] = [
  ['ode', 'Ode an die Freude (9. Sinfonie)', 'Ludwig van Beethoven', 1824, 'Klassik', 'Deutsch', 'mittel', 'feierlich fröhlich', 'Freude schöner Götterfunken Tochter aus Elysium', 126,
    'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/.5 D4/2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/.5 C4/2'],
  ['elise', 'Für Elise', 'Ludwig van Beethoven', 1810, 'Klassik', 'Instrumental', 'mittel', 'melancholisch ruhig', null, 140,
    'E5/.5 D#5/.5 E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 A4/1.5 C4/.5 E4/.5 A4/.5 B4/1.5 E4/.5 G#4/.5 B4/.5 C5/1.5 E4/.5 E5/.5 D#5/.5 E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 A4/1.5 C4/.5 E4/.5 A4/.5 B4/1.5 E4/.5 C5/.5 B4/.5 A4/2'],
  ['fuenfte', '5. Sinfonie (Schicksalsmotiv)', 'Ludwig van Beethoven', 1808, 'Klassik', 'Instrumental', 'schnell', 'dramatisch', null, 150,
    'G4/.5 G4/.5 G4/.5 Eb4/3 F4/.5 F4/.5 F4/.5 D4/4 G4/.5 G4/.5 G4/.5 Eb4/.5 Ab4/.5 Ab4/.5 Ab4/.5 G4/.5 Eb5/.5 Eb5/.5 Eb5/.5 C5/2'],
  ['nachtmusik', 'Eine kleine Nachtmusik', 'Wolfgang Amadeus Mozart', 1787, 'Klassik', 'Instrumental', 'schnell', 'fröhlich elegant', null, 132,
    'G5/1.5 D5/.5 G5/1.5 D5/.5 G5/.5 D5/.5 G5/.5 B5/.5 D6/2 C6/1.5 A5/.5 C6/1.5 A5/.5 C6/.5 A5/.5 F#5/.5 A5/.5 D5/2'],
  ['bergkoenig', 'In der Halle des Bergkönigs', 'Edvard Grieg', 1875, 'Klassik', 'Instrumental', 'schnell', 'düster dramatisch', null, 138,
    'B3/.5 C#4/.5 D4/.5 E4/.5 F#4/.5 D4/.5 F#4 F4/.5 C#4/.5 F4 E4/.5 C4/.5 E4 B3/.5 C#4/.5 D4/.5 E4/.5 F#4/.5 D4/.5 F#4/.5 B4/.5 A4/.5 F#4/.5 D4/.5 F#4/.5 A4/2'],
  ['schwanensee', 'Schwanensee (Thema)', 'Pjotr Tschaikowski', 1877, 'Klassik', 'Instrumental', 'langsam', 'melancholisch dramatisch', null, 96,
    'F#5/2 B4/.5 C#5/.5 D5/.5 E5/.5 F#5/1.5 D5/.5 F#5/1.5 D5/.5 F#5/1.5 B4/.5 D5/.5 B4/.5 G4/.5 D5/.5 B4/2'],
  ['donauwalzer', 'An der schönen blauen Donau', 'Johann Strauss (Sohn)', 1867, 'Klassik', 'Instrumental', 'mittel', 'elegant fröhlich', null, 160,
    'D4 D4 F#4 A4 A4/2 A5 A5/2 F#5 F#5/2 D4 D4 F#4 A4 A4/2 A5 A5/2 G5 G5/2'],
  ['toreador', 'Toreador-Lied (Carmen)', 'Georges Bizet', 1875, 'Oper', 'Französisch', 'mittel', 'feierlich dramatisch', 'Toréador en garde', 112,
    'C5 D5/.75 C5/.25 A4 A4 G4/.75 A4/.25 Bb4/.75 A4/.25 A4/2 Bb4 G4/.75 C5/.25 A4/2 F4 D4/.75 G4/.25 C4/3'],
  ['cancan', 'Can-Can (Höllengalopp)', 'Jacques Offenbach', 1858, 'Oper', 'Französisch', 'schnell', 'fröhlich', null, 168,
    'C5/2 D5/.5 F5/.5 E5/.5 D5/.5 G5 G5 G5/.5 A5/.5 E5/.5 F5/.5 D5 D5 D5/.5 F5/.5 E5/.5 D5/.5 C5/.5 C6/.5 B5/.5 A5/.5 G5/.5 F5/.5 E5/.5 D5/.5 C5/2'],
  ['tell', 'Wilhelm Tell (Galopp)', 'Gioachino Rossini', 1829, 'Oper', 'Instrumental', 'schnell', 'fröhlich dramatisch', null, 144,
    'C4/.25 C4/.25 C4/.5 C4/.25 C4/.25 C4/.5 C4/.25 C4/.25 F4/.5 G4/.5 A4/.5 C4/.25 C4/.25 C4/.5 C4/.25 C4/.25 F4/.5 A4/.25 A4/.25 G4/.5 E4/.5 C4/.5'],
  ['stille', 'Stille Nacht, heilige Nacht', 'Franz Xaver Gruber', 1818, 'Weihnachten', 'Deutsch', 'langsam', 'ruhig feierlich', 'Stille Nacht heilige Nacht alles schläft einsam wacht', 104,
    'G4/1.5 A4/.5 G4 E4/3 G4/1.5 A4/.5 G4 E4/3 D5/2 D5 B4/3 C5/2 C5 G4/3 A4/2 A4 C5/1.5 B4/.5 A4 G4/1.5 A4/.5 G4 E4/3'],
  ['jingle', 'Jingle Bells', 'James Lord Pierpont', 1857, 'Weihnachten', 'Englisch', 'schnell', 'fröhlich', 'Jingle bells jingle all the way oh what fun it is to ride', 176,
    'E4 E4 E4/2 E4 E4 E4/2 E4 G4 C4/1.5 D4/.5 E4/4 F4 F4 F4/1.5 F4/.5 F4 E4 E4 E4/.5 E4/.5 E4 D4 D4 E4 D4/2 G4/2'],
  ['tannenbaum', 'O Tannenbaum', 'Ernst Anschütz (Text), traditionell', 1824, 'Weihnachten', 'Deutsch', 'mittel', 'feierlich ruhig', 'O Tannenbaum wie grün treu sind deine Blätter', 104,
    'C4 F4/.75 F4/.25 F4/1.5 G4/.5 A4/.75 A4/.25 A4/1.5 A4/.5 G4/.5 A4/.5 Bb4 E4 G4 F4/2'],
  ['entchen', 'Alle meine Entchen', 'Traditionell', 1859, 'Kinderlied', 'Deutsch', 'mittel', 'fröhlich', 'Alle meine Entchen schwimmen auf dem See Köpfchen in das Wasser', 132,
    'C4 D4 E4 F4 G4/2 G4/2 A4 A4 A4 A4 G4/4 A4 A4 A4 A4 G4/4 F4 F4 F4 F4 E4/2 E4/2 D4 D4 D4 D4 C4/4'],
  ['haenschen', 'Hänschen klein', 'Traditionell, Text: Franz Wiedemann', 1860, 'Kinderlied', 'Deutsch', 'mittel', 'fröhlich', 'Hänschen klein ging allein in die weite Welt hinein', 132,
    'G4 E4 E4/2 F4 D4 D4/2 C4 D4 E4 F4 G4 G4 G4/2 G4 E4 E4/2 F4 D4 D4/2 C4 E4 G4 G4 C4/4'],
  ['jakob', 'Bruder Jakob', 'Traditionell', 1780, 'Kinderlied', 'Deutsch', 'mittel', 'fröhlich ruhig', 'Bruder Jakob schläfst du noch hörst du nicht die Glocken Frère Jacques', 126,
    'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4/2 E4 F4 G4/2 G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 C4 G3 C4/2 C4 G3 C4/2'],
  ['weihnachtsmann', 'Morgen kommt der Weihnachtsmann (Twinkle, Twinkle)', 'Traditionell', 1761, 'Kinderlied', 'Deutsch', 'mittel', 'ruhig fröhlich', 'Morgen kommt der Weihnachtsmann kommt mit seinen Gaben twinkle twinkle little star', 120,
    'C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2 G4 G4 F4 F4 E4 E4 D4/2'],
  ['wiegenlied', 'Guten Abend, gut’ Nacht', 'Johannes Brahms', 1868, 'Kinderlied', 'Deutsch', 'langsam', 'ruhig', 'Guten Abend gute Nacht mit Rosen bedacht', 84,
    'E4/.5 E4/.5 G4/2 E4/.5 E4/.5 G4/2 E4/.5 G4/.5 C5 B4/1.5 A4/.5 A4 G4 D4/.5 E4/.5 F4 D4 D4/.5 E4/.5 F4/2 D4/.5 F4/.5 B4/.5 A4/.5 G4 B4 C5/2'],
  ['birthday', 'Happy Birthday to You', 'Patty und Mildred J. Hill', 1893, 'Folk', 'Englisch', 'mittel', 'fröhlich', 'Happy birthday to you', 108,
    'G4/.75 G4/.25 A4 G4 C5 B4/2 G4/.75 G4/.25 A4 G4 D5 C5/2 G4/.75 G4/.25 G5 E5 C5 B4 A4/2 F5/.75 F5/.25 E5 C5 D5 C5/2'],
  ['greensleeves', 'Greensleeves', 'Traditionell', 1580, 'Folk', 'Englisch', 'langsam', 'melancholisch ruhig', 'Alas my love you do me wrong', 132,
    'A4 C5/2 D5 E5/1.5 F#5/.5 E5 D5/2 B4 G4/1.5 A4/.5 B4 C5/2 A4 A4/1.5 G#4/.5 A4 B4/2 G#4 E4/2'],
  ['korobeiniki', 'Korobeiniki (Tetris-Melodie)', 'Traditionell', 1861, 'Folk', 'Russisch', 'schnell', 'dramatisch fröhlich', null, 144,
    'E5 B4/.5 C5/.5 D5 C5/.5 B4/.5 A4 A4/.5 C5/.5 E5 D5/.5 C5/.5 B4/1.5 C5/.5 D5 E5 C5 A4 A4/2 D5/1.5 F5/.5 A5 G5/.5 F5/.5 E5/1.5 C5/.5 E5 D5/.5 C5/.5 B4/1.5 C5/.5 D5 E5 C5 A4 A4/2'],
  ['auldlang', 'Auld Lang Syne', 'Robert Burns (Text), traditionell', 1788, 'Folk', 'Englisch', 'langsam', 'melancholisch feierlich', 'Should auld acquaintance be forgot nehmt Abschied Brüder', 96,
    'C4 F4/1.5 F4/.5 F4 A4 G4/1.5 F4/.5 G4 A4 F4/1.5 F4/.5 A4 C5 D5/3 D5 C5/1.5 A4/.5 A4 F4 G4/1.5 F4/.5 G4 A4 F4/1.5 D4/.5 D4 C4 F4/3'],
  ['yankee', 'Yankee Doodle', 'Traditionell', 1767, 'Folk', 'Englisch', 'schnell', 'fröhlich', 'Yankee Doodle went to town a-riding on a pony', 160,
    'C4 C4 D4 E4 C4 E4 D4 G3 C4 C4 D4 E4 C4/2 B3/2 C4 C4 D4 E4 F4 E4 D4 C4 B3 G3 A3 B3 C4/2 C4/2'],
  ['susanna', 'Oh! Susanna', 'Stephen Foster', 1848, 'Folk', 'Englisch', 'schnell', 'fröhlich', 'I come from Alabama with my banjo on my knee oh Susanna', 168,
    'C4/.5 D4/.5 E4 G4 G4/1.5 A4/.5 G4 E4 C4/1.5 D4/.5 E4 E4 D4 C4 D4/3 C4/.5 D4/.5 E4 G4 G4/1.5 A4/.5 G4 E4 C4/1.5 D4/.5 E4 E4 D4 D4 C4/3'],
  ['amazing', 'Amazing Grace', 'John Newton (Text), traditionell', 1835, 'Gospel', 'Englisch', 'langsam', 'feierlich ruhig', 'Amazing grace how sweet the sound that saved a wretch like me', 92,
    'D4 G4/2 B4/.5 G4/.5 B4/2 A4 G4/2 E4 D4/2 D4 G4/2 B4/.5 G4/.5 B4/2 A4 D5/4'],
  ['saints', 'When the Saints Go Marching In', 'Traditionell', 1896, 'Gospel', 'Englisch', 'schnell', 'fröhlich', 'Oh when the saints go marching in', 168,
    'C4 E4 F4 G4/4 r C4 E4 F4 G4/4 r C4 E4 F4 G4/2 E4/2 C4/2 E4/2 D4/4 E4 E4 D4 C4/3 E4/2 G4 G4 F4/4'],
  ['entertainer', 'The Entertainer', 'Scott Joplin', 1902, 'Jazz', 'Instrumental', 'mittel', 'fröhlich', null, 144,
    'D4/.5 D#4/.5 E4/.5 C5 E4/.5 C5 E4/.5 C5/2.5 C5/.5 D5/.5 D#5/.5 E5/.5 C5/.5 D5/.5 E5 B4/.5 D5 C5/2'],
]

export const DEMO_SONGS: DemoSong[] = rows.map(
  ([id, title, artist, year, genre, language, tempo, moods, lyrics, bpm, notation]) => ({
    id, title, artist, year, genre, language, tempo, moods: moods.split(' '), lyrics, bpm, notation,
    coverUrl: null, previewUrl: null,
  }),
)

/** Test-Eingaben: laufen durch dieselbe Analyse wie eine echte Aufnahme. */
export interface DemoClip {
  id: string
  title: string
  description: string
  voice: 'pfeifen' | 'summen' | 'rauschen'
  notation: string | null
  bpm: number
  transpose: number
  wobble: number
  seed: number
}

const from = (songId: string, voice: 'pfeifen' | 'summen', transpose: number, tempo: number, wobble: number, seed: number): DemoClip => {
  const song = DEMO_SONGS.find((s) => s.id === songId)!
  return {
    id: songId, title: song.title.replace(/ \(.*/, ''),
    description: `${voice === 'pfeifen' ? 'gepfiffen' : 'gesummt'}, ${wobble > 0.6 ? 'ziemlich schief' : 'leicht schief'}`,
    voice, notation: song.notation, bpm: song.bpm * tempo, transpose, wobble, seed,
  }
}

export const DEMO_CLIPS: DemoClip[] = [
  from('stille', 'summen', -10, 1.25, 0.5, 3),
  from('ode', 'pfeifen', 17, 0.95, 0.4, 5),
  from('korobeiniki', 'pfeifen', 9, 0.9, 0.6, 8),
  from('elise', 'summen', -14, 0.85, 0.5, 11),
  from('birthday', 'summen', -12, 1.1, 0.9, 13),
  from('entertainer', 'pfeifen', 15, 0.8, 0.5, 21),
  {
    id: 'erfunden', title: 'Erfundene Melodie', description: 'steht nicht im Katalog', voice: 'summen', bpm: 120, transpose: -8, wobble: 0.3, seed: 34,
    notation: 'C4 F#4 D4/.5 G#4 A4/.5 E4/1.5 A#4/.5 F4 C#5 B4/.5 F#4/1.5 G4 D#4/.5 C#4 A4 G#4/1.5 D5/.5 F4',
  },
  { id: 'rauschen', title: 'Nur Rauschen', description: 'testet die Fehlermeldung', voice: 'rauschen', bpm: 0, transpose: 0, wobble: 0, seed: 1, notation: null },
]

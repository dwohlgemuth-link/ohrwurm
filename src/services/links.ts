import type { SongMeta } from '../types'

export function listenLinks({ title, artist }: SongMeta) {
  const main = artist.replace(/\(.*?\)|, traditionell/gi, '').replace(/^Traditionell.*/i, '').trim()
  const q = encodeURIComponent(`${title.replace(/\(.*?\)/g, '').trim()} ${main}`.trim())
  return [
    { name: 'YouTube', url: `https://www.youtube.com/results?search_query=${q}` },
    { name: 'Spotify', url: `https://open.spotify.com/search/${q}` },
    { name: 'Apple Music', url: `https://music.apple.com/de/search?term=${q}` },
  ]
}

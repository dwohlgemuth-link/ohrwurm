import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioClip, Candidate, Hints, HistoryEntry, PitchTrack } from '../types'
import { AppError, toAppError } from '../errors'
import { ANALYSIS_RATE, assertUsable, decodeToMono, findHighlight, MAX_RECORD_SECONDS, MAX_UPLOAD_MB, trimClip } from '../audio/clip'
import { getAudioContext, playSamples, stopPlayback } from '../audio/context'
import { emptyLive, startMonitor, type LiveState } from '../audio/live'
import { isInAppBrowser, isMicBlocked } from '../audio/micAccess'
import { openRecording, type Recording } from '../audio/recorder'
import { trackPitch } from '../audio/pitch'
import { renderMelody, renderNoise } from '../audio/synth'
import type { DemoClip } from '../data/demoSongs'
import { CANDIDATE_FLOOR, defaultProvider, demoProvider, getProvider, type RecognitionProvider } from '../services/recognitionService'

export type Phase = 'idle' | 'asking' | 'listening' | 'preparing' | 'review' | 'analyzing' | 'done' | 'error'

export interface Review {
  clip: AudioClip
  track: PitchTrack
  start: number
  end: number
}

export interface SearchResult {
  id: string
  label: string
  providerId: string
  contour: (number | null)[]
  candidates: Candidate[]
}

/** Steuert den Ablauf Aufnahme → Zuschneiden → Analyse → Ergebnis. */
export function useSearchFlow(hints: Hints, onFinished: (entry: HistoryEntry) => void) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [review, setReview] = useState<Review | null>(null)
  const [result, setResult] = useState<SearchResult | null>(null)
  const [error, setError] = useState<AppError | null>(null)
  const [providerId, setProviderId] = useState(defaultProvider.id)
  const [elapsed, setElapsed] = useState(0)
  const [limit, setLimit] = useState(MAX_RECORD_SECONDS)
  const [isDemoInput, setIsDemoInput] = useState(false)
  const [micBlocked, setMicBlocked] = useState(false)
  const live = useRef<LiveState>(emptyLive())

  /** Räumt den laufenden Schritt auf; jeder neue Schritt bekommt ein eigenes Signal. */
  const job = useRef<{ abort: AbortController; cleanup: () => void; finish?: () => void } | null>(null)
  const latest = useRef({ hints, onFinished })
  latest.current = { hints, onFinished }

  const begin = useCallback(() => {
    job.current?.abort.abort()
    job.current?.cleanup()
    stopPlayback()
    const next: NonNullable<typeof job.current> = { abort: new AbortController(), cleanup: () => {} }
    job.current = next
    setError(null)
    return next
  }, [])

  useEffect(() => () => {
    job.current?.abort.abort()
    job.current?.cleanup()
    stopPlayback()
  }, [])

  useEffect(() => void isMicBlocked().then(setMicBlocked), [])

  const fail = useCallback((err: unknown, signal: AbortSignal) => {
    if (signal.aborted) return
    setError(toAppError(err))
    setPhase('error')
  }, [])

  const showReview = useCallback(async (clip: AudioClip, signal: AbortSignal) => {
    const duration = clip.samples.length / clip.sampleRate
    const track = await trackPitch(clip.samples, clip.sampleRate, { hop: Math.max(0.02, duration / 3000), signal })
    signal.throwIfAborted()
    setReview({ clip, track, ...findHighlight(track, duration) })
    setPhase('review')
  }, [])

  const analyze = useCallback(async (clip: AudioClip, provider: RecognitionProvider) => {
    const { signal } = begin().abort
    setPhase('analyzing')
    setResult(null)
    try {
      const track = await trackPitch(clip.samples, clip.sampleRate, { signal })
      assertUsable(clip, track)
      const found = await provider.recognize({ clip, track, hints: latest.current.hints }, signal)
      signal.throwIfAborted()
      const step = Math.max(1, Math.ceil(track.midi.length / 160))
      const next: SearchResult = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        label: clip.label,
        providerId: provider.id,
        contour: track.midi.filter((_, i) => i % step === 0).map((m) => (m === null ? null : Math.round(m * 100) / 100)),
        candidates: found.filter((c) => c.melodyScore >= CANDIDATE_FLOOR).sort((a, b) => b.melodyScore - a.melodyScore).slice(0, 12),
      }
      setResult(next)
      setPhase('done')
      latest.current.onFinished({ ...next, createdAt: Date.now(), source: clip.source, hints: latest.current.hints, starred: false })
    } catch (err) {
      fail(err, signal)
    }
  }, [begin, fail])

  /** Zeitanzeige und automatisches Ende */
  const runClock = (seconds: number, onTimeout?: () => void) => {
    const startedAt = performance.now()
    setElapsed(0)
    setLimit(seconds)
    const timer = setInterval(() => {
      const now = (performance.now() - startedAt) / 1000
      setElapsed(Math.min(seconds, now))
      if (now >= seconds) onTimeout?.()
    }, 100)
    return () => clearInterval(timer)
  }

  const startRecording = useCallback(async () => {
    const current = begin()
    const { signal } = current.abort
    live.current = emptyLive()
    setResult(null)
    setReview(null)
    setIsDemoInput(false)
    const monitor = startMonitor(live.current)
    current.cleanup = monitor.stop
    setPhase('asking')
    const askedAt = performance.now()
    try {
      const recording: Recording = await openRecording(monitor.node)
      if (signal.aborted) return recording.cancel()
      live.current.points.length = 0
      setMicBlocked(false)
      setPhase('listening')
      let finished = false
      const finish = async () => {
        if (finished) return
        finished = true
        stopClock()
        setPhase('preparing')
        try {
          const data = await recording.finish()
          monitor.stop()
          const samples = await decodeToMono(data, getAudioContext())
          signal.throwIfAborted()
          await showReview({ samples, sampleRate: ANALYSIS_RATE, source: 'mic', label: 'Aufnahme' }, signal)
        } catch (err) {
          fail(err, signal)
        }
      }
      const stopClock = runClock(MAX_RECORD_SECONDS, () => void finish())
      current.finish = () => void finish()
      recording.onInterrupted(() => void finish())
      const onHide = () => document.hidden && void finish() // Safari schaltet das Mikrofon im Hintergrund stumm
      document.addEventListener('visibilitychange', onHide)
      current.cleanup = () => {
        document.removeEventListener('visibilitychange', onHide)
        stopClock()
        monitor.stop()
        if (!finished) recording.cancel()
      }
    } catch (err) {
      monitor.stop()
      if (signal.aborted) return
      const failure = toAppError(err)
      if (!failure.code.startsWith('mic_')) return fail(failure, signal)
      // Ohne sichtbare Nachfrage sofort abgelehnt heißt meist: Die umgebende App lässt es nicht zu
      const instant = performance.now() - askedAt < 400
      const blocked = failure.code === 'mic_unsupported' || (failure.code === 'mic_denied' && (instant || isInAppBrowser() || (await isMicBlocked())))
      if (blocked) setMicBlocked(true)
      fail(blocked ? new AppError('mic_blocked') : failure, signal)
    }
  }, [begin, fail, showReview])

  const loadFile = useCallback(async (file: File) => {
    const { signal } = begin().abort
    setResult(null)
    setReview(null)
    setIsDemoInput(false)
    setPhase('preparing')
    try {
      if (/^(image|text)\/|pdf|zip/.test(file.type)) // iOS meldet Audiotypen uneinheitlich, also nur Eindeutiges ablehnen
        throw new AppError('not_audio')
      if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new AppError('file_too_big')
      const samples = await decodeToMono(await file.arrayBuffer(), getAudioContext())
      signal.throwIfAborted()
      await showReview({ samples, sampleRate: ANALYSIS_RATE, source: 'upload', label: file.name }, signal)
    } catch (err) {
      fail(err, signal)
    }
  }, [begin, fail, showReview])

  /** Spielt eine Test-Melodie hörbar ab, misst live mit und analysiert sie dann wie eine Aufnahme. */
  const playDemo = useCallback((demo: DemoClip) => {
    const current = begin()
    setResult(null)
    setReview(null)
    setIsDemoInput(true)
    const samples = demo.voice === 'rauschen' || demo.notation === null
      ? renderNoise()
      : renderMelody(demo.notation, { voice: demo.voice, bpm: demo.bpm, transpose: demo.transpose, wobble: demo.wobble, seed: demo.seed, noise: 0.015, maxSeconds: 9 })
    const clip: AudioClip = { samples, sampleRate: ANALYSIS_RATE, source: 'demo', label: `Demo: ${demo.title}` }
    live.current = emptyLive()
    const monitor = startMonitor(live.current)
    const seconds = samples.length / ANALYSIS_RATE
    const stopClock = runClock(seconds)
    // Falls der Browser keinen Ton startet (und nie "fertig" meldet), trotzdem weitermachen
    const fallback = setTimeout(() => current.finish?.(), (seconds + 1.5) * 1000)
    current.cleanup = () => {
      stopClock()
      clearTimeout(fallback)
      monitor.stop()
    }
    const finish = () => {
      if (!current.abort.signal.aborted) void analyze(clip, demoProvider)
    }
    current.finish = finish
    setPhase('listening')
    playSamples(samples, ANALYSIS_RATE, finish, monitor.node)
  }, [analyze, begin])

  const recognize = useCallback((provider = getProvider(providerId)) => {
    if (review) void analyze(trimClip(review.clip, review.start, review.end), provider)
  }, [analyze, providerId, review])

  const reset = useCallback(() => {
    begin()
    setReview(null)
    setResult(null)
    setPhase('idle')
  }, [begin])

  return {
    phase, review, result, error, elapsed, limit, live, isDemoInput, micBlocked, providerId, setProviderId,
    startRecording, loadFile, playDemo, recognize, reset,
    stopListening: () => job.current?.finish?.(),
    setTrim: (start: number, end: number) => setReview((r) => r && { ...r, start, end }),
    suggestTrim: () => setReview((r) => r && { ...r, ...findHighlight(r.track, r.clip.samples.length / r.clip.sampleRate) }),
    backToReview: () => {
      if (!review) return reset()
      begin()
      setPhase('review')
    },
    openResult: (r: SearchResult) => {
      begin()
      setReview(null)
      setResult(r)
      setPhase('done')
    },
  }
}

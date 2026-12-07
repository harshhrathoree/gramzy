'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { RoundAudio } from './game/audio'
import type { SoundCue } from './game/audio'
import { MATCH_DURATION_MS, RESULT_TRANSITION_MS } from './game/config'
import { WORDS } from './game/dictionary'
import { advanceMatch, beginCountdown, editTiles, IDLE, prepareMatch, remainingTime, submitTiles } from './game/match'
import type { Match } from './game/match'
import { generateRack } from './game/rack'

const SOUND_KEY = 'gramzy.sound'
const BEST_KEY = 'gramzy.practice-best'

function readPreference(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function writePreference(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Practice also works with storage disabled. */ }
}

function readBest() {
  const value = Number(readPreference(BEST_KEY))
  return Number.isSafeInteger(value) && value > 0 ? value : 0
}

export function usePractice(rememberPositions: () => void) {
  const [match, setMatch] = useState<Match>(IDLE)
  const current = useRef<Match>(IDLE)
  const [seconds, setSeconds] = useState(MATCH_DURATION_MS / 1000)
  const [countdown, setCountdown] = useState(0)
  const countdownCue = useRef(0)
  const finalCue = useRef(0)
  const [showResult, setShowResult] = useState(false)
  const [best, setBest] = useState(0)
  const [newBest, setNewBest] = useState(false)
  const [muted, setMuted] = useState(false)
  const audio = useRef<RoundAudio | null>(null)

  function update(next: Match) {
    const previous = current.current
    if (next === previous) return
    current.current = next
    setMatch(next)
    if (next.phase === 'finished' && previous.phase !== 'finished') {
      audio.current?.play('expired')
      const previousBest = readBest()
      const record = Math.max(previousBest, next.result.score)
      if (record > previousBest) writePreference(BEST_KEY, String(record))
      setBest(record)
      setNewBest(record > previousBest)
    } else if (next.phase === 'playing' && previous.phase === 'countdown') {
      audio.current?.play('start')
    }
  }

  function prepare() {
    const previous = current.current
    const seed = new Uint32Array(1)
    crypto.getRandomValues(seed)
    const rack = generateRack(seed[0] ?? 0, previous.phase === 'finished' ? previous.signature : undefined)
    update(prepareMatch(previous, `practice-${Date.now()}-${seed[0]}`, rack))
    setShowResult(false)
    setSeconds(MATCH_DURATION_MS / 1000)
    setCountdown(0)
    finalCue.current = 0
  }

  const initialize = useEffectEvent(() => {
    const storedMute = readPreference(SOUND_KEY) === 'off'
    audio.current = new RoundAudio()
    audio.current.setMuted(storedMute)
    setMuted(storedMute)
    setBest(readBest())
    if (current.current.phase === 'idle') prepare()
  })

  useEffect(() => {
    const frame = requestAnimationFrame(() => initialize())
    return () => {
      cancelAnimationFrame(frame)
      audio.current?.close()
      audio.current = null
    }
  }, [])

  const tick = useEffectEvent(() => {
    const now = Date.now()
    const next = advanceMatch(current.current, now)
    update(next)
    const secondsLeft = Math.ceil(remainingTime(next, now) / 1000)
    setSeconds(secondsLeft)
    if (next.phase === 'playing' && secondsLeft <= 3 && secondsLeft !== finalCue.current) {
      finalCue.current = secondsLeft
      audio.current?.play('final')
    }
    if (next.phase === 'countdown') {
      const step = Math.ceil((next.startsAt - now) / 1000)
      if (step !== countdownCue.current) {
        countdownCue.current = step
        setCountdown(step)
        audio.current?.play('countdown')
      }
    }
    if (next.phase === 'finished' && now >= next.deadline + RESULT_TRANSITION_MS) setShowResult(true)
  })

  const timing = match.phase === 'countdown' || match.phase === 'playing' || (match.phase === 'finished' && !showResult)
  useEffect(() => {
    if (!timing) return
    const refreshClock = () => tick()
    const interval = window.setInterval(refreshClock, 80)
    document.addEventListener('visibilitychange', refreshClock)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refreshClock)
    }
  }, [timing])

  function start() {
    const next = beginCountdown(current.current, Date.now())
    if (next.phase !== 'countdown' || next === current.current) return
    const step = Math.ceil((next.startsAt - Date.now()) / 1000)
    countdownCue.current = step
    setCountdown(step)
    audio.current?.play('countdown', true)
    update(next)
  }

  function edit(action: 'clear' | 'shuffle' | number) {
    const before = current.current
    const next = editTiles(before, Date.now(), action)
    if (next.phase === 'playing' && next !== before) {
      rememberPositions()
      const cue = action === 'shuffle' ? 'shuffle'
        : action === 'clear' || !next.selected.includes(action) ? 'remove' : 'select'
      audio.current?.play(cue, true)
    }
    update(next)
    return next !== before && next.phase === 'playing'
  }

  function submit() {
    const before = current.current
    const outcome = submitTiles(before, before.phase === 'idle' ? [] : before.selected, Date.now(), WORDS)
    const { kind } = outcome.validation
    if (kind === 'accepted') rememberPositions()
    const cue: SoundCue | undefined = kind === 'accepted' || kind === 'invalid' || kind === 'duplicate' ? kind : undefined
    if (cue) audio.current?.play(cue, true)
    update(outcome.match)
    return outcome.validation
  }

  function toggleSound() {
    const next = !muted
    setMuted(next)
    writePreference(SOUND_KEY, next ? 'off' : 'on')
    audio.current?.setMuted(next)
    if (!next) void audio.current?.unlock()?.catch(() => {})
  }

  return { match, seconds, countdown, showResult, best, newBest, muted, start, prepare, edit, submit, toggleSound }
}

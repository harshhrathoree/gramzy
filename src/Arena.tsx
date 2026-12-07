'use client'

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Shuffle, Volume2, VolumeX } from 'lucide-react'
import Link from 'next/link'
import { MATCH_DURATION_MS, MIN_WORD_LENGTH, POINTS, TILE_COUNT } from './game/config'
import { DEMO_WORDS, RIVAL_ACTIVITY_SECONDS, TILES, shuffleAvailable, toWord } from './game/demo'
import type { TileId } from './game/demo'

const initialRack = TILES.map(({ id }) => id)
const secondsInMs = 1000

export function Arena() {
  const [round, setRound] = useState(0)
  const [muted, setMuted] = useState(false)

  return (
    <Round
      key={round}
      muted={muted}
      onToggleSound={() => setMuted((value) => !value)}
      onReplay={() => setRound((value) => value + 1)}
    />
  )
}

function Round({ muted, onToggleSound, onReplay }: {
  muted: boolean
  onToggleSound: () => void
  onReplay: () => void
}) {
  const deadline = useRef(0)
  const [remaining, setRemaining] = useState(MATCH_DURATION_MS)
  const [rack, setRack] = useState<TileId[]>(initialRack)
  const [selected, setSelected] = useState<TileId[]>([])
  const [accepted, setAccepted] = useState<string[]>([])
  const [feedback, setFeedback] = useState('')
  const board = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, DOMRect>())
  const audio = useRef<AudioContext | null>(null)

  const finished = remaining === 0
  const canSubmit = selected.length >= MIN_WORD_LENGTH
  const seconds = Math.ceil(remaining / secondsInMs)
  const displayTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const score = accepted.reduce((total, word) => total + (POINTS[word.length] ?? 0), 0)
  const elapsed = (MATCH_DURATION_MS - remaining) / secondsInMs
  const rivalActive = !finished && RIVAL_ACTIVITY_SECONDS.some((at) => elapsed >= at && elapsed < at + 2.4)

  useEffect(() => {
    deadline.current = performance.now() + MATCH_DURATION_MS
    const interval = window.setInterval(() => {
      const timeLeft = Math.max(0, deadline.current - performance.now())
      setRemaining(timeLeft)
      if (!timeLeft) window.clearInterval(interval)
    }, 100)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => () => {
    if (audio.current) void audio.current.close().catch(() => {})
  }, [])

  // Keep each button mounted. Animate from its previous visual position after the grid moves it.
  function rememberPositions() {
    positions.current.clear()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const tile of board.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? []) {
      const id = tile.dataset.tile
      if (id) positions.current.set(id, tile.getBoundingClientRect())
    }
  }

  useLayoutEffect(() => {
    if (!positions.current.size) return
    for (const tile of board.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? []) {
      const before = positions.current.get(tile.dataset.tile ?? '')
      if (!before) continue
      for (const animation of tile.getAnimations()) animation.cancel()
      const after = tile.getBoundingClientRect()
      const x = before.left - after.left
      const y = before.top - after.top
      if (x || y) {
        const animation = tile.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 180, easing: 'cubic-bezier(.2,.75,.28,1)' },
        )
        // A moving tile sits above the inactive sockets throughout its travel.
        animation.onfinish = () => tile.classList.remove('moving')
        tile.classList.add('moving')
      } else {
        tile.classList.remove('moving')
      }
    }
    positions.current.clear()
  }, [rack, selected])

  function toggleTile(id: TileId) {
    if (performance.now() >= deadline.current) return
    rememberPositions()
    setSelected((current) => current.includes(id) ? current.filter((tile) => tile !== id) : [...current, id])
    setFeedback('')
  }

  function clear() {
    if (performance.now() >= deadline.current || selected.length === 0) return
    rememberPositions()
    setSelected([])
    setFeedback('')
  }

  function shuffle() {
    if (performance.now() >= deadline.current) return
    const nextRack = shuffleAvailable(rack, selected)
    if (nextRack === rack) return
    rememberPositions()
    setRack(nextRack)
  }

  async function playAcceptance() {
    if (muted || !('AudioContext' in window)) return
    try {
      const context = audio.current ?? new AudioContext()
      audio.current = context
      if (context.state === 'suspended') await context.resume()
      const now = context.currentTime
      for (const [frequency, delay] of [[523, 0], [659, 0.065]] as const) {
        const note = context.createOscillator()
        const gain = context.createGain()
        const start = now + delay
        note.frequency.value = frequency
        note.type = 'sine'
        gain.gain.setValueAtTime(0.001, start)
        gain.gain.exponentialRampToValueAtTime(0.075, start + 0.012)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.17)
        note.connect(gain).connect(context.destination)
        note.start(start)
        note.stop(start + 0.18)
      }
    } catch {
      // The visible confirmation works even when audio playback is unavailable.
    }
  }

  function submit() {
    if (performance.now() >= deadline.current) return
    const word = toWord(selected)
    const points = POINTS[word.length]
    if (!canSubmit || !points) return
    if (accepted.includes(word)) {
      setFeedback('You already played that word.')
      return
    }
    if (!DEMO_WORDS.has(word)) {
      setFeedback('That word is outside the demo list.')
      return
    }
    rememberPositions()
    setAccepted((current) => [...current, word])
    setSelected([])
    setFeedback(`+ ${points.toLocaleString('en-US')} · ${word}`)
    void playAcceptance()
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return

    if (event.key === 'Enter') {
      // Preserve native activation for navigation and controls. On a tile, Space always toggles it.
      if (event.target instanceof Element && event.target.closest('button:not([data-tile]), a')) return
      if (!finished && canSubmit) {
        event.preventDefault()
        submit()
      }
    } else if (event.key === '[' && !finished) {
      event.preventDefault()
      shuffle()
    } else if (event.key === 'Escape') {
      clear()
    } else if (event.key === 'Backspace') {
      const last = selected.at(-1)
      if (last && !finished) {
        event.preventDefault()
        toggleTile(last)
      }
    } else if (/^[a-z]$/i.test(event.key)) {
      const tile = rack.find((id) => !selected.includes(id) && toWord([id]) === event.key.toUpperCase())
      if (tile) toggleTile(tile)
    }
  })

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      onKey(event)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <main className="arena mx-auto w-full">
      <header className="arena-header">
        <div className="brand-line">
          <h1><Link className="wordmark brand-link" href="/" aria-label="Gramzy home">Gramzy</Link></h1>
          <span className="demo-label">Local demo</span>
          <button className="control" type="button" onClick={onToggleSound} aria-label="Sound" aria-pressed={!muted}>
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            <span>{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </div>
        <div className="clock-line">
          <button className="control shuffle" type="button" onClick={shuffle} disabled={finished || rack.length - selected.length < 2} aria-keyshortcuts="[" title="Shuffle ([)">
            <Shuffle size={16} aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <time className="timer tabular-nums" role="timer" aria-label={`${seconds} seconds remaining`} dateTime={`PT${seconds}S`}>{displayTime}</time>
          <span className="time-track" aria-hidden="true"><span style={{ width: `${remaining / MATCH_DURATION_MS * 100}%` }} /></span>
        </div>
        <div className="rival-line" role="status">
          {rivalActive ? <span className="rival-notice">Rival found a word!</span> : null}
        </div>
      </header>

      <section className="score-area" aria-label="Your score">
        <div className="score-panel">
          <span>{finished ? 'Final score' : 'Your score'}</span>
          <strong className="score-value tabular-nums">{score.toLocaleString('en-US')}</strong>
          <span>{accepted.length} {accepted.length === 1 ? 'word' : 'words'}</span>
        </div>
      </section>

      <section className="play-area" aria-label="Word construction">
        <div className="feedback-line">
          <p role="status">{finished ? 'Time’s up.' : feedback}</p>
          <button className="control clear" type="button" onClick={clear} disabled={finished || !selected.length}>Clear</button>
        </div>
        <button className="action submit" type="button" onClick={finished ? onReplay : submit} disabled={!finished && !canSubmit}>
          {finished ? 'PLAY AGAIN' : 'ENTER WORD'}
        </button>
        <div className="tile-board" style={{ gridTemplateColumns: `repeat(${TILE_COUNT}, minmax(0, 1fr))` }} ref={board} role="group" aria-label="Construction row above letter rack">
          {Array.from({ length: TILE_COUNT * 2 }, (_, position) => (
            <span
              key={position}
              className="socket"
              style={{ gridRow: Math.floor(position / TILE_COUNT) + 1, gridColumn: position % TILE_COUNT + 1 }}
              aria-hidden="true"
            />
          ))}
          {TILES.map(({ id, letter }) => {
            const slot = selected.indexOf(id)
            const inWord = slot !== -1
            const position = inWord ? slot : rack.indexOf(id)
            return (
              <button
                key={id}
                data-tile={id}
                type="button"
                className="tile"
                style={{ gridRow: inWord ? 1 : 2, gridColumn: position + 1 }}
                aria-label={`${inWord ? 'Return' : 'Select'} ${letter}, ${inWord ? 'slot' : 'rack position'} ${position + 1}`}
                disabled={finished}
                onClick={() => toggleTile(id)}
              >
                {letter}
              </button>
            )
          })}
        </div>
      </section>
    </main>
  )
}

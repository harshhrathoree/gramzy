'use client'

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Shuffle, Volume2, VolumeX } from 'lucide-react'
import Link from 'next/link'
import { MATCH_DURATION_MS, MIN_WORD_LENGTH, TILE_COUNT, URGENCY_MS } from './game/config'
import { roundScore } from './game/match'
import { useGuestRound } from './useGuestRound'
import type { Validation } from './game/validation'
import { MatchLobby } from './MatchLobby'
import { CompetitiveResult } from './CompetitiveResult'
import { COMPUTER } from './game/matchmaking'

const EMPTY = [] as const

export function Arena() {
  const board = useRef<HTMLDivElement>(null)
  const scoreValue = useRef<HTMLElement>(null)
  const positions = useRef(new Map<string, DOMRect>())
  const [feedback, setFeedback] = useState('')
  const guest = useGuestRound(rememberPositions, showValidation)
  const {
    match, seconds: clockSeconds, countdown, showResult, muted, edit, submit, toggleSound,
    queue, activity, rivalResult, search, cancel, replay, returnToLobby, opponent,
  } = guest
  const inLobby = match.phase === 'idle' || guest.intro

  const tiles = match.phase === 'idle' ? EMPTY : match.tiles
  const selected = match.phase === 'idle' ? EMPTY : match.selected
  const playing = match.phase === 'playing'
  const finished = match.phase === 'finished'
  const seconds = finished ? 0 : clockSeconds
  const canSubmit = playing && selected.length >= MIN_WORD_LENGTH && guest.connected && !guest.pending
  const score = match.phase === 'idle' ? 0 : roundScore(match.accepted)
  const count = match.phase === 'idle' ? 0 : match.accepted.size
  const urgent = playing && seconds * 1000 <= URGENCY_MS
  const displayTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const scoreLabel = finished ? 'Time’s up!' : 'Your score'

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
  }, [tiles, selected])

  function changeTiles(action: 'clear' | 'shuffle' | number) {
    if (edit(action)) setFeedback('')
  }

  function showValidation(result: Validation) {
    switch (result.kind) {
      case 'accepted':
        setFeedback(`+ ${result.points.toLocaleString('en-US')} · ${result.word}`)
        animateFeedback(scoreValue.current, [{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }])
        break
      case 'duplicate':
        setFeedback('Already found.')
        break
      case 'invalid':
      case 'letters':
        setFeedback('Word not found.')
        animateFeedback(board.current, [
          { boxShadow: '0 0 0 2px var(--color-urgent)' },
          { boxShadow: '0 0 0 2px transparent' },
        ])
        break
    }
  }

  function animateFeedback(element: HTMLElement | null, frames: Keyframe[]) {
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const animation of element.getAnimations()) animation.cancel()
    element.animate(frames, { duration: 220, easing: 'ease-out' })
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return

    if (event.key === 'Enter') {
      if (event.target instanceof Element && event.target.closest('button:not([data-tile]), a')) return
      if (canSubmit) {
        event.preventDefault()
        submit()
      }
    } else if (event.key === '[' && playing) {
      event.preventDefault()
      changeTiles('shuffle')
    } else if (event.key === 'Escape') {
      changeTiles('clear')
    } else if (event.key === 'Backspace') {
      const last = selected.at(-1)
      if (last !== undefined && playing) {
        event.preventDefault()
        changeTiles(last)
      }
    } else if (playing && /^[a-z]$/i.test(event.key)) {
      const tile = tiles.find(({ id, letter }) => !selected.includes(id) && letter === event.key.toUpperCase())
      if (tile) changeTiles(tile.id)
    }
  })

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <main className="arena mx-auto w-full">
      <header className="arena-header">
        <div className="brand-line">
          <h1><Link className="wordmark brand-link" href="/" aria-label="Gramzy home">Gramzy</Link></h1>
          <span className="demo-label">Online match</span>
          <button className="control" type="button" onClick={toggleSound} aria-label="Sound" aria-pressed={!muted}>
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            <span>{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </div>
        {!inLobby ? <><div className="clock-line">
          <button className="control shuffle" type="button" onClick={() => changeTiles('shuffle')} disabled={!playing || tiles.length - selected.length < 2} aria-keyshortcuts="[" title="Shuffle ([)">
            <Shuffle size={16} aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <time className={`timer tabular-nums${urgent ? ' timer-urgent' : ''}`} role="timer" aria-label={`${seconds} seconds remaining`} dateTime={`PT${seconds}S`}>{displayTime}</time>
          <span className={`time-track${urgent ? ' time-track-urgent' : ''}`} aria-hidden="true"><span style={{ width: `${seconds * 1000 / MATCH_DURATION_MS * 100}%` }} /></span>
        </div>
        <div className="rival-line">
          {!finished && opponent ? <span className="rival-name">{opponent.kind === 'computer' ? `${opponent.name} · Computer` : opponent.name}</span> : null}
          <span className="rival-status" role="status">{playing && activity ? <span>Rival found a word!</span> : null}</span>
        </div></> : null}
      </header>

      {inLobby ? (
        <MatchLobby
          queue={queue} connected={guest.connected} connectionLabel={guest.connectionLabel}
          onSearch={() => { setFeedback(''); search() }} onCancel={cancel}
        />
      ) : match.phase === 'finished' && showResult && rivalResult ? (
        <CompetitiveResult
          key={match.id}
          player={match}
          rival={rivalResult.match}
          outcome={rivalResult.outcome}
          opponent={opponent ?? COMPUTER}
          onReplay={() => { setFeedback(''); replay() }}
          onLobby={returnToLobby}
        />
      ) : (
        <>
          <section className="score-area" aria-label="Your score">
            <div className="score-panel">
              <span>{match.phase === 'countdown' ? 'Get ready' : scoreLabel}</span>
              <strong className="score-value tabular-nums" ref={scoreValue}>{match.phase === 'countdown' ? countdown : score.toLocaleString('en-US')}</strong>
              <span>{count} {count === 1 ? 'word' : 'words'}</span>
            </div>
          </section>

          <section className="play-area" aria-label="Word construction">
            <div className="feedback-line">
              <p role="status">{finished ? 'Time’s up!' : !guest.connected ? guest.connectionLabel : match.phase === 'countdown' ? 'Round starting…' : feedback}</p>
              <button className="control clear" type="button" onClick={() => changeTiles('clear')} disabled={!playing || !selected.length}>Clear</button>
            </div>
            <button
              className="action submit"
              type="button"
              onClick={submit}
              disabled={!canSubmit}
            >
              Enter word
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
              {playing || finished ? [...tiles].sort((a, b) => a.id - b.id).map(({ id, letter }) => {
                const slot = selected.indexOf(id)
                const inWord = slot !== -1
                const position = inWord ? slot : tiles.findIndex((tile) => tile.id === id)
                return (
                  <button
                    key={id}
                    data-tile={id}
                    type="button"
                    className="tile"
                    style={{ gridRow: inWord ? 1 : 2, gridColumn: position + 1 }}
                    aria-label={`${inWord ? 'Return' : 'Select'} ${letter}, ${inWord ? 'slot' : 'rack position'} ${position + 1}`}
                    disabled={!playing}
                    onClick={() => changeTiles(id)}
                  >
                    {letter}
                  </button>
                )
              }) : null}
            </div>
          </section>
        </>
      )}
    </main>
  )
}

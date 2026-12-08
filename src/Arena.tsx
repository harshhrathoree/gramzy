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
import { FriendLobby, FriendResults } from './FriendRoom'
import { COMPUTER } from './game/matchmaking'

const EMPTY = [] as const

export function Arena({ friends = false }: { friends?: boolean }) {
  const board = useRef<HTMLDivElement>(null)
  const scoreValue = useRef<HTMLElement>(null)
  const positions = useRef(new Map<HTMLElement, DOMRect>())
  const [feedback, setFeedback] = useState<{ id: number; text: string; rejected: boolean } | null>(null)
  const guest = useGuestRound(rememberPositions, showValidation, friends)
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

  // Move the tile faces while their buttons remain tappable at their new grid positions.
  function rememberPositions() {
    positions.current.clear()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const face of board.current?.querySelectorAll<HTMLElement>('.tile-face') ?? []) {
      positions.current.set(face, face.getBoundingClientRect())
    }
  }

  useLayoutEffect(() => {
    if (!positions.current.size) return
    // Batch cancellations, then measurements, then animations to avoid repeated layout work.
    for (const face of positions.current.keys()) {
      for (const animation of face.getAnimations()) animation.cancel()
    }
    const moves = [...positions.current].map(([face, before]) => {
      const after = face.getBoundingClientRect()
      return { face, x: before.left - after.left, y: before.top - after.top }
    })
    for (const { face, x, y } of moves) {
      const tile = face.parentElement
      if (x || y) {
        const animation = face.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 115, easing: 'cubic-bezier(.2,.75,.28,1)' },
        )
        animation.onfinish = () => tile?.classList.remove('moving')
        tile?.classList.add('moving')
      } else {
        tile?.classList.remove('moving')
      }
    }
    positions.current.clear()
  }, [tiles, selected])

  function changeTiles(action: 'clear' | 'shuffle' | number) {
    edit(action)
  }

  function showValidation(result: Validation) {
    if (result.kind === 'expired' || result.kind === 'inactive') return
    const text = result.kind === 'accepted' ? `+ ${result.points.toLocaleString('en-US')} · ${result.word}`
      : result.kind === 'duplicate' ? 'Already found.' : 'Not in vocabulary'
    setFeedback((previous) => ({ id: (previous?.id ?? 0) + 1, text, rejected: result.kind !== 'accepted' }))
    const score = scoreValue.current
    if (result.kind === 'accepted' && score && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const animation of score.getAnimations()) animation.cancel()
      score.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 140, easing: 'ease-out' })
    }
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
          <h1><Link className="wordmark brand-link" href={match.phase === 'playing' || match.phase === 'countdown' ? '/?home=1' : '/'} aria-label="Gramzy home">Gramzy</Link></h1>
          <button className="control" type="button" onClick={toggleSound} aria-label="Sound" aria-pressed={!muted}>
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            <span>{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </div>
        {!inLobby ? <><div className="clock-line">
          <time className={`timer tabular-nums${urgent ? ' timer-urgent' : ''}`} role="timer" aria-label={`${seconds} seconds remaining`} dateTime={`PT${seconds}S`}>{displayTime}</time>
          <span className={`time-track${urgent ? ' time-track-urgent' : ''}`} aria-hidden="true"><span style={{ width: `${seconds * 1000 / MATCH_DURATION_MS * 100}%` }} /></span>
        </div>
        <div className="rival-line">
          {!finished && guest.friendCount ? <span className="rival-name">{guest.friendCount} players · Friend match</span> : null}
          {!finished && opponent ? <span className="rival-name">{opponent.kind === 'computer' ? `${opponent.name} · Computer` : opponent.name}</span> : null}
          <span className="rival-status" role="status">{playing && activity ? <span>Rival found a word!</span> : null}</span>
        </div></> : null}
      </header>

      {inLobby ? (
        friends ? <FriendLobby room={guest.friendId} lobby={guest.friendLobby} error={guest.friendError}
          connected={guest.connected} connectionLabel={guest.connectionLabel}
          playerName={guest.playerName} onChangeName={guest.changeName} onStart={guest.startFriends} /> :
        <MatchLobby
          queue={queue} connected={guest.connected} connectionLabel={guest.connectionLabel}
          onSearch={() => { setFeedback(null); search() }} onCancel={cancel}
        />
      ) : match.phase === 'finished' && showResult && guest.friendStandings ? (
        <FriendResults standings={guest.friendStandings} />
      ) : match.phase === 'finished' && showResult && rivalResult ? (
        <CompetitiveResult
          key={match.id}
          player={match}
          rival={rivalResult.match}
          outcome={rivalResult.outcome}
          opponent={opponent ?? COMPUTER}
          onReplay={() => { setFeedback(null); replay() }}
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
            <div className="word-feedback" role="status">
              {!guest.connected && !finished ? <span className="connection-note">{guest.connectionLabel}</span> : null}
              {playing && guest.connected && feedback ? (
                <span key={feedback.id} className={`word-toast${feedback.rejected ? ' word-toast-rejected' : ''}`}
                  onAnimationEnd={() => setFeedback((current) => current === feedback ? null : current)}>
                  {feedback.text}
                </span>
              ) : null}
            </div>
            <div className="rack-controls">
              <button className="control" type="button" onClick={() => changeTiles('shuffle')} disabled={!playing || tiles.length - selected.length < 2} aria-keyshortcuts="[" title="Shuffle ([)">
                <Shuffle size={16} aria-hidden="true" />
                Shuffle
              </button>
              <button className="control clear" type="button" onClick={() => changeTiles('clear')} disabled={!playing || !selected.length}>Clear</button>
            </div>
            <button
              className="action submit"
              type="button"
              onClick={submit}
              disabled={!canSubmit}
            >
              {playing && guest.pending ? 'Checking…' : 'Enter word'}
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
                    <span className="tile-face">{letter}</span>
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

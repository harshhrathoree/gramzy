'use client'

import Link from 'next/link'
import { useState } from 'react'
import { FRIEND_ROOM_CAPACITY } from './game/config'
import type { FriendStanding, ServerMessage } from './game/guest-protocol'

const roomErrors = {
  closed: 'This invite is invalid or has expired.',
  full: 'This room already has six players.',
  started: 'This round has already started.',
}

export function FriendLobby({
  room,
  lobby,
  error,
  connected,
  connectionLabel,
  playerName,
  onChangeName,
  onStart,
}: {
  room?: string
  lobby?: Extract<ServerMessage, { type: 'FRIEND_LOBBY' }>
  error?: Extract<ServerMessage, { type: 'FRIEND_ERROR' }>['reason']
  connected: boolean
  connectionLabel: string
  playerName: string
  onChangeName: (name: string) => void
  onStart: () => void
}) {
  const [copied, setCopied] = useState(false)
  const invite = lobby && room ? new URL(`/play/friends/?room=${encodeURIComponent(room)}`, location.origin).href : ''
  const count = lobby?.players.filter(player => player.connected).length ?? 0
  const isHost = lobby?.host ?? false

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
    }
  }

  const youPlayer = lobby?.players.find(p => p.you)
  const currentName = playerName || youPlayer?.player.name || ''

  return (
    <section className="match-lobby friend-room" aria-labelledby="friend-room-title">
      <div className="friend-room-header">
        <span className="friend-room-tag">ROOM</span>
        <h2 id="friend-room-title" className="friend-room-code">{room?.toUpperCase()}</h2>
      </div>

      {error ? (
        <div className="friend-error-panel" role="status">
          <p>{roomErrors[error]}</p>
          <Link className="action" href="/play/friends/">Create a new room</Link>
        </div>
      ) : lobby ? (
        <>
          <div className="friend-share-box">
            <input
              readOnly
              value={invite}
              aria-label="Invite link"
              onFocus={event => event.currentTarget.select()}
            />
            <button className="friend-copy-btn" type="button" onClick={copyInvite}>
              {copied ? 'COPIED!' : 'COPY LINK'}
            </button>
          </div>
          <p className="friend-share-hint">Send the link to up to five friends. Everyone plays the same letters.</p>

          <div className="friend-field-group">
            <label htmlFor="friend-name-input" className="friend-field-label">Your name</label>
            <input
              id="friend-name-input"
              className="friend-name-input"
              type="text"
              maxLength={24}
              value={currentName}
              placeholder="Enter your name"
              onChange={event => onChangeName(event.currentTarget.value)}
              autoComplete="nickname"
            />
          </div>

          <div className="friend-players-section">
            <div className="friend-players-header">
              <span>Players</span>
              <span className="friend-player-count">{count}/{FRIEND_ROOM_CAPACITY}</span>
            </div>
            <ul className="friend-players-list">
              {lobby.players.map(({ player, host, you, connected: isPlayerConnected }, index) => (
                <li key={index} className="friend-player-item">
                  <div className="friend-player-left">
                    <span className="friend-player-indicator" aria-hidden="true">{you ? '▶' : '•'}</span>
                    <span className="friend-player-name">{player.name}</span>
                  </div>
                  <div className="friend-badges">
                    {host ? <span className="friend-badge host">HOST</span> : null}
                    {you ? <span className="friend-badge you">YOU</span> : null}
                    {!isPlayerConnected ? <span className="friend-badge away">AWAY</span> : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="friend-action-area">
            {isHost ? (
              <>
                <button
                  className="action friend-start-btn"
                  type="button"
                  disabled={!connected || count < 2}
                  onClick={onStart}
                >
                  START
                </button>
                <p className="friend-lobby-hint" role="status">
                  {count < 2 ? 'Waiting for at least one more player…' : 'Ready to begin!'}
                </p>
              </>
            ) : (
              <div className="friend-waiting-status">
                <button className="action friend-start-btn" type="button" disabled>
                  START
                </button>
                <p className="friend-lobby-hint" role="status">Waiting for host to start…</p>
              </div>
            )}
            {!connected && connectionLabel ? <p className="connection-note" role="status">{connectionLabel}</p> : null}
          </div>
        </>
      ) : (
        <div className="search-status" role="status">
          <span className="search-spinner" aria-hidden="true" />
          <p>{connectionLabel || 'Opening room…'}</p>
        </div>
      )}

      <Link className="control friend-leave-link" href="/">Leave room</Link>
    </section>
  )
}

export function FriendResults({ standings }: { standings: FriendStanding[] }) {
  const ranked = [...standings].sort((a, b) => b.result.score - a.result.score)
  return (
    <section className="competitive-result friend-results" aria-labelledby="friend-results-title">
      <h2 id="friend-results-title">Final standings</h2>
      <ol className="friend-list friend-standings">
        {ranked.map(({ player, you, result, words }, index) => {
          const rank = ranked.findIndex(entry => entry.result.score === result.score) + 1
          return (
            <li key={index}>
              <details>
                <summary>
                  <span>{rank}. {player.name}{you ? ' (you)' : ''}</span>
                  <strong className="tabular-nums">{result.score.toLocaleString('en-US')}</strong>
                </summary>
                <p>{result.wordCount} {result.wordCount === 1 ? 'word' : 'words'}</p>
                {words.length ? <ul className="result-words">{words.map(({ word, points }) => (
                  <li key={word}><span>{word}</span><span>{points.toLocaleString('en-US')}</span></li>
                ))}</ul> : null}
              </details>
            </li>
          )
        })}
      </ol>
      <Link className="action result-replay" href="/">Back to home</Link>
    </section>
  )
}

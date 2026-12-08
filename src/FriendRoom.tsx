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

export function FriendLobby({ room, lobby, error, connected, connectionLabel, onStart }: {
  room?: string
  lobby?: Extract<ServerMessage, { type: 'FRIEND_LOBBY' }>
  error?: Extract<ServerMessage, { type: 'FRIEND_ERROR' }>['reason']
  connected: boolean
  connectionLabel: string
  onStart: () => void
}) {
  const [copyStatus, setCopyStatus] = useState('')
  const invite = lobby && room ? new URL(`/play/friends/?room=${encodeURIComponent(room)}`, location.origin).href : ''
  const count = lobby?.players.filter(player => player.connected).length ?? 0

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite)
      setCopyStatus('Invite copied.')
    } catch {
      setCopyStatus('Select and copy the link above.')
    }
  }

  return (
    <section className="match-lobby friend-room" aria-labelledby="friend-room-title">
      <h2 id="friend-room-title">Friend room</h2>
      {error ? <p role="status">{roomErrors[error]}</p> : lobby ? (
        <>
          <p aria-live="polite">{count} of {FRIEND_ROOM_CAPACITY} players connected</p>
          <ul className="friend-list">
            {lobby.players.map(({ player, host, you, connected }, index) => (
              <li key={index}>
                <span>{player.name}{you ? ' (you)' : ''}</span>
                <span>{host ? 'Host' : ''}{host && !connected ? ' · ' : ''}{connected ? '' : 'Away'}</span>
              </li>
            ))}
          </ul>
          <label className="friend-invite">
            Invite link
            <input readOnly value={invite} onFocus={event => event.currentTarget.select()} />
          </label>
          <button className="control friend-copy" type="button" onClick={copyInvite}>Copy invite link</button>
          <span className="friend-copy-status" role="status">{copyStatus}</span>
          {lobby.host ? (
            <>
              <button className="action" type="button" disabled={!connected || count < 2} onClick={onStart}>Start round</button>
              {count < 2 ? <p>Invite at least one friend to start.</p> : null}
            </>
          ) : <p>The host will start the round.</p>}
          {!connected && connectionLabel ? <p role="status">{connectionLabel}</p> : null}
        </>
      ) : (
        <div className="search-status" role="status">
          <span className="search-spinner" aria-hidden="true" />
          <p>{connectionLabel || 'Opening room…'}</p>
        </div>
      )}
      <Link className="control" href="/">Back to home</Link>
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

import Link from 'next/link'
import { PLAYER } from './game/matchmaking'
import type { Matchmaking } from './game/matchmaking'
import type { GuestIdentity } from './game/guest-protocol'

export function PlayerIdentity({ rival }: { rival?: GuestIdentity }) {
  const player = rival ?? PLAYER
  return (
    <div className="player-identity">
      <span className="player-avatar" aria-hidden="true">{player.initial}</span>
      <div>
        <strong>{player.name}</strong>
        {rival?.kind === 'computer' ? <span className="computer-caption">Computer</span> : null}
      </div>
    </div>
  )
}

export function MatchLobby({ queue, connected, connectionLabel, onSearch, onCancel }: {
  queue: Matchmaking
  connected: boolean
  connectionLabel: string
  onSearch: () => void
  onCancel: () => void
}) {
  return (
    <section className="match-lobby" aria-label="Online match lobby">
      {queue.phase === 'lobby' ? (
        <>
          <h2>Ready to play?</h2>
          <p>Same letters. Same sixty seconds.</p>
          <div className="lobby-actions">
            <button className="action" type="button" onClick={onSearch} disabled={!connected}>Find a Match</button>
            <Link className="action friends-action" href="/play/friends/" prefetch={false}>Play with Friends</Link>
          </div>
          {!connected && connectionLabel ? <p role="status">{connectionLabel}</p> : null}
        </>
      ) : queue.phase === 'searching' ? (
        <>
          <div className="search-status" role="status">
            <span className="search-spinner" aria-hidden="true" />
            <h2>Finding a rival</h2>
            {!connected && connectionLabel ? <p className="search-connection">{connectionLabel}</p> : null}
          </div>
          <button className="control cancel-search" type="button" onClick={onCancel}>Cancel search</button>
        </>
      ) : (
        <>
          <div role="status"><h2>Match found</h2></div>
          <div className="match-intro">
            <PlayerIdentity />
            <span>vs</span>
            <PlayerIdentity rival={queue.opponent} />
          </div>
        </>
      )}
    </section>
  )
}

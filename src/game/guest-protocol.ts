import type { Tile } from './rack'
import type { Validation } from './validation'
import type { Match } from './match'
import type { OpponentActivity } from './matchmaking'

export type GuestIdentity = { name: string; initial: string; kind: 'guest' | 'computer' }
type Accepted = Extract<Validation, { kind: 'accepted' }>
type Finished = Extract<Match, { phase: 'finished' }>
export type FriendStanding = { player: GuestIdentity; result: Finished['result']; words: Accepted[]; you: boolean }
type RoundSnapshot = {
  matchId: string; now: number; startsAt: number; deadline: number; tiles: readonly Tile[]
}

export type ClientMessage =
  | { type: 'HELLO'; token?: string; create?: boolean; name?: string }
  | { type: 'JOIN' | 'CANCEL' | 'LEAVE' | 'START_FRIEND_ROUND' }
  | { type: 'SET_NAME'; name: string }
  | { type: 'SUBMIT'; matchId: string; requestId: string; tiles: number[] }

export type ServerMessage =
  | { type: 'SESSION'; token: string }
  | { type: 'IDLE' }
  | { type: 'SEARCHING'; deadline: number; now: number }
  | { type: 'FRIEND_LOBBY'; host: boolean; remainingMs: number; players: { player: GuestIdentity; host: boolean; you: boolean; connected: boolean }[] }
  | { type: 'FRIEND_ERROR'; reason: 'closed' | 'full' | 'started' }
  | (RoundSnapshot & { type: 'MATCH'; words: Accepted[]; opponent: GuestIdentity })
  | (RoundSnapshot & { type: 'FRIEND_MATCH'; words: Accepted[]; friendCount: number })
  | { type: 'SUBMISSION'; matchId: string; requestId: string; validation: Validation }
  | OpponentActivity
  | (RoundSnapshot & {
    type: 'RESULT'; opponent: GuestIdentity; yours: Finished['result']; theirs: Finished['result'];
    yourWords: Accepted[]; theirWords: Accepted[];
  })
  | (RoundSnapshot & { type: 'FRIEND_RESULT'; standings: FriendStanding[] })

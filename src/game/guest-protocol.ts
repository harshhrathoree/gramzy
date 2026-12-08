import type { Tile } from './rack'
import type { Validation } from './validation'
import type { Match } from './match'
import type { OpponentActivity } from './matchmaking'

export type GuestIdentity = { name: string; initial: string; kind: 'guest' | 'computer' }
type Accepted = Extract<Validation, { kind: 'accepted' }>
type Finished = Extract<Match, { phase: 'finished' }>

export type ClientMessage =
  | { type: 'HELLO'; token?: string }
  | { type: 'JOIN' | 'CANCEL' | 'LEAVE' }
  | { type: 'SUBMIT'; matchId: string; requestId: string; tiles: number[] }

export type ServerMessage =
  | { type: 'SESSION'; token: string }
  | { type: 'IDLE' }
  | { type: 'SEARCHING'; deadline: number; now: number }
  | {
    type: 'MATCH'; matchId: string; now: number; startsAt: number; deadline: number;
    opponent: GuestIdentity; tiles: readonly Tile[]; words: Accepted[];
  }
  | { type: 'SUBMISSION'; matchId: string; requestId: string; validation: Validation }
  | OpponentActivity
  | {
    type: 'RESULT'; matchId: string; now: number; opponent: GuestIdentity; tiles: readonly Tile[];
    startsAt: number; deadline: number; yours: Finished['result']; theirs: Finished['result'];
    yourWords: Accepted[]; theirWords: Accepted[];
  }

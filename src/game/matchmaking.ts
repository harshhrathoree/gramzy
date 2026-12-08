import type { GuestIdentity } from './guest-protocol'

export const INTRO_MS = 1_200
export const ACTIVITY_MS = 1_250

export const PLAYER = { name: 'You', initial: 'Y' } as const
export const COMPUTER = { name: 'Hazel', initial: 'H', kind: 'computer' } as const

export type OpponentActivity = { type: 'OPPONENT_WORD_ACCEPTED'; matchId: string }

export type Matchmaking =
  | { phase: 'lobby' }
  | { phase: 'searching' }
  | { phase: 'assigned'; opponent: GuestIdentity }

export const LOBBY: Matchmaking = { phase: 'lobby' }

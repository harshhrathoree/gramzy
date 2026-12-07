export const TILE_COUNT = 6
export const MIN_WORD_LENGTH = 3
export const MAX_WORD_LENGTH = TILE_COUNT
export const MATCH_DURATION_MS = 60_000
export const MATCHMAKING_TIMEOUT_MS = 10_000

export const POINTS: Readonly<Partial<Record<number, number>>> = {
  3: 100,
  4: 400,
  5: 800,
  6: 1_400,
}

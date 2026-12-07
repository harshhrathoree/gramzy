import { MATCH_DURATION_MS, START_COUNTDOWN_MS, TILE_COUNT } from './config'
import type { Tile } from './rack'
import { validateWord } from './validation'
import type { Validation } from './validation'

type AcceptedWord = Extract<Validation, { kind: 'accepted' }>
type Round = {
  id: string
  signature: string
  tiles: readonly Tile[]
  selected: readonly number[]
  accepted: ReadonlyMap<string, AcceptedWord>
}
type Timing = { startsAt: number; deadline: number }
type FinalResult = {
  score: number
  wordCount: number
  longest: AcceptedWord | undefined
  highest: AcceptedWord | undefined
}

export type Match =
  | { phase: 'idle' }
  | (Round & { phase: 'ready' })
  | (Round & Timing & { phase: 'countdown' | 'playing' })
  | (Round & Timing & { phase: 'finished'; result: FinalResult })

export const IDLE: Match = { phase: 'idle' }

export function prepareMatch(match: Match, id: string, rack: Pick<Round, 'signature' | 'tiles'>): Match {
  if (match.phase !== 'idle' && match.phase !== 'finished') return match
  if (rack.tiles.length !== TILE_COUNT || new Set(rack.tiles.map(({ id }) => id)).size !== TILE_COUNT) {
    throw new RangeError('A match requires six distinct physical tiles')
  }
  return { ...rack, phase: 'ready', id, selected: [], accepted: new Map() }
}

export function beginCountdown(match: Match, now: number): Match {
  if (match.phase !== 'ready') return match
  const startsAt = now + START_COUNTDOWN_MS
  return { ...match, phase: 'countdown', startsAt, deadline: startsAt + MATCH_DURATION_MS }
}

export function roundScore(accepted: ReadonlyMap<string, AcceptedWord>) {
  let score = 0
  for (const { points } of accepted.values()) score += points
  return score
}

function getResult(accepted: ReadonlyMap<string, AcceptedWord>): FinalResult {
  let longest: AcceptedWord | undefined
  let highest: AcceptedWord | undefined
  for (const entry of accepted.values()) {
    if (!longest || entry.word.length > longest.word.length) longest = entry
    if (!highest || entry.points > highest.points) highest = entry
  }
  return { score: roundScore(accepted), wordCount: accepted.size, longest, highest }
}

export function advanceMatch(match: Match, now: number): Match {
  if (match.phase !== 'countdown' && match.phase !== 'playing') return match
  if (now >= match.deadline) return { ...match, phase: 'finished', result: getResult(match.accepted) }
  if (match.phase === 'countdown' && now >= match.startsAt) return { ...match, phase: 'playing' }
  return match
}

export function remainingTime(match: Match, now: number) {
  if (match.phase === 'finished') return 0
  if (match.phase === 'playing' || match.phase === 'countdown') {
    return Math.max(0, Math.min(MATCH_DURATION_MS, match.deadline - now))
  }
  return MATCH_DURATION_MS
}

export function editTiles(match: Match, now: number, action: 'clear' | 'shuffle' | number): Match {
  const current = advanceMatch(match, now)
  if (current.phase !== 'playing') return current
  if (action === 'shuffle') {
    const tiles = shuffleAvailable(current.tiles, current.selected)
    return tiles === current.tiles ? current : { ...current, tiles }
  }
  if (action === 'clear') return current.selected.length ? { ...current, selected: [] } : current
  if (!current.tiles.some(({ id }) => id === action)) return current
  const selected = current.selected.includes(action)
    ? current.selected.filter((id) => id !== action)
    : [...current.selected, action]
  return { ...current, selected }
}

export function submitTiles(match: Match, tileIds: readonly number[], now: number, dictionary: ReadonlySet<string>): {
  match: Match
  validation: Validation
} {
  const current = advanceMatch(match, now)
  if (current.phase !== 'playing') {
    return { match: current, validation: { kind: current.phase === 'finished' ? 'expired' : 'inactive' } }
  }
  const byId = new Map(current.tiles.map(({ id, letter }) => [id, letter]))
  const letters = tileIds.map((id) => byId.get(id))
  if (new Set(tileIds).size !== tileIds.length || letters.includes(undefined)) {
    return { match: current, validation: { kind: 'letters' } }
  }
  const validation = validateWord(
    letters.join(''),
    current.tiles.map(({ letter }) => letter).join(''),
    current.accepted,
    dictionary,
  )
  if (validation.kind !== 'accepted') return { match: current, validation }
  const accepted = new Map(current.accepted)
  accepted.set(validation.word, validation)
  return { match: { ...current, accepted, selected: [] }, validation }
}

export function shuffleAvailable(tiles: readonly Tile[], selected: readonly number[]) {
  const available = tiles.filter(({ id }) => !selected.includes(id))
  if (available.length < 2) return tiles
  const rotated = [...available.slice(1), ...available.slice(0, 1)]
  let next = 0
  return tiles.map((tile) => selected.includes(tile.id) ? tile : rotated[next++] ?? tile)
}

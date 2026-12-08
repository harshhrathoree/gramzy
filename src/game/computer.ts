import { findMissedWords } from './dictionary'
import type { Match } from './match'
import { seededRandom } from './rack'
import type { Tile } from './rack'

export const COMPUTER_DIFFICULTY = {
  averageIntervalMs: 5_200,
  variationMs: 2_300,
  pauseChance: .2,
  pauseMs: 2_600,
  longerWordChance: .25,
  missChance: .25,
  maxWords: 11,
}

type TimedMatch = Extract<Match, { phase: 'countdown' | 'playing' }>
export type CompletedMatch = Extract<Match, { phase: 'finished' }>

function chooseTileIds(word: string, rack: readonly Tile[]) {
  const available = [...rack]
  return Array.from(word, (letter) => {
    const position = available.findIndex((tile) => tile.letter === letter)
    const tile = available[position]
    if (!tile) throw new Error('Computer word does not fit its rack')
    available.splice(position, 1)
    return tile.id
  })
}

function computerDecisions(signature: string, seed: number, difficulty: typeof COMPUTER_DIFFICULTY) {
  const random = seededRandom(seed)
  const words = findMissedWords(signature, new Set(), Infinity)
    .filter(() => random() >= difficulty.missChance)
  const short = words.filter((word) => word.length <= 4)
  const long = words.filter((word) => word.length > 4)

  function interval() {
    const pause = random() < difficulty.pauseChance ? difficulty.pauseMs : 0
    return Math.max(250, difficulty.averageIntervalMs + (random() * 2 - 1) * difficulty.variationMs + pause)
  }

  function choose() {
    const preferred = random() < difficulty.longerWordChance ? long : short
    const pool = preferred.length ? preferred : preferred === long ? short : long
    return pool.splice(Math.floor(random() * pool.length), 1)[0]
  }

  return { interval, choose }
}

export function planComputerWords(round: TimedMatch, seed: number, difficulty = COMPUTER_DIFFICULTY) {
  const { interval, choose } = computerDecisions(round.signature, seed, difficulty)
  const moves: { at: number; tiles: number[] }[] = []
  for (let at = round.startsAt + interval(); at < round.deadline && moves.length < difficulty.maxWords; at += interval()) {
    const word = choose()
    if (!word) break
    moves.push({ at, tiles: chooseTileIds(word, round.tiles) })
  }
  return moves
}

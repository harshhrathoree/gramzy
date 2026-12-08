import { RACK_QUALITY, TILE_COUNT } from './config'
import { RACKS } from './dictionary'

export type Tile = { id: number; letter: string }

export function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    // Mulberry32 uses unsigned 32-bit arithmetic, including for seed zero.
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function generateRack(seed: number, previous?: string, quality = RACK_QUALITY) {
  const eligible = RACKS.filter(([, counts]) =>
    (counts[0] ?? 0) >= quality.commonThree &&
    (counts[1] ?? 0) >= quality.commonFour &&
    (counts[2] ?? 0) >= quality.total,
  )
  const choices = eligible.length > 1 ? eligible.filter(([key]) => key !== previous) : eligible
  const random = seededRandom(seed)
  const signature = choices[Math.floor(random() * choices.length)]?.[0]
  if (!signature || signature.length !== TILE_COUNT) throw new RangeError('No rack meets the configured quality threshold')
  const letters = [...signature]
  for (let index = letters.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const last = letters[index]
    const picked = letters[other]
    if (last !== undefined && picked !== undefined) {
      letters[index] = picked
      letters[other] = last
    }
  }
  // A swap-based Fisher–Yates shuffle keeps each position equally likely.
  return { signature, tiles: letters.map((letter, id): Tile => ({ id, letter })) }
}

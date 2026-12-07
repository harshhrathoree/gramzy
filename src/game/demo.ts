import { TILE_COUNT } from './config'

export const TILES = [
  { id: 's', letter: 'S' },
  { id: 't-left', letter: 'T' },
  { id: 'a', letter: 'A' },
  { id: 'r', letter: 'R' },
  { id: 'e', letter: 'E' },
  { id: 't-right', letter: 'T' },
] as const satisfies { length: typeof TILE_COUNT } & readonly { id: string; letter: string }[]

export type TileId = (typeof TILES)[number]['id']

const LETTERS = new Map<TileId, string>(TILES.map(({ id, letter }) => [id, letter]))

export function toWord(tiles: TileId[]) {
  return tiles.map((id) => LETTERS.get(id)).join('')
}

export const DEMO_WORDS = new Set([
  'ARE', 'ART', 'ATE', 'EAR', 'EAT', 'ERA', 'RAT', 'SAT', 'SEA', 'SET', 'TAR', 'TEA',
  'ARES', 'ARTS', 'EARS', 'EAST', 'EATS', 'ERAS', 'RATE', 'RATS', 'REST', 'SATE',
  'SEAR', 'SEAT', 'STAR', 'STAT', 'TARE', 'TARS', 'TART', 'TATS', 'TEAR', 'TEAS',
  'TEAT', 'TEST', 'ASTER', 'RATES', 'STARE', 'START', 'STATE', 'TARES', 'TARTS',
  'TASTE', 'TATER', 'TEARS', 'TEATS', 'TASTER', 'TATERS', 'TREATS', 'TREAT',
])

export const RIVAL_ACTIVITY_SECONDS = [4]


export function shuffleAvailable(rack: TileId[], selected: TileId[]) {
  const available = rack.filter((id) => !selected.includes(id))
  if (available.length < 2) return rack
  const rotated = [...available.slice(1), ...available.slice(0, 1)]
  let next = 0
  return rack.map((id) => selected.includes(id) ? id : rotated[next++] ?? id)
}

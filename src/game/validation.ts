import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, POINTS } from './config'

export type Validation =
  | { kind: 'accepted'; word: string; points: number }
  | { kind: 'inactive' | 'expired' | 'length' | 'letters' | 'duplicate' | 'invalid' }

export function validateWord(
  input: string,
  letters: string,
  accepted: Pick<ReadonlySet<string>, 'has'>,
  dictionary: ReadonlySet<string>,
): Validation {
  const word = input.trim().toUpperCase()
  const points = POINTS[word.length]
  if (word.length < MIN_WORD_LENGTH || word.length > MAX_WORD_LENGTH || !points) return { kind: 'length' }
  // Restrict the original input before folding, so Unicode case expansion cannot create a valid word.
  if (!/^[A-Za-z]+$/.test(input.trim())) return { kind: 'letters' }

  const available = new Map<string, number>()
  for (const letter of letters) available.set(letter, (available.get(letter) ?? 0) + 1)
  for (const letter of word) {
    const left = available.get(letter) ?? 0
    if (!left) return { kind: 'letters' }
    available.set(letter, left - 1)
  }

  if (accepted.has(word)) return { kind: 'duplicate' }
  if (!dictionary.has(word)) return { kind: 'invalid' }
  return { kind: 'accepted', word, points }
}

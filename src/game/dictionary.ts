import { MAX_WORD_LENGTH, MIN_WORD_LENGTH } from './config'
import data from './data/lexicon.json'

export const WORDS: ReadonlySet<string> = new Set(data.words.split('\n'))
export const RACKS = Object.entries(data.racks)

export function findMissedWords(letters: string, accepted: Pick<ReadonlySet<string>, 'has'>, limit = 12) {
  const found: string[] = []

  // Six tiles bound the search. Skip equal letters at each depth to visit each spelling once.
  function visit(remaining: string, prefix: string) {
    if (prefix.length >= MIN_WORD_LENGTH && WORDS.has(prefix) && !accepted.has(prefix)) found.push(prefix)
    if (prefix.length === MAX_WORD_LENGTH) return
    const tried = new Set<string>()
    for (const [index, letter] of [...remaining].entries()) {
      if (tried.has(letter)) continue
      tried.add(letter)
      visit(remaining.slice(0, index) + remaining.slice(index + 1), prefix + letter)
    }
  }

  visit(letters, '')
  return found.sort((a, b) => b.length - a.length || a.localeCompare(b, 'en')).slice(0, limit)
}

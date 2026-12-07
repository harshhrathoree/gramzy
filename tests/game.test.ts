import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MATCH_DURATION_MS, RACK_QUALITY, START_COUNTDOWN_MS, TILE_COUNT } from '../src/game/config'
import { findMissedWords, RACKS, WORDS } from '../src/game/dictionary'
import { advanceMatch, beginCountdown, editTiles, IDLE, prepareMatch, remainingTime, submitTiles } from '../src/game/match'
import { generateRack } from '../src/game/rack'
import { validateWord } from '../src/game/validation'

const enteredAt = 5_000
const startsAt = enteredAt + START_COUNTDOWN_MS
const deadline = startsAt + MATCH_DURATION_MS

function rack(letters: string) {
  return { signature: [...letters].sort().join(''), tiles: Array.from(letters, (letter, id) => ({ id, letter })) }
}

function playing(letters = 'STREAM') {
  return advanceMatch(beginCountdown(prepareMatch(IDLE, 'match-1', rack(letters)), enteredAt), startsAt)
}

test('valid words normalize case and score at all four configured lengths', () => {
  for (const [word, points] of [['sea', 100], ['MEAT', 400], [' Tamer ', 800], ['STREAM', 1_400]] as const) {
    assert.deepEqual(validateWord(word, 'STREAM', new Set(), WORDS), {
      kind: 'accepted', word: word.trim().toUpperCase(), points,
    })
  }
})

test('validation distinguishes bad words, length, and insufficient letter counts', () => {
  const check = (word: string, letters = 'STREAM') => validateWord(word, letters, new Set(), WORDS)
  assert.equal(check('SRA').kind, 'invalid')
  assert.equal(check('AS').kind, 'length')
  assert.equal(check('STREAMS').kind, 'length')
  assert.equal(check('TREE').kind, 'letters')
  assert.equal(check('TREE', 'STREEA').kind, 'accepted')
  assert.equal(check('TEAM').kind, 'accepted')
  assert.equal(check('STAR').kind, 'accepted')
  assert.equal(check('ST-AR').kind, 'letters')
})

test('submission refuses a reused or unknown tile and accepts distinct equal-letter tiles', () => {
  const match = playing('TASTER')
  assert.equal(submitTiles(match, [0, 1, 2, 0], startsAt, WORDS).validation.kind, 'letters')
  assert.equal(submitTiles(match, [0, 1, 99], startsAt, WORDS).validation.kind, 'letters')
  assert.equal(submitTiles(match, [0, 1, 2, 3, 4, 5], startsAt, WORDS).validation.kind, 'accepted')
  assert.throws(() => prepareMatch(IDLE, 'bad', rack('STREAMS')), RangeError)
})

test('duplicates cannot score, while invalid and duplicate attempts keep selected tiles', () => {
  let match = playing()
  for (const id of [0, 2, 4]) match = editTiles(match, startsAt, id)
  assert.strictEqual(submitTiles(match, [0, 2, 4], startsAt, WORDS).match, match)
  const stream = submitTiles(match, [0, 1, 2, 3, 4, 5], startsAt, WORDS)
  assert.equal(stream.validation.kind, 'accepted')
  assert.ok(stream.match.phase === 'playing' && stream.match.selected.length === 0)
  const duplicate = submitTiles(stream.match, [0, 1, 2, 3, 4, 5], startsAt + 1, WORDS)
  assert.equal(duplicate.validation.kind, 'duplicate')
  assert.strictEqual(duplicate.match, stream.match)
  const finished = advanceMatch(duplicate.match, deadline)
  assert.ok(finished.phase === 'finished')
  assert.equal(finished.result.score, 1_400)
  assert.equal(finished.result.wordCount, 1)
  assert.equal(finished.result.longest?.word, 'STREAM')
  assert.equal(finished.result.highest?.word, 'STREAM')
})

test('deadline is authoritative even before a timer callback or after backgrounding', () => {
  const ready = prepareMatch(IDLE, 'match-1', rack('STREAM'))
  const countdown = beginCountdown(ready, enteredAt)
  const selection = [0, 1, 2, 3, 4, 5]
  for (const match of [IDLE, ready, countdown]) {
    assert.equal(submitTiles(match, selection, startsAt - 1, WORDS).validation.kind, 'inactive')
  }
  assert.equal(remainingTime(countdown, startsAt), MATCH_DURATION_MS)
  assert.equal(remainingTime(countdown, deadline - 1), 1)
  assert.equal(submitTiles(countdown, selection, deadline - 1, WORDS).validation.kind, 'accepted')
  assert.equal(submitTiles(playing(), selection, deadline, WORDS).validation.kind, 'expired')
  const afterPause = advanceMatch(countdown, deadline + 30_000)
  assert.equal(afterPause.phase, 'finished')
  assert.equal(remainingTime(afterPause, deadline + 30_000), 0)
})

test('replay requires a finished match, assigns a fresh ID, and resets selection and scores', () => {
  const prior = submitTiles(playing(), [0, 1, 2, 3, 4, 5], startsAt, WORDS).match
  const nextRack = rack('TASTER')
  assert.strictEqual(prepareMatch(prior, 'match-2', nextRack), prior)
  const next = prepareMatch(advanceMatch(prior, deadline), 'match-2', nextRack)
  assert.ok(next.phase === 'ready')
  assert.equal(next.id, 'match-2')
  assert.equal(next.accepted.size, 0)
  assert.deepEqual(next.selected, [])
  const replay = beginCountdown(next, deadline + 10)
  assert.ok(replay.phase === 'countdown')
  assert.equal(replay.deadline, deadline + 10 + START_COUNTDOWN_MS + MATCH_DURATION_MS)
})

test('shuffling preserves selected tile positions and removal compacts selection', () => {
  let match = playing('TASTER')
  match = editTiles(match, startsAt, 0)
  match = editTiles(match, startsAt, 3)
  const shuffled = editTiles(match, startsAt, 'shuffle')
  assert.ok(match.phase === 'playing' && shuffled.phase === 'playing')
  assert.deepEqual(shuffled.selected, [0, 3])
  assert.equal(shuffled.tiles[0]?.id, 0)
  assert.equal(shuffled.tiles[3]?.id, 3)
  assert.notDeepEqual(shuffled.tiles, match.tiles)
  const removed = editTiles(shuffled, startsAt, 0)
  assert.ok(removed.phase === 'playing')
  assert.deepEqual(removed.selected, [3])
})

test('seeded racks are reproducible, miss the previous signature, and meet quality', () => {
  const countsByRack = new Map(RACKS)
  const signatures = new Set<string>()
  for (let seed = 0; seed < 80; seed++) {
    const rack = generateRack(seed)
    signatures.add(rack.signature)
    assert.deepEqual(rack, generateRack(seed))
    assert.notEqual(generateRack(seed, rack.signature).signature, rack.signature)
    assert.equal(rack.tiles.length, TILE_COUNT)
    assert.equal(new Set(rack.tiles.map(({ id }) => id)).size, TILE_COUNT)
    assert.ok(rack.signature.match(/[AEIOU]/g)?.length === 2 || rack.signature.match(/[AEIOU]/g)?.length === 3)
    assert.ok([...rack.signature].every((letter) => rack.signature.split(letter).length - 1 <= 2))
    const counts = countsByRack.get(rack.signature)
    assert.ok(counts)
    assert.ok((counts[0] ?? 0) >= RACK_QUALITY.commonThree)
    assert.ok((counts[1] ?? 0) >= RACK_QUALITY.commonFour)
    assert.ok((counts[2] ?? 0) >= RACK_QUALITY.total)
    assert.ok(findMissedWords(rack.signature, new Set(), Infinity).length >= RACK_QUALITY.total)
  }
  assert.ok(signatures.size > 60)
  assert.throws(() => generateRack(1, undefined, { ...RACK_QUALITY, total: 1_000 }), RangeError)
})

test('missed words are valid, distinct, spellable, and exclude accepted entries', () => {
  const missed = findMissedWords('STREEA', new Set(['EASTER']), Infinity)
  assert.ok(missed.includes('TREE'))
  assert.ok(!missed.includes('EASTER'))
  assert.equal(new Set(missed).size, missed.length)
  assert.ok(missed.every((word) => validateWord(word, 'STREEA', new Set(), WORDS).kind === 'accepted'))
})

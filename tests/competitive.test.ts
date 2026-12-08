import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COMPUTER_DIFFICULTY, planComputerWords } from '../src/game/computer'
import { decideOutcome } from '../src/game/competitive'
import { WORDS } from '../src/game/dictionary'
import { beginCountdown, IDLE, prepareMatch, submitTiles } from '../src/game/match'
import { generateRack } from '../src/game/rack'

function countdown() {
  const match = beginCountdown(prepareMatch(IDLE, 'round', generateRack(14)), 1_000)
  assert.ok(match.phase === 'countdown')
  return match
}

test('Hazel schedules distinct valid words on the shared rack before the deadline', () => {
  const round = countdown()
  const moves = planComputerWords(round, 12)
  assert.deepEqual(moves, planComputerWords(round, 12))
  assert.ok(moves.length > 0 && moves.length <= COMPUTER_DIFFICULTY.maxWords)
  assert.ok(moves.every(({ at }) => at >= round.startsAt && at < round.deadline))
  let match: ReturnType<typeof submitTiles>['match'] = round
  for (const move of moves) {
    const result = submitTiles(match, move.tiles, move.at, WORDS)
    assert.equal(result.validation.kind, 'accepted')
    match = result.match
  }
  assert.ok(match.phase === 'playing')
  assert.equal(match.accepted.size, moves.length)
})

test('Hazel honors the configured cap and cannot schedule a word on the deadline', () => {
  const round = countdown()
  const difficulty = { ...COMPUTER_DIFFICULTY, maxWords: 1 }
  assert.equal(planComputerWords(round, 12, difficulty).length, 1)
  assert.deepEqual(planComputerWords(round, 12, {
    ...difficulty, averageIntervalMs: round.deadline - round.startsAt, variationMs: 0, pauseChance: 0,
  }), [])
})

test('final scores determine victory, defeat, or draw', () => {
  assert.equal(decideOutcome(800, 400), 'victory')
  assert.equal(decideOutcome(400, 800), 'defeat')
  assert.equal(decideOutcome(100, 100), 'draw')
})

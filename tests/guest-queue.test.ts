import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GuestQueue, emptyQueue } from '../worker/guest-queue'
import type { Delivery } from '../worker/guest-queue'
import { MATCHMAKING_TIMEOUT_MS, MATCH_DURATION_MS } from '../src/game/config'
import { findMissedWords } from '../src/game/dictionary'

function setup(count: number) {
  let id = 0
  const queue = new GuestQueue(emptyQueue(), () => String(++id).padStart(4, '0'), () => 14)
  return {
    queue,
    guests: Array.from({ length: count }, () => queue.connect(undefined, 0).token),
  }
}

function assigned(events: Delivery[]) {
  return events.flatMap(({ token, message }) => message.type === 'MATCH' ? [{ token, ...message }] : [])
}

test('gives each player a playful stable display name instead of a Guest label', () => {
  const { queue, guests: [token] } = setup(1)
  assert.ok(token)
  const identity = queue.state.guests.get(token)?.identity
  assert.ok(identity)
  assert.match(identity.name, /^[A-Z][a-z]+ [A-Z][a-z]+$/)
  assert.equal(identity.name.startsWith('Guest'), false)
  assert.equal(identity.initial, identity.name[0])
  queue.connect(token, 1)
  assert.deepEqual(queue.state.guests.get(token)?.identity, identity)
})

test('first two are paired; the third keeps their own deadline and pairs with a fourth guest', () => {
  const { queue, guests: [a, b, c, d] } = setup(4)
  assert.ok(a && b && c && d)
  assert.equal(queue.receive(a, { type: 'JOIN' }, 10)[0]?.message.type, 'SEARCHING')
  const pair = assigned(queue.receive(b, { type: 'JOIN' }, 20))
  assert.deepEqual(pair.map(({ token }) => token), [a, b])
  assert.equal(pair[0]?.matchId, pair[1]?.matchId)
  assert.deepEqual(pair[0]?.tiles, pair[1]?.tiles)
  assert.equal(pair[0]?.deadline, pair[1]?.deadline)
  assert.ok(pair.every(({ opponent, startsAt, deadline }) => opponent.kind === 'guest' && deadline - startsAt === MATCH_DURATION_MS))
  queue.receive(a, { type: 'JOIN' }, 21)
  queue.receive(c, { type: 'JOIN' }, 30)
  queue.receive(c, { type: 'JOIN' }, 40)
  assert.deepEqual(queue.state.queue, [{ token: c, deadline: 30 + MATCHMAKING_TIMEOUT_MS }])
  const next = assigned(queue.receive(d, { type: 'JOIN' }, 31 + MATCHMAKING_TIMEOUT_MS - 2))
  assert.deepEqual(next.map(({ token }) => token), [c, d])
  assert.equal(next[0]?.matchId, next[1]?.matchId)
  assert.notEqual(next[0]?.matchId, pair[0]?.matchId)
})

test('third guest gets a bot at exactly 12 seconds; a late fourth joins separately', () => {
  assert.equal(MATCHMAKING_TIMEOUT_MS, 12_000)
  const { queue, guests: [a, b, c, d] } = setup(4)
  assert.ok(a && b && c && d)
  queue.receive(a, { type: 'JOIN' }, 10)
  queue.receive(b, { type: 'JOIN' }, 20)
  queue.receive(c, { type: 'JOIN' }, 30)
  const deadline = 30 + MATCHMAKING_TIMEOUT_MS
  assert.deepEqual(queue.tick(deadline - 1), [])
  const late = queue.receive(d, { type: 'JOIN' }, deadline)
  assert.equal(assigned(late)[0]?.token, c)
  assert.equal(assigned(late)[0]?.opponent.kind, 'computer')
  assert.equal(late.find((delivery) => delivery.token === d)?.message.type, 'SEARCHING')
  const computer = assigned(late)[0]
  assert.ok(computer)
  const beforeEnd = queue.tick(computer.deadline - 1).filter(({ token }) => token === c)
  assert.ok(beforeEnd.length > 0)
  assert.ok(beforeEnd.every(({ message }) => message.type === 'OPPONENT_WORD_ACCEPTED'))
  assert.equal(queue.tick(computer.deadline).find(({ token }) => token === c)?.message.type, 'RESULT')
})

test('cancel and disconnect remove only the waiting guest', () => {
  const { queue, guests: [a, b, c] } = setup(3)
  assert.ok(a && b && c)
  queue.receive(a, { type: 'JOIN' }, 10)
  queue.receive(a, { type: 'CANCEL' }, 11)
  queue.receive(b, { type: 'JOIN' }, 12)
  queue.disconnect(b)
  queue.receive(c, { type: 'JOIN' }, 13)
  assert.deepEqual(queue.state.queue.map(({ token }) => token), [c])
  assert.deepEqual(assigned(queue.tick(12 + MATCHMAKING_TIMEOUT_MS)), [])
})

test('live packets and reconnect omit rival stats until the authoritative deadline', () => {
  const { queue, guests: [a, b, stranger] } = setup(3)
  assert.ok(a && b && stranger)
  queue.receive(a, { type: 'JOIN' }, 10)
  const [match] = assigned(queue.receive(b, { type: 'JOIN' }, 20))
  assert.ok(match)
  const { matchId, startsAt, deadline, tiles } = match
  const word = findMissedWords(tiles.map(({ letter }) => letter).join(''), new Set())[0]
  assert.ok(word)
  const rack = [...tiles]
  const ids = [...word].map((letter) => rack.splice(rack.findIndex((tile) => tile.letter === letter), 1)[0]?.id ?? -1)
  const submit = { type: 'SUBMIT', matchId, requestId: '1', tiles: ids } as const
  assert.deepEqual(queue.receive(stranger, submit, startsAt), [])
  assert.equal(queue.receive(a, submit, startsAt - 1)[0]?.message.type, 'SUBMISSION')
  const live = queue.receive(a, submit, startsAt)
  assert.deepEqual(live.find(({ token }) => token === b)?.message, { type: 'OPPONENT_WORD_ACCEPTED', matchId })
  const own = live.find(({ token }) => token === a)?.message
  assert.ok(own?.type === 'SUBMISSION' && own.validation.kind === 'accepted')
  queue.disconnect(b)
  const resumed = queue.connect(b, startsAt + 100)
  assert.equal(resumed.token, b)
  const activeSnapshot = assigned(resumed.events)[0]
  assert.ok(activeSnapshot)
  assert.deepEqual(activeSnapshot.words, [])
  assert.equal('theirs' in activeSnapshot, false)
  const expired = queue.receive(b, submit, deadline)
  const revealed = expired.find(({ token, message }) => token === b && message.type === 'RESULT')?.message
  assert.ok(revealed?.type === 'RESULT')
  assert.equal(revealed.theirWords[0]?.word, word)
  assert.equal(revealed.yours.score, 0)
  const declined = expired.find(({ message }) => message.type === 'SUBMISSION')?.message
  assert.ok(declined?.type === 'SUBMISSION' && declined.validation.kind === 'expired')
  assert.deepEqual(queue.receive(b, { type: 'LEAVE' }, deadline + 1), [{ token: b, message: { type: 'IDLE' } }])
})

import { MATCH_DURATION_MS, MATCHMAKING_TIMEOUT_MS, START_COUNTDOWN_MS } from '../src/game/config'
import { planComputerWords } from '../src/game/computer'
import { WORDS } from '../src/game/dictionary'
import type { ClientMessage, GuestIdentity, ServerMessage } from '../src/game/guest-protocol'
import { advanceMatch, IDLE, prepareMatch, submitTiles } from '../src/game/match'
import type { Match } from '../src/game/match'
import { COMPUTER, INTRO_MS } from '../src/game/matchmaking'
import { generateRack } from '../src/game/rack'

const RETAIN_RESULTS_MS = 120_000
const NAME_ADJECTIVES = ['Baffling', 'Bouncy', 'Chaotic', 'Cosmic', 'Dizzy', 'Feral', 'Fluffy', 'Funky', 'Jolly', 'Mischief', 'Noodle', 'Pickled', 'Rambunctious', 'Sneaky', 'Spicy', 'Turbo', 'Unruly', 'Wiggly', 'Zippy']
const NAME_NOUNS = ['Badger', 'Bandit', 'Banana', 'Crouton', 'Ferret', 'Goblin', 'Goose', 'Lobster', 'Muffin', 'Ostrich', 'Pancake', 'Pickle', 'Pigeon', 'Raccoon', 'Turnip', 'Weasel', 'Wombat', 'Yeti', 'Zucchini']

export function guestIdentity(token: string): GuestIdentity {
  let hash = 2_166_136_261
  for (let index = 0; index < token.length; index++) {
    hash = Math.imul(hash ^ token.charCodeAt(index), 16_777_619)
  }
  const unsignedHash = hash >>> 0
  const adjective = NAME_ADJECTIVES[unsignedHash % NAME_ADJECTIVES.length] ?? 'Cosmic'
  const nounIndex = Math.imul(unsignedHash ^ 0x9e3779b9, 16_777_619) >>> 0
  const noun = NAME_NOUNS[nounIndex % NAME_NOUNS.length] ?? 'Ferret'
  return { name: `${adjective} ${noun}`, initial: adjective[0] ?? 'G', kind: 'guest' }
}

type Ticket = { token: string; deadline: number }
type Guest = { identity: GuestIdentity; connected: boolean; roomId?: string }
type Room = {
  id: string
  startsAt: number
  deadline: number
  players: readonly [string, string | null]
  identities: readonly [GuestIdentity, GuestIdentity]
  rounds: [Match, Match]
  moves: ReturnType<typeof planComputerWords>
  nextMove: number
  finished: boolean
}
export type Delivery = { token: string; message: ServerMessage }
export type QueueState = {
  queue: Ticket[]
  guests: Map<string, Guest>
  rooms: Map<string, Room>
}

export function emptyQueue(): QueueState {
  return { queue: [], guests: new Map(), rooms: new Map() }
}

export class GuestQueue {
  constructor(
    readonly state = emptyQueue(),
    private readonly newId = () => crypto.randomUUID(),
    private readonly seed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
  ) {}

  connect(resumeToken: string | undefined, now: number): { token: string; events: Delivery[] } {
    const events = this.tick(now)
    const token = resumeToken && this.state.guests.has(resumeToken) ? resumeToken : this.newId()
    const guest = this.state.guests.get(token) ?? {
      identity: guestIdentity(token),
      connected: false,
    }
    guest.connected = true
    this.state.guests.set(token, guest)
    return { token, events: [...events.filter((event) => event.token !== token),
      { token, message: { type: 'SESSION', token } }, { token, message: this.snapshot(token, now) }] }
  }

  disconnect(token: string) {
    const guest = this.state.guests.get(token)
    if (!guest) return
    this.state.queue = this.state.queue.filter((ticket) => ticket.token !== token)
    if (guest.roomId && this.state.rooms.has(guest.roomId)) guest.connected = false
    else this.state.guests.delete(token)
  }

  receive(token: string, message: Exclude<ClientMessage, { type: 'HELLO' }>, now: number): Delivery[] {
    const events = this.tick(now)
    const guest = this.state.guests.get(token)
    if (!guest?.connected) return events
    const room = guest.roomId ? this.state.rooms.get(guest.roomId) : undefined
    const ticket = this.state.queue.find((entry) => entry.token === token)

    if (message.type === 'JOIN') {
      if (ticket || (room && !room.finished)) return events
      delete guest.roomId
      this.state.queue.push({ token, deadline: now + MATCHMAKING_TIMEOUT_MS })
      const first = this.state.queue[0]
      const second = this.state.queue[1]
      if (first && second) {
        this.state.queue.splice(0, 2)
        this.assign(first.token, second.token, now, events)
      } else {
        events.push({ token, message: { type: 'SEARCHING', deadline: now + MATCHMAKING_TIMEOUT_MS, now } })
      }
    } else if (message.type === 'CANCEL' && ticket) {
      this.state.queue = this.state.queue.filter((entry) => entry.token !== token)
      events.push({ token, message: { type: 'IDLE' } })
    } else if (message.type === 'LEAVE' && room?.finished) {
      delete guest.roomId
      events.push({ token, message: { type: 'IDLE' } })
    } else if (message.type === 'SUBMIT' && room?.id === message.matchId) {
      const index = room.players[0] === token ? 0 : 1
      const result = submitTiles(room.rounds[index], message.tiles, now, WORDS)
      room.rounds[index] = result.match
      events.push({ token, message: {
        type: 'SUBMISSION', matchId: room.id, requestId: message.requestId, validation: result.validation,
      } })
      const rival = room.players[index === 0 ? 1 : 0]
      if (result.validation.kind === 'accepted' && rival) {
        events.push({ token: rival, message: { type: 'OPPONENT_WORD_ACCEPTED', matchId: room.id } })
      }
    }
    return events
  }

  tick(now: number): Delivery[] {
    const events: Delivery[] = []
    while (this.state.queue[0] && this.state.queue[0].deadline <= now) {
      const expired = this.state.queue.shift()
      if (expired) this.assign(expired.token, null, now, events)
    }
    for (const room of this.state.rooms.values()) {
      if (!room.finished) {
        for (const move of room.moves.slice(room.nextMove)) {
          if (move.at > now) break
          room.nextMove++
          // These timestamped moves were scheduled before the match. A late alarm delivers no live notices after expiry.
          const attempt = submitTiles(room.rounds[1], move.tiles, move.at, WORDS)
          room.rounds[1] = attempt.match
          if (attempt.validation.kind === 'accepted' && now < room.deadline) {
            events.push({ token: room.players[0], message: { type: 'OPPONENT_WORD_ACCEPTED', matchId: room.id } })
          }
        }
        if (now >= room.deadline) {
          room.finished = true
          room.rounds = [advanceMatch(room.rounds[0], now), advanceMatch(room.rounds[1], now)]
          for (const token of room.players) {
            if (token) events.push({ token, message: this.snapshot(token, now) })
          }
        }
      }
      if (now >= room.deadline + RETAIN_RESULTS_MS) {
        for (const token of room.players) {
          const guest = token ? this.state.guests.get(token) : undefined
          if (token && guest?.roomId === room.id) {
            if (!guest.connected) this.state.guests.delete(token)
            else delete guest.roomId
          }
        }
        this.state.rooms.delete(room.id)
      }
    }
    return events
  }

  nextWake() {
    let time = this.state.queue[0]?.deadline ?? Infinity
    for (const room of this.state.rooms.values()) {
      const next = room.finished ? room.deadline + RETAIN_RESULTS_MS : room.moves[room.nextMove]?.at ?? room.deadline
      time = Math.min(time, next)
    }
    return time
  }

  private assign(first: string, second: string | null, now: number, events: Delivery[]) {
    const player = this.state.guests.get(first)
    const other = second ? this.state.guests.get(second) : undefined
    if (!player?.connected || (second && !other?.connected)) return
    const id = this.newId()
    const rack = generateRack(this.seed())
    const startsAt = now + INTRO_MS + START_COUNTDOWN_MS
    const deadline = startsAt + MATCH_DURATION_MS
    const ready = prepareMatch(IDLE, id, rack)
    if (ready.phase !== 'ready') throw new Error('Guest rack not ready')
    const round = { ...ready, phase: 'countdown' as const, startsAt, deadline }
    const room: Room = {
      id, startsAt, deadline, players: [first, second],
      identities: [player.identity, other?.identity ?? COMPUTER],
      rounds: [round, { ...round, accepted: new Map() }],
      moves: second ? [] : planComputerWords(round, this.seed()),
      nextMove: 0, finished: false,
    }
    player.roomId = id
    if (other) other.roomId = id
    this.state.rooms.set(id, room)
    events.push({ token: first, message: this.snapshot(first, now) })
    if (second) events.push({ token: second, message: this.snapshot(second, now) })
  }

  private snapshot(token: string, now: number): ServerMessage {
    const guest = this.state.guests.get(token)
    const room = guest?.roomId ? this.state.rooms.get(guest.roomId) : undefined
    if (!room) {
      const ticket = this.state.queue.find((item) => item.token === token)
      return ticket ? { type: 'SEARCHING', deadline: ticket.deadline, now } : { type: 'IDLE' }
    }
    const index = room.players[0] === token ? 0 : 1
    const yours = room.rounds[index]
    const theirs = room.rounds[index === 0 ? 1 : 0]
    const opponent = room.identities[index === 0 ? 1 : 0]
    if (yours.phase === 'finished' && theirs.phase === 'finished') {
      return {
        type: 'RESULT', matchId: room.id, now, opponent, startsAt: room.startsAt, deadline: room.deadline, tiles: yours.tiles,
        yours: yours.result, theirs: theirs.result, yourWords: [...yours.accepted.values()], theirWords: [...theirs.accepted.values()],
      }
    }
    if (yours.phase === 'idle') return { type: 'IDLE' }
    return {
      type: 'MATCH', matchId: room.id, startsAt: room.startsAt, deadline: room.deadline, now, opponent,
      tiles: yours.tiles, words: [...yours.accepted.values()],
    }
  }
}

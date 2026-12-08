import { DurableObject } from 'cloudflare:workers'
import { FRIEND_ROOM_CAPACITY, MATCH_DURATION_MS, START_COUNTDOWN_MS } from '../src/game/config'
import { WORDS } from '../src/game/dictionary'
import type { ClientMessage, GuestIdentity, ServerMessage } from '../src/game/guest-protocol'
import { advanceMatch, IDLE, prepareMatch, submitTiles } from '../src/game/match'
import type { Match } from '../src/game/match'
import { generateRack } from '../src/game/rack'
import { guestIdentity } from './guest-queue'
import { parseMessage } from './guest-message'

const LOBBY_LIFETIME_MS = 30 * 60_000
const RESULT_LIFETIME_MS = 2 * 60_000
type Member = { player: GuestIdentity; round?: Match }
type Room = {
  host: string
  members: Map<string, Member>
  expiresAt: number
  phase: 'lobby' | 'playing' | 'finished'
}
type Closed = { phase: 'closed' }

export class FriendRoom extends DurableObject {
  private room = this.ctx.storage.kv.get<Room | Closed>('friend-room')

  fetch() {
    const pair = new WebSocketPair()
    this.ctx.acceptWebSocket(pair[1])
    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    const message = parseMessage(raw)
    if (!message) return socket.close(1008, 'Invalid message')
    const now = Date.now()
    await this.advance(now)
    const token = this.token(socket)
    if (message.type === 'HELLO') {
      if (!token) await this.join(socket, message, now)
      return
    }
    const room = this.room
    if (!token || !room || room.phase === 'closed') return
    const member = room.members.get(token)
    if (!member) return

    if (message.type === 'SET_NAME' && room.phase === 'lobby') {
      const cleanName = message.name.trim().slice(0, 24)
      if (cleanName.length > 0) {
        member.player = {
          name: cleanName,
          initial: cleanName[0]?.toUpperCase() ?? 'G',
          kind: 'guest',
        }
        this.persist(room)
        this.broadcast(room, now)
      }
    } else if (message.type === 'START_FRIEND_ROUND' && room.phase === 'lobby' && room.host === token) {
      const connected = this.sockets()
      if (connected.size < 2) return
      const id = crypto.randomUUID()
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0
      const rack = generateRack(seed)
      const startsAt = now + START_COUNTDOWN_MS
      const deadline = startsAt + MATCH_DURATION_MS
      for (const [seat, player] of room.members) {
        if (!connected.has(seat)) {
          room.members.delete(seat)
          continue
        }
        const prepared = prepareMatch(IDLE, id, rack)
        if (prepared.phase !== 'ready') throw new Error('Friend rack not ready')
        player.round = { ...prepared, phase: 'countdown', startsAt, deadline }
      }
      room.phase = 'playing'
      room.expiresAt = deadline + RESULT_LIFETIME_MS
      this.persist(room)
      await this.ctx.storage.setAlarm(deadline)
      this.broadcast(room, now)
    } else if (message.type === 'SUBMIT' && member.round && member.round.phase !== 'idle' && member.round.id === message.matchId) {
      const { match, validation } = submitTiles(member.round, message.tiles, now, WORDS)
      member.round = match
      if (validation.kind === 'accepted') {
        this.persist(room)
        for (const [seat, rival] of this.sockets()) {
          if (seat !== token) this.send(rival, { type: 'OPPONENT_WORD_ACCEPTED', matchId: message.matchId })
        }
      }
      this.send(socket, { type: 'SUBMISSION', matchId: message.matchId, requestId: message.requestId, validation })
    }
  }

  async webSocketClose(socket: WebSocket) {
    const token = this.token(socket)
    socket.serializeAttachment(null)
    const room = this.room
    if (!token || !room || room.phase !== 'lobby') return
    if (room.host !== token && !this.sockets().has(token)) room.members.delete(token)
    this.persist(room)
    this.broadcast(room, Date.now())
  }

  async webSocketError(socket: WebSocket) {
    await this.webSocketClose(socket)
  }

  async alarm() {
    await this.advance(Date.now())
    const room = this.room
    if (room && room.phase !== 'closed') {
      const next = room.phase === 'playing' ? room.expiresAt - RESULT_LIFETIME_MS : room.expiresAt
      await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 1))
    }
  }

  private async join(socket: WebSocket, message: Extract<ClientMessage, { type: 'HELLO' }>, now: number) {
    const room = this.room
    const existing = room && room.phase !== 'closed' && message.token && room.members.has(message.token)
    if (room?.phase === 'closed' || (!room && !message.create)) return this.reject(socket, 'closed')
    if (room && room.phase !== 'lobby' && !existing) return this.reject(socket, 'started')
    if (room && !existing && room.members.size >= FRIEND_ROOM_CAPACITY) return this.reject(socket, 'full')

    const token = existing && message.token ? message.token : crypto.randomUUID()
    const next: Room = room ?? { phase: 'lobby', members: new Map(), host: token, expiresAt: now + LOBBY_LIFETIME_MS }
    const customName = message.name?.trim().slice(0, 24)
    const initialPlayer: GuestIdentity = customName && customName.length > 0
      ? { name: customName, initial: customName[0]?.toUpperCase() ?? 'G', kind: 'guest' }
      : guestIdentity(token)
    if (!existing) {
      next.members.set(token, { player: initialPlayer })
    } else if (customName && next.phase === 'lobby') {
      const currentMember = next.members.get(token)
      if (currentMember) currentMember.player = initialPlayer
    }
    const oldSocket = this.sockets().get(token)
    if (oldSocket && oldSocket !== socket) {
      oldSocket.serializeAttachment(null)
      oldSocket.close(4001, 'Session opened elsewhere')
    }
    socket.serializeAttachment(token)
    this.persist(next)
    if (!room) await this.ctx.storage.setAlarm(next.expiresAt)
    this.send(socket, { type: 'SESSION', token })
    if (next.phase === 'lobby') this.broadcast(next, now)
    else this.snapshot(socket, token, next, now)
  }

  private async advance(now: number) {
    const room = this.room
    if (!room || room.phase === 'closed') return
    if (now >= room.expiresAt) {
      this.persist({ phase: 'closed' })
      await this.ctx.storage.deleteAlarm()
      for (const socket of this.ctx.getWebSockets()) this.reject(socket, 'closed')
      return
    }
    if (room.phase !== 'playing' || now < room.expiresAt - RESULT_LIFETIME_MS) return
    for (const member of room.members.values()) {
      if (member.round) member.round = advanceMatch(member.round, now)
    }
    room.phase = 'finished'
    this.persist(room)
    this.broadcast(room, now)
  }

  private broadcast(room: Room, now: number) {
    const sockets = this.sockets()
    for (const [token, socket] of sockets) this.snapshot(socket, token, room, now, sockets)
  }

  private snapshot(socket: WebSocket, token: string, room: Room, now: number, sockets = this.sockets()) {
    if (room.phase === 'lobby') {
      return this.send(socket, {
        type: 'FRIEND_LOBBY', host: room.host === token, remainingMs: room.expiresAt - now,
        players: [...room.members].map(([seat, { player }]) => ({
          player, you: seat === token, host: seat === room.host, connected: sockets.has(seat),
        })),
      })
    }
    const round = room.members.get(token)?.round
    if (!round || round.phase === 'idle' || round.phase === 'ready') return
    const base = { matchId: round.id, now, startsAt: round.startsAt, deadline: round.deadline, tiles: round.tiles }
    if (room.phase === 'finished') {
      const standings = [...room.members].flatMap(([seat, { player, round: final }]) => final?.phase === 'finished'
        ? [{ player, you: seat === token, result: final.result, words: [...final.accepted.values()] }]
        : [])
      this.send(socket, { ...base, type: 'FRIEND_RESULT', standings })
    } else {
      this.send(socket, { ...base, type: 'FRIEND_MATCH', friendCount: room.members.size, words: [...round.accepted.values()] })
    }
  }

  private token(socket: WebSocket): string | undefined {
    return socket.deserializeAttachment() ?? undefined
  }

  private sockets() {
    const result = new Map<string, WebSocket>()
    for (const socket of this.ctx.getWebSockets()) {
      const token = this.token(socket)
      if (token && socket.readyState === WebSocket.OPEN) result.set(token, socket)
    }
    return result
  }

  private send(socket: WebSocket, message: ServerMessage) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  private reject(socket: WebSocket, reason: 'closed' | 'full' | 'started') {
    this.send(socket, { type: 'FRIEND_ERROR', reason })
    socket.close(4003, 'Room unavailable')
  }

  private persist(room: Room | Closed) {
    this.room = room
    this.ctx.storage.kv.put('friend-room', room)
  }
}

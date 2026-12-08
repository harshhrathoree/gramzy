import { DurableObject } from 'cloudflare:workers'
import { TILE_COUNT } from '../src/game/config'
import type { ClientMessage } from '../src/game/guest-protocol'
import { GuestQueue } from './guest-queue'
import type { Delivery, QueueState } from './guest-queue'

type Env = { GUEST_QUEUE: DurableObjectNamespace<GuestMatchmaker>; ASSETS: Fetcher }
const SESSION_ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

function parseMessage(raw: string | ArrayBuffer): ClientMessage | undefined {
  if (typeof raw !== 'string' || raw.length > 512) return
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return
    if (data.type === 'HELLO') {
      if (data.token === undefined || (typeof data.token === 'string' && SESSION_ID.test(data.token))) {
        return { type: 'HELLO', token: data.token }
      }
    } else if (data.type === 'JOIN' || data.type === 'CANCEL' || data.type === 'LEAVE') {
      return { type: data.type }
    } else if (data.type === 'SUBMIT' && typeof data.matchId === 'string' && SESSION_ID.test(data.matchId) &&
      typeof data.requestId === 'string' && /^[\d]{1,10}$/.test(data.requestId) &&
      Array.isArray(data.tiles) && data.tiles.length <= TILE_COUNT &&
      data.tiles.every((id: unknown) => typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < TILE_COUNT)) {
      return { type: 'SUBMIT', matchId: data.matchId, requestId: data.requestId, tiles: data.tiles }
    }
  } catch {
    // Ignore malformed JSON.
  }
}

export class GuestMatchmaker extends DurableObject<Env> {
  private readonly queue: GuestQueue

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.queue = new GuestQueue(ctx.storage.kv.get<QueueState>('guest-queue'))
    const connected = new Set(ctx.getWebSockets().map((socket) => this.token(socket)))
    for (const token of this.queue.state.guests.keys()) {
      if (!connected.has(token)) this.queue.disconnect(token)
    }
  }

  fetch() {
    const pair = new WebSocketPair()
    this.ctx.acceptWebSocket(pair[1])
    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  private token(socket: WebSocket): string | undefined {
    return socket.deserializeAttachment() ?? undefined
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    const message = parseMessage(raw)
    if (!message) {
      socket.close(1008, 'Invalid message')
      return
    }
    const token = this.token(socket)
    const now = Date.now()
    if (message.type === 'HELLO' && !token) {
      const guest = this.queue.connect(message.token, now)
      for (const previous of this.ctx.getWebSockets()) {
        if (previous !== socket && this.token(previous) === guest.token) {
          previous.serializeAttachment(null)
          previous.close(4001, 'Session opened elsewhere')
        }
      }
      socket.serializeAttachment(guest.token)
      await this.flush(guest.events)
    } else if (message.type !== 'HELLO' && token) {
      await this.flush(this.queue.receive(token, message, now))
    }
  }

  async webSocketClose(socket: WebSocket) {
    const token = this.token(socket)
    if (!token) return
    socket.serializeAttachment(null)
    this.queue.disconnect(token)
    await this.flush([])
  }

  async webSocketError(socket: WebSocket) {
    await this.webSocketClose(socket)
  }

  async alarm() {
    await this.flush(this.queue.tick(Date.now()))
  }

  private async flush(events: Delivery[]) {
    this.ctx.storage.kv.put('guest-queue', this.queue.state)
    const next = this.queue.nextWake()
    const alarm = Number.isFinite(next) ? this.ctx.storage.setAlarm(next) : this.ctx.storage.deleteAlarm()
    if (events.length) {
      const sockets = new Map(this.ctx.getWebSockets().map((socket) => [this.token(socket), socket]))
      for (const { token, message } of events) {
        const socket = sockets.get(token)
        if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
      }
    }
    await alarm
  }
}

export default {
  fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/guest-match') return env.ASSETS.fetch(request)
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket upgrade required', { status: 426 })
    }
    if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 })
    return env.GUEST_QUEUE.getByName('guest-fifo-v1').fetch(request)
  },
} satisfies ExportedHandler<Env>

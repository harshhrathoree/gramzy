import { TILE_COUNT } from '../src/game/config'
import type { ClientMessage } from '../src/game/guest-protocol'

export const SESSION_ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export function parseMessage(raw: string | ArrayBuffer): ClientMessage | undefined {
  if (typeof raw !== 'string' || raw.length > 512) return
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return
    if (data.type === 'HELLO') {
      if ((data.create === undefined || typeof data.create === 'boolean') &&
        (data.token === undefined || (typeof data.token === 'string' && SESSION_ID.test(data.token)))) {
        return { type: 'HELLO', token: data.token, create: data.create }
      }
    } else if (data.type === 'JOIN' || data.type === 'CANCEL' || data.type === 'LEAVE' || data.type === 'START_FRIEND_ROUND') {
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

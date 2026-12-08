'use client'

const KEY = 'gramzy.active-guest.v1'
const HOST_KEY = 'gramzy.friend-host.v1'

function readSeat(key: string) {
  try {
    const value: { token?: unknown; expiresAt?: unknown; room?: unknown } | null = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof value?.token === 'string' && typeof value.expiresAt === 'number' && value.expiresAt > Date.now()) {
      return { token: value.token, room: typeof value.room === 'string' ? value.room : undefined }
    }
  } catch { /* Storage is optional. */ }
}

export function activeGuest() {
  return readSeat(KEY)
}

export function friendHostToken(room: string) {
  const host = readSeat(HOST_KEY)
  return host?.room === room ? host.token : undefined
}

export function rememberFriendHost(room: string, token: string, remainingMs: number) {
  saveSeat(HOST_KEY, token, remainingMs, room)
}

export function rememberActiveGuest(token: string, remainingMs: number, room?: string) {
  saveSeat(KEY, token, remainingMs, room)
}

function saveSeat(key: string, token: string, remainingMs: number, room?: string) {
  try {
    localStorage.setItem(key, JSON.stringify({ token, room, expiresAt: Date.now() + remainingMs }))
  } catch { /* The current tab can still reconnect. */ }
}

export function forgetActiveGuest(token: string | undefined) {
  try {
    if (token && activeGuest()?.token === token) localStorage.removeItem(KEY)
  } catch { /* Storage is optional. */ }
}

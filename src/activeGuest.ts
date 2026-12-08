'use client'

const KEY = 'gramzy.active-guest.v1'

export function activeGuestToken() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (typeof value?.token === 'string' && typeof value.expiresAt === 'number' && value.expiresAt > Date.now()) {
      return value.token
    }
  } catch { /* Storage is optional. */ }
}

export function rememberActiveGuest(token: string, remainingMs: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ token, expiresAt: Date.now() + remainingMs }))
  } catch { /* The current tab can still reconnect. */ }
}

export function forgetActiveGuest(token: string | undefined) {
  try {
    if (token && activeGuestToken() === token) localStorage.removeItem(KEY)
  } catch { /* Storage is optional. */ }
}

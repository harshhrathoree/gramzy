'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { RoundAudio } from './game/audio'
import { decideOutcome } from './game/competitive'
import { MATCH_DURATION_MS, MIN_WORD_LENGTH, RESULT_TRANSITION_MS, START_COUNTDOWN_MS } from './game/config'
import type { ClientMessage, FriendStanding, GuestIdentity, ServerMessage } from './game/guest-protocol'
import { advanceMatch, editTiles, IDLE, remainingTime } from './game/match'
import type { Match } from './game/match'
import { ACTIVITY_MS, LOBBY } from './game/matchmaking'
import type { Matchmaking } from './game/matchmaking'
import type { Validation } from './game/validation'
import { activeGuest, forgetActiveGuest, friendHostToken, rememberActiveGuest, rememberFriendHost } from './activeGuest'

const SESSION_KEY = 'gramzy.guest-session.v1'
const SOUND_KEY = 'gramzy.sound'
const PLAYER_NAME_KEY = 'gramzy.player-name'

type GuestResult = { match: Extract<Match, { phase: 'finished' }>; outcome: ReturnType<typeof decideOutcome> }
type FriendLobby = Extract<ServerMessage, { type: 'FRIEND_LOBBY' }>
type FriendError = Extract<ServerMessage, { type: 'FRIEND_ERROR' }>['reason']
type WordRequest = { id: string; submitted: readonly number[]; nextDraft: readonly number[] }

function readStorage(kind: 'session' | 'local', key: string) {
  try { return window[kind === 'session' ? 'sessionStorage' : 'localStorage'].getItem(key) ?? undefined } catch { return undefined }
}

function saveStorage(kind: 'session' | 'local', key: string, value: string) {
  try { window[kind === 'session' ? 'sessionStorage' : 'localStorage'].setItem(key, value) } catch { /* The open connection still works. */ }
}

export function useGuestRound(
  rememberPositions: () => void, onValidation: (validation: Validation) => void, friends: boolean,
) {
  const [match, setMatch] = useState<Match>(IDLE)
  const current = useRef<Match>(IDLE)
  const [queue, setQueue] = useState<Matchmaking>({ phase: 'searching' })
  const [opponent, setOpponent] = useState<GuestIdentity | undefined>()
  const [seconds, setSeconds] = useState(MATCH_DURATION_MS / 1000)
  const [countdown, setCountdown] = useState(0)
  const [intro, setIntro] = useState(false)
  const [activity, setActivity] = useState(false)
  const [pending, setPending] = useState(false)
  const [connected, setConnected] = useState(false)
  const [connectionLabel, setConnectionLabel] = useState('')
  const [muted, setMuted] = useState(false)
  const [rivalResult, setRivalResult] = useState<GuestResult | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [friendId, setFriendId] = useState<string>()
  const [friendLobby, setFriendLobby] = useState<FriendLobby>()
  const [friendError, setFriendError] = useState<FriendError>()
  const [friendCount, setFriendCount] = useState<number>()
  const [friendStandings, setFriendStandings] = useState<FriendStanding[]>()
  const [playerName, setPlayerNameState] = useState<string>(() => readStorage('local', PLAYER_NAME_KEY) ?? '')

  const liveResult = useRef<GuestResult | null>(null)
  const activityUntil = useRef(0)
  const clockOffset = useRef(0)
  const socket = useRef<WebSocket | null>(null)
  const request = useRef<WordRequest | null>(null)
  const sequence = useRef(0)
  const audio = useRef<RoundAudio | null>(null)
  const lastCountdown = useRef(0)
  const lastFinalCue = useRef(0)
  const sessionToken = useRef<string | undefined>(undefined)
  const findOnEntry = useRef(false)
  const queueIntro = useRef(false)
  const friendRoom = useRef<string | undefined>(undefined)
  const creatingRoom = useRef(false)

  function update(next: Match) {
    if (next === current.current) return
    const phase = current.current.phase
    current.current = next
    setMatch(next)
    if (next.phase === 'playing' && phase === 'countdown') audio.current?.play('start')
    if (next.phase === 'finished' && phase !== 'finished') {
      audio.current?.play('expired')
      activityUntil.current = 0
      setActivity(false)
    }
  }

  function resetRound() {
    update(IDLE)
    liveResult.current = null
    setRivalResult(null)
    setFriendStandings(undefined)
    setShowResult(false)
    setIntro(false)
    queueIntro.current = false
    activityUntil.current = 0
    setActivity(false)
    request.current = null
    setPending(false)
    lastCountdown.current = 0
    lastFinalCue.current = 0
  }

  const restoreWord = useEffectEvent((pendingWord: WordRequest) => {
    const active = current.current
    if (active.phase === 'playing' && active.selected === pendingWord.nextDraft) {
      rememberPositions()
      update({ ...active, selected: pendingWord.submitted })
    }
  })

  function syncClock(now: number) {
    const next = advanceMatch(current.current, now)
    update(next)
    const time = Math.ceil(remainingTime(next, now) / 1000)
    setSeconds(time)
    if (next.phase === 'countdown') {
      const beforeCountdown = next.startsAt - now > START_COUNTDOWN_MS
      setIntro(beforeCountdown)
      if (!beforeCountdown) {
        if (queueIntro.current) {
          queueIntro.current = false
          setQueue(LOBBY)
        }
        const step = Math.ceil((next.startsAt - now) / 1000)
        setCountdown(step)
        if (step !== lastCountdown.current) {
          lastCountdown.current = step
          audio.current?.play('countdown')
        }
      }
    } else {
      setIntro(false)
      if (queueIntro.current) {
        queueIntro.current = false
        setQueue(LOBBY)
      }
    }
    if (next.phase === 'playing' && time <= 3 && time !== lastFinalCue.current) {
      lastFinalCue.current = time
      audio.current?.play('final')
    }
    if (activityUntil.current && now >= activityUntil.current) {
      activityUntil.current = 0
      setActivity(false)
    }
    if (next.phase === 'finished' && liveResult.current && now >= next.deadline + RESULT_TRANSITION_MS) {
      setRivalResult(liveResult.current)
      audio.current?.play(liveResult.current.outcome)
      liveResult.current = null
      setShowResult(true)
    }
  }

  const onMessage = useEffectEvent((message: ServerMessage) => {
    if (message.type === 'SESSION') {
      if (sessionToken.current !== message.token) forgetActiveGuest(sessionToken.current)
      sessionToken.current = message.token
      saveStorage('session', friendRoom.current ? `${SESSION_KEY}.${friendRoom.current}` : SESSION_KEY, message.token)
      return
    }
    if (message.type === 'FRIEND_ERROR') {
      forgetActiveGuest(sessionToken.current)
      setFriendError(message.reason)
      setConnected(false)
      return
    }
    if (message.type === 'FRIEND_LOBBY') {
      creatingRoom.current = false
      if (message.host && sessionToken.current && friendRoom.current) {
        rememberFriendHost(friendRoom.current, sessionToken.current, message.remainingMs)
      }
      const url = new URL(location.href)
      if (url.searchParams.has('create')) {
        url.searchParams.delete('create')
        history.replaceState(history.state, '', url.pathname + url.search + url.hash)
      }
      setFriendLobby(message)
      setConnected(true)
      setConnectionLabel('')
      const you = message.players.find(p => p.you)
      if (you && !playerName) {
        setPlayerNameState(you.player.name)
      }
      return
    }
    if (message.type === 'IDLE' || message.type === 'SEARCHING' || message.type === 'MATCH' || message.type === 'FRIEND_MATCH' || message.type === 'RESULT') {
      setConnected(true)
      setConnectionLabel('')
      if (message.type !== 'IDLE') clearEntryIntent()
    }
    if (message.type === 'IDLE') {
      forgetActiveGuest(sessionToken.current)
      if (findOnEntry.current && send({ type: 'JOIN' })) return
      resetRound()
      setQueue(LOBBY)
      return
    }
    if (message.type === 'SEARCHING') {
      clockOffset.current = message.now - Date.now()
      resetRound()
      setQueue({ phase: 'searching' })
      return
    }
    if (message.type === 'MATCH' || message.type === 'FRIEND_MATCH') {
      if (sessionToken.current) rememberActiveGuest(sessionToken.current, message.deadline - message.now, friendRoom.current)
      const previous = current.current
      const same = previous.phase !== 'idle' && previous.id === message.matchId
      if (!same) resetRound()
      clockOffset.current = message.now - Date.now()
      const { matchId, startsAt, deadline, tiles } = message
      const opponent = message.type === 'MATCH' ? message.opponent : undefined
      setOpponent(opponent)
      setFriendCount(message.type === 'FRIEND_MATCH' ? message.friendCount : undefined)
      const accepted = new Map(message.words.map((word) => [word.word, word]))
      update({
        id: matchId, phase: 'countdown', startsAt, deadline, accepted,
        tiles: same ? previous.tiles : tiles, signature: tiles.map(({ letter }) => letter).sort().join(''),
        selected: same ? previous.selected : [],
      })
      if (!same && opponent && message.now < startsAt - START_COUNTDOWN_MS) {
        queueIntro.current = true
        setQueue({ phase: 'assigned', opponent })
        audio.current?.play('matchFound')
      }
      syncClock(message.now)
      return
    }
    if (message.type === 'FRIEND_RESULT') {
      const yours = message.standings.find((standing) => standing.you)
      const previous = current.current
      if (!yours || (previous.phase !== 'idle' && previous.id !== message.matchId)) return
      forgetActiveGuest(sessionToken.current)
      const { matchId, startsAt, deadline, tiles } = message
      setConnected(true)
      update({ id: matchId, phase: 'finished', startsAt, deadline, tiles, selected: [],
        signature: tiles.map(({ letter }) => letter).sort().join(''),
        accepted: new Map(yours.words.map((word) => [word.word, word])), result: yours.result })
      request.current = null
      setPending(false)
      setFriendStandings(message.standings)
      setShowResult(true)
      return
    }
    if (message.type === 'RESULT') {
      forgetActiveGuest(sessionToken.current)
      const { matchId, opponent, startsAt, deadline, tiles } = message
      const previous = current.current
      if (previous.phase !== 'idle' && previous.id !== matchId) return
      clockOffset.current = message.now - Date.now()
      setOpponent(opponent)
      const base = { id: matchId, phase: 'finished' as const, startsAt, deadline, tiles, selected: [],
        signature: tiles.map(({ letter }) => letter).sort().join('') }
      update({ ...base, accepted: new Map(message.yourWords.map((word) => [word.word, word])), result: message.yours })
      liveResult.current = {
        match: { ...base, accepted: new Map(message.theirWords.map((word) => [word.word, word])), result: message.theirs },
        outcome: decideOutcome(message.yours.score, message.theirs.score),
      }
      request.current = null
      setPending(false)
      syncClock(Date.now() + clockOffset.current)
      return
    }

    const active = current.current
    if (active.phase === 'idle' || active.id !== message.matchId) return
    if (message.type === 'OPPONENT_WORD_ACCEPTED') {
      const now = Date.now() + clockOffset.current
      if (active.phase === 'playing' && now < active.deadline) {
        activityUntil.current = now + ACTIVITY_MS
        setActivity(true)
        audio.current?.play('opponent')
      }
      return
    }

    const pendingWord = request.current
    if (pendingWord?.id !== message.requestId) return
    request.current = null
    setPending(false)
    const { validation } = message
    if (validation.kind === 'accepted') {
      const accepted = new Map(active.accepted)
      accepted.set(validation.word, validation)
      update({ ...active, accepted })
      audio.current?.play('accepted')
    } else if (validation.kind !== 'inactive' && validation.kind !== 'expired') {
      audio.current?.play(validation.kind === 'duplicate' ? 'duplicate' : 'invalid')
    }
    onValidation(validation)
  })

  const tick = useEffectEvent(() => syncClock(Date.now() + clockOffset.current))
  const timing = match.phase === 'countdown' || match.phase === 'playing' || (match.phase === 'finished' && !showResult)
  useEffect(() => {
    if (!timing) return
    const refresh = () => tick()
    const interval = window.setInterval(refresh, 80)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [timing])

  useEffect(() => {
    let closed = false
    let retry: number | undefined
    let delay = 500
    const url = new URL(location.href)
    const roomParam = friends ? url.searchParams.get('room') : null
    if (friends && roomParam === null) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const randomBytes = crypto.getRandomValues(new Uint8Array(6))
      const code = Array.from(randomBytes, (b) => chars[b % chars.length]).join('')
      url.searchParams.set('room', code)
      url.searchParams.set('create', '1')
      history.replaceState(history.state, '', url.pathname + url.search + url.hash)
    }
    const room = friends ? url.searchParams.get('room')?.toLowerCase() : undefined
    if (friends && (!room || !/^(?:[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}|[a-z0-9_-]{4,16})$/i.test(room))) {
      const invalid = requestAnimationFrame(() => setFriendError('closed'))
      return () => cancelAnimationFrame(invalid)
    }
    friendRoom.current = room
    const updateRoom = requestAnimationFrame(() => setFriendId(room))
    creatingRoom.current = url.searchParams.get('create') === '1'
    const saved = activeGuest()
    sessionToken.current = (saved?.room === room ? saved?.token : undefined) ??
      readStorage('session', room ? `${SESSION_KEY}.${room}` : SESSION_KEY) ??
      (room ? friendHostToken(room) : undefined)
    findOnEntry.current = !room && url.searchParams.get('find') === '1'
    audio.current = new RoundAudio()
    const soundOff = readStorage('local', SOUND_KEY) === 'off'
    audio.current.setMuted(soundOff)
    const frame = requestAnimationFrame(() => setMuted(soundOff))

    function connect() {
      const endpoint = room ? `/api/friend-room?room=${encodeURIComponent(room)}` : '/api/guest-match'
      const connection = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}${endpoint}`)
      socket.current = connection
      connection.onopen = () => {
        delay = 500
        const savedName = readStorage('local', PLAYER_NAME_KEY)
        connection.send(JSON.stringify({
          type: 'HELLO',
          token: sessionToken.current,
          create: room ? creatingRoom.current : undefined,
          name: savedName || undefined,
        } satisfies ClientMessage))
      }
      connection.onmessage = (event) => {
        if (!closed && socket.current === connection) onMessage(JSON.parse(event.data) as ServerMessage)
      }
      connection.onclose = (event) => {
        if (closed || socket.current !== connection) return
        setConnected(false)
        if (request.current) restoreWord(request.current)
        request.current = null
        setPending(false)
        if (event.code === 4003) return
        if (event.code === 4001) {
          setConnectionLabel('This guest session is open in another tab.')
          return
        }
        setConnectionLabel('Reconnecting to matchmaking…')
        retry = window.setTimeout(connect, delay)
        delay = Math.min(delay * 2, 5_000)
      }
    }

    connect()
    return () => {
      closed = true
      cancelAnimationFrame(frame)
      cancelAnimationFrame(updateRoom)
      window.clearTimeout(retry)
      socket.current?.close()
      socket.current = null
      audio.current?.close()
      audio.current = null
    }
  }, [friends])

  function send(message: ClientMessage) {
    if (socket.current?.readyState !== WebSocket.OPEN) return false
    socket.current.send(JSON.stringify(message))
    return true
  }

  function clearEntryIntent() {
    findOnEntry.current = false
    const url = new URL(location.href)
    if (!url.searchParams.has('find')) return
    url.searchParams.delete('find')
    history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  }

  function cancel() {
    clearEntryIntent()
    setQueue(LOBBY)
    send({ type: 'CANCEL' })
  }

  function search() {
    if (!connected) return
    void audio.current?.unlock()?.catch(() => {})
    if (send({ type: 'JOIN' }) && current.current.phase === 'idle') setQueue({ phase: 'searching' })
  }

  function edit(action: number | 'clear' | 'shuffle') {
    const previous = current.current
    const next = editTiles(previous, Date.now() + clockOffset.current, action)
    if (next.phase === 'playing' && next !== previous) {
      rememberPositions()
      audio.current?.play(action === 'shuffle' ? 'shuffle' :
        action === 'clear' || !next.selected.includes(action) ? 'remove' : 'select', true)
    }
    update(next)
    return next.phase === 'playing' && next !== previous
  }

  function submit() {
    const active = advanceMatch(current.current, Date.now() + clockOffset.current)
    update(active)
    if (active.phase === 'playing' && active.selected.length >= MIN_WORD_LENGTH && !request.current && connected) {
      const requestId = String(++sequence.current)
      if (send({ type: 'SUBMIT', matchId: active.id, requestId, tiles: [...active.selected] })) {
        const nextDraft: number[] = []
        request.current = { id: requestId, submitted: active.selected, nextDraft }
        rememberPositions()
        update({ ...active, selected: nextDraft })
        setPending(true)
        void audio.current?.unlock()?.catch(() => {})
      }
    }
  }

  function toggleSound() {
    const next = !muted
    setMuted(next)
    saveStorage('local', SOUND_KEY, next ? 'off' : 'on')
    audio.current?.setMuted(next)
    if (!next) void audio.current?.unlock()?.catch(() => {})
  }

  function startFriends() {
    void audio.current?.unlock()?.catch(() => {})
    send({ type: 'START_FRIEND_ROUND' })
  }

  function changeName(nextName: string) {
    const trimmed = nextName.slice(0, 24)
    setPlayerNameState(trimmed)
    saveStorage('local', PLAYER_NAME_KEY, trimmed)
    if (trimmed.trim().length > 0) {
      send({ type: 'SET_NAME', name: trimmed.trim() })
    }
  }

  return {
    match, seconds, countdown, showResult, muted, edit, submit, toggleSound,
    queue, activity, rivalResult, search, cancel, friendId, friendLobby, friendError, friendCount, friendStandings, startFriends,
    playerName, changeName,
    replay: search, returnToLobby: () => { if (send({ type: 'LEAVE' })) resetRound() }, intro, opponent, pending, connected, connectionLabel,
  }
}

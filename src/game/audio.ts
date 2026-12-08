type Note = { hz: number; delay: number; duration: number; level: number }

const cues = {
  matchFound: [
    { hz: 349, delay: 0, duration: .16, level: .05 },
    { hz: 523, delay: .12, duration: .23, level: .055 },
  ],
  opponent: [{ hz: 310, delay: 0, duration: .07, level: .022 }],
  victory: [
    { hz: 523, delay: 0, duration: .26, level: .055 },
    { hz: 659, delay: .115, duration: .28, level: .052 },
    { hz: 784, delay: .225, duration: .34, level: .042 },
  ],
  defeat: [
    { hz: 440, delay: 0, duration: .21, level: .046 },
    { hz: 349, delay: .13, duration: .31, level: .045 },
  ],
  draw: [
    { hz: 440, delay: 0, duration: .20, level: .044 },
    { hz: 440, delay: .15, duration: .26, level: .042 },
  ],
  select: [{ hz: 540, delay: 0, duration: .055, level: .036 }],
  remove: [{ hz: 360, delay: 0, duration: .062, level: .030 }],
  shuffle: [
    { hz: 390, delay: 0, duration: .05, level: .035 },
    { hz: 460, delay: .04, duration: .06, level: .03 },
    { hz: 510, delay: .08, duration: .05, level: .024 },
  ],
  accepted: [
    { hz: 523, delay: 0, duration: .18, level: .075 },
    { hz: 659, delay: .065, duration: .22, level: .06 },
    { hz: 784, delay: .112, duration: .20, level: .034 },
  ],
  invalid: [{ hz: 165, delay: 0, duration: .14, level: .065 }],
  duplicate: [
    { hz: 290, delay: 0, duration: .07, level: .036 },
    { hz: 290, delay: .08, duration: .07, level: .030 },
  ],
  start: [
    { hz: 392, delay: 0, duration: .13, level: .052 },
    { hz: 587, delay: .08, duration: .19, level: .044 },
  ],
  countdown: [{ hz: 440, delay: 0, duration: .085, level: .035 }],
  final: [{ hz: 330, delay: 0, duration: .10, level: .041 }],
  expired: [
    { hz: 392, delay: 0, duration: .20, level: .061 },
    { hz: 262, delay: .13, duration: .28, level: .047 },
  ],
} satisfies Record<string, Note[]>

export type SoundCue = keyof typeof cues

export class RoundAudio {
  private context: AudioContext | undefined
  private volume: GainNode | undefined
  private muted = false
  private revision = 0
  private active = new Set<OscillatorNode>()

  unlock() {
    if (this.muted || !('AudioContext' in globalThis)) return undefined
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.volume = this.context.createGain()
        this.volume.connect(this.context.destination)
      }
      return this.context.state === 'running' ? undefined : this.context.resume()
    } catch {
      return undefined
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.volume && this.context) this.volume.gain.setValueAtTime(muted ? 0 : 1, this.context.currentTime)
  }

  play(cue: SoundCue, gesture = false) {
    if (this.muted) return
    const pending = gesture ? this.unlock() : undefined
    const revision = this.revision
    if (pending) void pending.then(() => {
      if (revision === this.revision) this.schedule(cue)
    }).catch(() => {})
    else this.schedule(cue)
  }

  private schedule(cue: SoundCue) {
    const context = this.context
    const volume = this.volume
    if (this.muted || !context || !volume || context.state !== 'running') return
    for (const { hz, delay, duration, level } of cues[cue]) {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      const start = context.currentTime + delay
      oscillator.type = 'sine'
      oscillator.frequency.value = hz
      envelope.gain.setValueAtTime(.001, start)
      envelope.gain.exponentialRampToValueAtTime(level, start + .009)
      envelope.gain.exponentialRampToValueAtTime(.001, start + duration)
      oscillator.connect(envelope).connect(volume)
      this.active.add(oscillator)
      oscillator.onended = () => {
        this.active.delete(oscillator)
        oscillator.disconnect()
        envelope.disconnect()
      }
      oscillator.start(start)
      oscillator.stop(start + duration + .005)
    }
  }

  stop() {
    this.revision++
    for (const oscillator of this.active) oscillator.stop()
    this.active.clear()
  }

  close() {
    this.stop()
    if (this.context) void this.context.close().catch(() => {})
    this.context = undefined
    this.volume = undefined
  }
}

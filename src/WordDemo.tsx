'use client'

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { activeGuest } from './activeGuest'

const RACK = [...'MATESR']
const WORD = [...'STREAM']

export function WordDemo({ points }: { points: number }) {
  const [play, setPlay] = useState(0)
  const score = points.toLocaleString('en-US')

  useEffect(() => {
    const active = activeGuest()
    if (!new URLSearchParams(location.search).has('home') && active) {
      location.replace(active.room ? `/play/friends/?room=${encodeURIComponent(active.room)}` : '/play/')
    }
  }, [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const interval = window.setInterval(() => {
      setPlay((value) => value + 1)
    }, 4200)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <figure className="word-demo">
      <div className="demo-stage" key={play} role="img" aria-label={`Example: rearrange M A T E S R to make STREAM and earn ${score} points.`}>
        <div className="demo-board" aria-hidden="true">
          {[1, 2].flatMap((row) => RACK.map((letter, column) => (
            <span className="demo-socket" key={`${row}-${letter}`} style={{ gridRow: row, gridColumn: column + 1 }} />
          )))}
          {WORD.map((letter, column) => (
            <span
              key={letter}
              className="demo-tile"
              style={{
                gridColumn: column + 1,
                '--travel': RACK.indexOf(letter) - column,
                animationDelay: `${100 + column * 65}ms`,
              } as CSSProperties}
            >
              {letter}
            </span>
          ))}
        </div>
        <div className="demo-points" aria-hidden="true"><strong>+{score}</strong><span>points</span></div>
      </div>
    </figure>
  )
}

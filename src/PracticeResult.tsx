import { useEffect, useRef, useState } from 'react'
import { findMissedWords } from './game/dictionary'
import type { Match } from './game/match'

type FinishedMatch = Extract<Match, { phase: 'finished' }>

export function PracticeResult({ result, accepted, letters, best, newBest, onReplay }: {
  result: FinishedMatch['result']
  accepted: FinishedMatch['accepted']
  letters: string
  best: number
  newBest: boolean
  onReplay: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [missed] = useState(() => findMissedWords(letters, accepted))

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className="practice-result" aria-labelledby="result-heading">
      <h2 id="result-heading" ref={heading} tabIndex={-1}>Round complete</h2>
      <div className="score-panel">
        <span>Final score</span>
        <strong className="score-value tabular-nums">{result.score.toLocaleString('en-US')}</strong>
        <span>{result.wordCount} {result.wordCount === 1 ? 'word' : 'words'}</span>
      </div>
      <p className="practice-best">{newBest ? 'New practice best' : 'Practice best'} · {best.toLocaleString('en-US')}</p>
      <button className="action result-replay" type="button" onClick={onReplay}>PLAY AGAIN</button>

      <dl className="result-highlights">
        <div><dt>Longest word</dt><dd>{result.longest?.word ?? '—'}</dd></div>
        <div><dt>Highest-scoring word</dt><dd>{result.highest ? `${result.highest.word} · ${result.highest.points.toLocaleString('en-US')}` : '—'}</dd></div>
      </dl>

      <h3>Words found</h3>
      {accepted.size ? (
        <ul className="result-words">
          {[...accepted.values()].map(({ word, points }) => (
            <li key={word}><span>{word}</span><span>{points.toLocaleString('en-US')}</span></li>
          ))}
        </ul>
      ) : <p className="result-detail">No words this round.</p>}

      {missed.length ? (
        <>
          <h3>Words you could have made</h3>
          <ul className="missed-words">{missed.map((word) => <li key={word}>{word}</li>)}</ul>
        </>
      ) : null}
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { Outcome } from './game/competitive'
import type { CompletedMatch } from './game/computer'
import type { GuestIdentity } from './game/guest-protocol'
import { PlayerIdentity } from './MatchLobby'
function WordList({ words }: { words: CompletedMatch['accepted'] }) {
  return words.size ? (
    <ul className="result-words">
      {[...words.values()].map(({ word, points }) => (
        <li key={word}><span>{word}</span><span>{points.toLocaleString('en-US')}</span></li>
      ))}
    </ul>
  ) : <p className="result-detail">No words this round.</p>
}

const outcomeLabel = { victory: 'Victory', defeat: 'Defeat', draw: 'Draw' }

export function CompetitiveResult({ player, rival, outcome, opponent, onReplay, onLobby }: {
  player: CompletedMatch
  rival: CompletedMatch
  outcome: Outcome
  opponent: GuestIdentity
  onReplay: () => void
  onLobby: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [missed, setMissed] = useState<string[]>([])
  const difference = Math.abs(player.result.score - rival.result.score).toLocaleString('en-US')
  const margin = outcome === 'draw' ? 'Scores tied' : `${outcome === 'victory' ? 'Won' : 'Lost'} by ${difference} ${difference === '1' ? 'point' : 'points'}`

  useEffect(() => {
    heading.current?.focus()
  }, [])

  useEffect(() => {
    let mounted = true
    void import('./game/dictionary').then(({ findMissedWords }) => {
      if (mounted) setMissed(findMissedWords(player.signature, player.accepted))
    }).catch(() => { /* The score and accepted words are already available. */ })
    return () => { mounted = false }
  }, [player.signature, player.accepted])

  return (
    <section className="competitive-result" aria-labelledby="competition-result">
      <div className="match-scoreboard">
        {[player, rival].map(({ id, result }, index) => (
          <div className="match-score" key={`${id}-${index}`}>
            <PlayerIdentity rival={index === 1 ? opponent : undefined} />
            <strong className="score-value tabular-nums">{result.score.toLocaleString('en-US')}</strong>
            <span className="match-word-count">{result.wordCount} {result.wordCount === 1 ? 'word' : 'words'}</span>
          </div>
        ))}
      </div>
      <div className="match-outcome">
        <h2 id="competition-result" tabIndex={-1} ref={heading}>{outcomeLabel[outcome]}</h2>
        <p>{margin}</p>
      </div>
      <button className="action result-replay" type="button" onClick={onReplay}>Play again</button>
      <div className="match-actions">
        <button className="control" type="button" onClick={onLobby}>Return to lobby</button>
      </div>
      <details className="competition-breakdown">
        <summary>View word breakdown</summary>
        <div className="breakdown-columns">
          {[player, rival].map(({ id, result, accepted }, index) => (
            <section key={`${id}-${index}`} aria-label={index === 0 ? 'Your words' : `${opponent.name}’s words`}>
              <h3>{index === 0 ? 'Your words' : `${opponent.name}’s words`}</h3>
              <dl className="result-highlights">
                <div><dt>Longest</dt><dd>{result.longest?.word ?? '—'}</dd></div>
                <div><dt>Highest scoring</dt><dd>{result.highest ? `${result.highest.word} · ${result.highest.points.toLocaleString('en-US')}` : '—'}</dd></div>
              </dl>
              <WordList words={accepted} />
            </section>
          ))}
        </div>
        {missed.length ? (
          <>
            <h3>Words you could have made</h3>
            <ul className="missed-words">{missed.map((word) => <li key={word}>{word}</li>)}</ul>
          </>
        ) : null}
      </details>
    </section>
  )
}

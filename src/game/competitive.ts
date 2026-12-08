export type Outcome = 'victory' | 'defeat' | 'draw'

export function decideOutcome(playerScore: number, computerScore: number): Outcome {
  if (playerScore === computerScore) return 'draw'
  return playerScore > computerScore ? 'victory' : 'defeat'
}

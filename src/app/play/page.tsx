import type { Metadata } from 'next'
import { Arena } from '../../Arena'

export const metadata: Metadata = {
  title: 'Anagrams Practice',
  description: 'Practice building words in the Gramzy arena with a fresh six-letter rack and a sixty-second timer.',
  alternates: { canonical: '/play/' },
  robots: { index: false, follow: true },
}

export default function Play() {
  return <Arena />
}

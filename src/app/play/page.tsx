import type { Metadata } from 'next'
import { Arena } from '../../Arena'

export const metadata: Metadata = {
  title: 'Local Anagrams Demo',
  description: 'Practice building words in the Gramzy arena with a fixed six-letter rack and a simulated rival notification.',
  alternates: { canonical: '/play/' },
  robots: { index: false, follow: true },
}

export default function Play() {
  return <Arena />
}

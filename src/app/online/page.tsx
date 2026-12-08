import type { Metadata } from 'next'
import { Arena } from '../../Arena'

export const metadata: Metadata = {
  title: 'Online Anagrams Match',
  description: 'Find a rival and play a 60-second anagrams match on Gramzy.',
  alternates: { canonical: '/online/' },
  robots: { index: false, follow: true },
}

export default function GuestMatch() {
  return <Arena />
}

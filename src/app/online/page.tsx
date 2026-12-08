import type { Metadata } from 'next'
import { Arena } from '../../Arena'

export const metadata: Metadata = {
  title: 'Online Anagrams Match',
  description: 'Find a live Gramzy opponent, or meet Hazel if the search times out.',
  alternates: { canonical: '/online/' },
  robots: { index: false, follow: true },
}

export default function GuestMatch() {
  return <Arena />
}

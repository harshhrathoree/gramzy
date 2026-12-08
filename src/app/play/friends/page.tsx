import type { Metadata } from 'next'
import { Arena } from '../../../Arena'

export const metadata: Metadata = {
  title: 'Play Anagrams with Friends',
  description: 'Join a private Gramzy room and play a 60-second anagrams match for two to six players.',
  alternates: { canonical: '/play/friends/' },
  robots: { index: false, follow: true },
}

export default function FriendsPlay() {
  return <Arena friends />
}

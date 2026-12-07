import type { Metadata } from 'next'
import Link from 'next/link'
import { MATCH_DURATION_MS, MAX_WORD_LENGTH, MIN_WORD_LENGTH } from '../game/config'

const title = 'Gramzy – Play Free Online Anagrams'
const description = 'Play Gramzy’s free local anagrams demo. Build as many words as you can from six letters in sixty seconds, with a fixed practice rack and simulated rival activity.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Gramzy',
    title,
    description,
    images: [{ url: '/share.png', width: 1200, height: 630, alt: 'Gramzy wordmark and six golden letter tiles on forest green' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/share.png'],
  },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': 'https://gramzy.online/#website', name: 'Gramzy', url: 'https://gramzy.online/' },
    {
      '@type': 'WebApplication',
      '@id': 'https://gramzy.online/#game',
      name: 'Gramzy',
      url: 'https://gramzy.online/',
      description,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    },
  ],
}

export default function Home() {
  return (
    <main className="entry mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center text-center">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <h1 className="wordmark entry-mark">Gramzy</h1>
      <p className="entry-line">Six letters. Sixty seconds. One winner.</p>
      <Link className="action entry-action" href="/play/">Play the local anagrams demo</Link>
      <section className="entry-guide" aria-labelledby="how-to-play">
        <h2 id="how-to-play">How to play</h2>
        <p>Tap tiles to build words of {MIN_WORD_LENGTH} to {MAX_WORD_LENGTH} letters. Submit as many as you can in {MATCH_DURATION_MS / 1000} seconds. Longer words score more.</p>
        <p>The demo uses a fixed rack and a small word list. Rival activity is simulated.</p>
      </section>
    </main>
  )
}

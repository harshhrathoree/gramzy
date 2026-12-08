import type { Metadata } from 'next'
import Link from 'next/link'
import { WordDemo } from '../WordDemo'
import { MATCH_DURATION_MS, MAX_WORD_LENGTH, MIN_WORD_LENGTH, POINTS } from '../game/config'

const title = 'Gramzy – Play Free Online Anagrams'
const description = 'Play free head-to-head anagrams on Gramzy. Build words from the same six letters as your rival in sixty seconds. No account needed.'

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

const matchSeconds = MATCH_DURATION_MS / 1000

export default function Home() {
  return (
    <div className="home-page">
      <header className="home-masthead home-width">
        <a href="/" className="wordmark home-brand" aria-label="Gramzy home">Gramzy<span aria-hidden="true">.</span></a>
      </header>

      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
        <section className="home-hero home-width" aria-labelledby="home-title">
          <WordDemo points={POINTS[MAX_WORD_LENGTH] ?? 0} />
          <div className="hero-copy">
            <h1 id="home-title">Six letters. Sixty seconds.</h1>
            <p>Build words from the same six tiles as your rival. Highest score when time runs out wins.</p>
            <div className="hero-play">
              <Link className="action home-play" href="/online/?find=1">Find a Match <span aria-hidden="true">→</span></Link>
              <span>No account needed</span>
            </div>
          </div>
        </section>

        <section className="home-guide" aria-labelledby="how-to-play">
          <h2 id="how-to-play">How to play</h2>
          <ol className="rules-list">
            <li><h3>Meet your rival</h3><p>Find a match and you’ll see who you’re playing before the round starts.</p></li>
            <li><h3>Make words</h3><p>Use the shared six letters to make unique {MIN_WORD_LENGTH}–{MAX_WORD_LENGTH}-letter words in {matchSeconds} seconds.</p></li>
            <li><h3>See who won</h3><p>Your rival’s score stays hidden until time runs out.</p></li>
          </ol>
        </section>
      </main>

    </div>
  )
}

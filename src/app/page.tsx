import type { Metadata } from 'next'
import Link from 'next/link'
import { WordDemo } from '../WordDemo'
import { MATCH_DURATION_MS, MAX_WORD_LENGTH, MIN_WORD_LENGTH, POINTS } from '../game/config'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': 'https://gramzy.online/#website', name: 'Gramzy', url: 'https://gramzy.online/', inLanguage: 'en' },
    {
      '@type': 'WebApplication',
      '@id': 'https://gramzy.online/#game',
      name: 'Gramzy',
      url: 'https://gramzy.online/',
      description: 'A free multiplayer anagrams game with six shared letters and 60-second rounds.',
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      inLanguage: 'en',
      isPartOf: { '@id': 'https://gramzy.online/#website' },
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
            <p>Play free multiplayer anagrams. Build words from the same six letters as your rival and score as much as you can before time runs out.</p>
            <div className="hero-play">
              <div className="home-actions">
                <Link className="action home-play" href="/play/?find=1">Find a Match <span aria-hidden="true">→</span></Link>
                <Link className="action home-play friends-action" href="/play/friends/" prefetch={false}>Play with Friends</Link>
              </div>
              <span>No account needed</span>
            </div>
          </div>
        </section>

        <section className="home-guide" aria-labelledby="how-to-play">
          <h2 id="how-to-play">How to play</h2>
          <ol className="rules-list">
            <li className="rule-box">
              <span className="rule-step" aria-hidden="true">1</span>
              <div>
                <h3>Meet your rival</h3>
                <p>Find a match and you’ll see who you’re playing before the round starts.</p>
              </div>
            </li>
            <li className="rule-box">
              <span className="rule-step" aria-hidden="true">2</span>
              <div>
                <h3>Make words</h3>
                <p>Use the shared six letters to make unique {MIN_WORD_LENGTH}–{MAX_WORD_LENGTH}-letter words in {matchSeconds} seconds.</p>
              </div>
            </li>
            <li className="rule-box">
              <span className="rule-step" aria-hidden="true">3</span>
              <div>
                <h3>See who won</h3>
                <p>Your rival’s score stays hidden until time runs out.</p>
              </div>
            </li>
          </ol>
        </section>
      </main>

    </div>
  )
}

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
    {
      '@type': 'WebSite',
      '@id': 'https://gramzy.online/#website',
      name: 'Gramzy',
      url: 'https://gramzy.online/',
      inLanguage: 'en',
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://gramzy.online/#game-app',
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
    {
      '@type': 'VideoGame',
      '@id': 'https://gramzy.online/#videogame',
      name: 'Gramzy',
      url: 'https://gramzy.online/',
      description: 'Play competitive multiplayer anagrams online. Race against opponents or friends with six shared letters in 60-second rounds.',
      genre: ['Word Game', 'Puzzle', 'Multiplayer', 'Anagrams'],
      playMode: 'MultiPlayer',
      numberOfPlayers: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 6,
      },
      gamePlatform: ['Web Browser', 'Mobile Browser', 'Desktop'],
      applicationCategory: 'GameApplication',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://gramzy.online/#faq',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is Gramzy?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Gramzy is a free real-time competitive multiplayer anagram game where players unscramble the same six letters in 60-second rounds.',
          },
        },
        {
          '@type': 'Question',
          name: 'How do you play multiplayer anagrams on Gramzy?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Both players receive the same six jumbled letters. Form unique 3-to-6 letter English words before the 60-second timer expires. Scores are revealed at the end.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I play anagrams with friends in private rooms?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes! Click "Play with Friends" to create a private room for 2 to 6 players and share the invite link.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is Gramzy free to play without an account?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, Gramzy is completely free to play with no account, signup, or app download required.',
          },
        },
      ],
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

        <section className="home-info home-width" aria-labelledby="features-title">
          <h2 id="features-title">Game mechanics &amp; scoring</h2>
          <div className="info-grid">
            <article className="info-card">
              <h3>Scoring system</h3>
              <p>Points scale with word length. Every valid word you form from your six rack tiles rewards quick thinking:</p>
              <ul className="scoring-table">
                <li><span>3 Letters</span><strong>{POINTS[3]?.toLocaleString('en-US') ?? 100} pts</strong></li>
                <li><span>4 Letters</span><strong>{POINTS[4]?.toLocaleString('en-US') ?? 400} pts</strong></li>
                <li><span>5 Letters</span><strong>{POINTS[5]?.toLocaleString('en-US') ?? 800} pts</strong></li>
                <li><span>6 Letters (Full anagram)</span><strong>{POINTS[6]?.toLocaleString('en-US') ?? 1400} pts</strong></li>
              </ul>
            </article>

            <article className="info-card">
              <h3>Competitive suspense</h3>
              <p>Keep your focus sharp. Your rival&rsquo;s score, word count, and submissions remain hidden until the round ends. Subtle live activity cues alert you whenever an opponent scores.</p>
            </article>

            <article className="info-card">
              <h3>Two multiplayer modes</h3>
              <p>Jump into 1v1 public matchmaking with instant pairing, or create a private room with a custom room code to play with up to five friends simultaneously.</p>
            </article>
          </div>
        </section>

        <section className="home-faq home-width" aria-labelledby="faq-title">
          <h2 id="faq-title">Frequently asked questions</h2>
          <div className="faq-grid">
            <details className="faq-item">
              <summary>What is Gramzy?</summary>
              <p>Gramzy is a free, real-time multiplayer anagram game. You and your opponent get the exact same six letters and have 60 seconds to build as many valid English words as you can.</p>
            </details>
            <details className="faq-item">
              <summary>How does multiplayer matchmaking work?</summary>
              <p>Click &ldquo;Find a Match&rdquo; to instantly pair with another online player. If no rival is available within 22 seconds, an intelligent computer opponent is seamlessly assigned so you never wait.</p>
            </details>
            <details className="faq-item">
              <summary>Can I play with friends in private rooms?</summary>
              <p>Yes! Click &ldquo;Play with Friends&rdquo; to create a private room for 2 to 6 players. Share your room code or invite link so everyone can race the same letters in real time.</p>
            </details>
            <details className="faq-item">
              <summary>Is Gramzy free to play without signing up?</summary>
              <p>Gramzy is 100% free with no registration, no ads, and no download required. Just open the site and start playing instantly on mobile or desktop.</p>
            </details>
          </div>
        </section>
      </main>

      <footer className="home-footer home-width">
        <p className="footer-brand">Gramzy · Six letters. Sixty seconds. One winner.</p>
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link href="/play/?find=1">Play Public Match</Link>
          <Link href="/play/friends/">Play with Friends</Link>
        </nav>
      </footer>
    </div>
  )
}

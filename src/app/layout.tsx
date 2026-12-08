import '@fontsource/dm-serif-text/latin-400.css'
import '@fontsource/instrument-sans/latin-500.css'
import '@fontsource/instrument-sans/latin-700.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

const title = 'Gramzy – Free Multiplayer Anagrams Game | Play Online With Friends'
const description = 'Play Gramzy, a fast-paced free multiplayer anagram game. Unscramble six shared letters against rivals or friends in 60 seconds. No account needed.'
const shareImageUrl = 'https://gramzy.online/share.png'
const shareSvgUrl = 'https://gramzy.online/gramzy.svg'
const shareImage = {
  url: shareImageUrl,
  secureUrl: shareImageUrl,
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'Gramzy – Free Real-Time Multiplayer Six-Letter Anagram Game',
}
const shareSvg = {
  url: shareSvgUrl,
  secureUrl: shareSvgUrl,
  type: 'image/svg+xml',
  alt: 'Gramzy – Free Real-Time Multiplayer Six-Letter Anagram Game',
}

export const metadata: Metadata = {
  metadataBase: new URL('https://gramzy.online'),
  applicationName: 'Gramzy',
  title: { default: title, template: '%s | Gramzy' },
  description,
  keywords: [
    'multiplayer anagrams',
    'anagram game online',
    'word scramble multiplayer',
    'play anagrams with friends',
    '6 letter anagrams',
    'competitive word games',
    'free online anagram game',
    'pvp word game',
    'word race online',
    'real time word battle',
  ],
  authors: [{ name: 'Gramzy' }],
  category: 'Game',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'Gramzy',
    title,
    description,
    images: [shareImage, shareSvg],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [
      { url: shareImage.url, alt: shareImage.alt, width: 1200, height: 630 },
      { url: shareSvgUrl, alt: shareSvg.alt },
    ],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
}

export const viewport: Viewport = { themeColor: '#F8F2E5', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}

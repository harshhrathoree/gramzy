import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: [
          'Googlebot',
          'Bingbot',
          'Slurp',
          'DuckDuckBot',
          'Baiduspider',
          'YandexBot',
          'Applebot',
        ],
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'PerplexityBot',
          'Claude-Web',
          'Applebot-Extended',
          'Amazonbot',
        ],
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: [
          'GPTBot',
          'CCBot',
          'Anthropic-ai',
          'ClaudeBot',
          'Google-Extended',
          'cohere-ai',
          'Bytespider',
        ],
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: 'https://gramzy.online/sitemap.xml',
  }
}

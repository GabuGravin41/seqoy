import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://seqoy.vercel.app').replace(/\/$/, '');
const ALLOW = ['/', '/llms.txt', '/sign-in', '/sign-up'];
const DISALLOW = ['/api/', '/admin', '/mothers', '/referrals', '/surveillance', '/profile', '/my-pregnancy'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'Googlebot', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'Bingbot', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'OAI-SearchBot', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'ChatGPT-User', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'PerplexityBot', allow: ALLOW, disallow: DISALLOW },
      { userAgent: 'ClaudeBot', allow: ALLOW, disallow: DISALLOW },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

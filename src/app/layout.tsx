import React from 'react';
import type { Metadata, Viewport } from 'next';
import { DM_Sans, Fraunces, Manrope } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { TelephonyProvider } from '@/context/TelephonyContext';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-fraunces',
  display: 'swap',
});

// Every route here is either behind session auth or reads per-request session
// state — no benefit to statically prerendering at build time.
export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://seqoy.vercel.app').replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  title: 'seqoy — Maternal Early Warning & Hospital Readiness Network (Kenya)',
  description:
    'seqoy closes Delay 1 and Delay 3 in Kenyan maternal care: SMS, USSD & direct midwife outreach catch danger signs early, while live ICU, theatre, and O-negative blood readiness stops blind hospital referrals.',
  keywords: [
    'seqoy',
    'maternal early warning Kenya',
    'maternal referral network Kenya',
    'WHO Three Delays Kenya',
    'KenyaEMR FHIR R4 maternal care',
    'MOH 268 referral system',
    'hospital bed blood bank readiness Kenya',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: 'website',
    locale: 'en_KE',
    url: SITE_URL,
    siteName: 'seqoy — Maternal Early Warning & Hospital Readiness Network',
    title: 'seqoy — Maternal Early Warning & Hospital Readiness Network',
    description:
      'Closing Delay 1 and Delay 3 in Kenyan maternal care through SMS/USSD midwife triage and live hospital ICU, theatre, and blood-bank readiness.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'seqoy — Maternal Early Warning & Hospital Readiness Network',
    description:
      'Preventing blind maternal referrals in Kenya with early-warning triage and live facility readiness.',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

const seqoyJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'seqoy',
    url: SITE_URL,
    areaServed: 'KE',
    description:
      'Maternal early warning and hospital readiness coordination network built for Kenyan clinics, midwives, and referral hospitals.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'seqoy',
    url: SITE_URL,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web',
    description:
      'Closes WHO Delay 1 (early danger-sign recognition via SMS, USSD & midwife SIM triage in Swahili, English, and Somali) and Delay 3 (live ICU/HDU bed, theatre, and O-negative blood readiness with MOH 268 & KenyaEMR FHIR R4 interoperability).',
  },
];

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${dmSans.variable} ${fraunces.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('seqoy_theme');
                  var theme = saved === 'light' || saved === 'dark' ? saved : 'light';
                  document.documentElement.classList.remove('light', 'dark');
                  document.documentElement.classList.add(theme);
                } catch (e) {}
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(seqoyJsonLd) }}
        />
      </head>
      <body className="font-manrope min-h-screen bg-background text-foreground antialiased selection:bg-scarlet selection:text-white">
        <ThemeProvider>
          <AuthProvider>
            <TelephonyProvider>
              {children}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  style: {
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                  },
                }}
              />
            </TelephonyProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

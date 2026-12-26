'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-card border border-border rounded-md p-6 space-y-4 text-center">
        <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-scarlet">
          Something went wrong
        </p>
        <h1 className="text-lg font-extrabold tracking-tight text-foreground">
          We hit an unexpected error
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Your clinical data is safe. Try reloading this view, or return to the home page.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button type="button" onClick={reset} className="btn-primary text-xs">
            Try Again
          </button>
          <Link href="/" className="btn-secondary text-xs">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

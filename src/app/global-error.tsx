'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

import { isSentryEnabled } from '@/lib/sentry/state';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (isSentryEnabled()) Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: '#09090b',
          color: '#e4e4e7',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <main style={{ maxWidth: 420, margin: '15vh auto', padding: '0 1.5rem' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Something went wrong</h1>
          <p style={{ color: '#a1a1aa', lineHeight: 1.5 }}>The page failed to load. Try again.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: '1rem',
              borderRadius: 8,
              border: 0,
              background: '#fafafa',
              color: '#09090b',
              padding: '0.6rem 1rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

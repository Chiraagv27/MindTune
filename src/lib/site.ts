/** Canonical production origin. Preview hosts must not become the public site URL. */
const PRODUCTION_SITE_URL = 'https://mind-tune-red.vercel.app';

/** Public site URL for SEO. Set NEXT_PUBLIC_SITE_URL in production to override. */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== 'production') return 'http://localhost:3000';
  return PRODUCTION_SITE_URL;
}

export const SITE_NAME = 'MindTune';
export const SITE_TAGLINE = 'Speak messy. Get precision.';
export const DEFAULT_DESCRIPTION =
  'MindTune turns rough ideas—typed or spoken—into clear, reusable prompts with explanations and a personal library.';

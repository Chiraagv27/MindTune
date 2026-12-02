import type { Metadata } from 'next';

import { SharedPromptNotFound } from '@/components/share/SharedPromptNotFound';

export const metadata: Metadata = {
  title: 'Shared prompt not found',
  robots: { index: false, follow: false },
};

export default function SharedPromptMissing() {
  return <SharedPromptNotFound />;
}

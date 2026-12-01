import type { Metadata } from 'next';

import { PromptPerfectApp } from '@/components/PromptPerfectApp';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'MindTune',
  description: 'Turn a rough idea into a reusable prompt. Developer, Beginner, and Step-by-step modes, with explanations and a library.',
  path: '/',
});

export default function Home() {
  return <PromptPerfectApp />;
}

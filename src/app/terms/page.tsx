import type { Metadata } from 'next';

import { LegalDocumentLayout } from '@/components/LegalDocumentLayout';
import { TermsAndConditionsContent } from '@/content/TermsAndConditionsContent';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Service',
  description: 'Terms of Service for MindTune accounts, prompt optimization, AI output, API keys, and share links.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <LegalDocumentLayout
      title="Terms of Service"
      updated="12 December 2026"
      breadcrumbs={[
        { name: 'Home', href: '/welcome' },
        { name: 'Terms of Service', href: '/terms' },
      ]}
    >
      <TermsAndConditionsContent />
    </LegalDocumentLayout>
  );
}

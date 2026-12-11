import type { Metadata } from 'next';

import { LegalDocumentLayout } from '@/components/LegalDocumentLayout';
import { PrivacyPolicyContent } from '@/content/PrivacyPolicyContent';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'How MindTune collects, uses, shares, and deletes account data, prompts, history, and share links.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      updated="12 December 2026"
      breadcrumbs={[
        { name: 'Home', href: '/welcome' },
        { name: 'Privacy Policy', href: '/privacy' },
      ]}
    >
      <PrivacyPolicyContent />
    </LegalDocumentLayout>
  );
}

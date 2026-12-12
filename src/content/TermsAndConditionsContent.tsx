import Link from 'next/link';

const OPERATOR_NAME = 'MindTune';
const CONTACT_EMAIL = 'chiraagv62@gmail.com';

export function TermsAndConditionsContent() {
  return (
    <>
      <p className="lead text-zinc-300">
        These Terms of Service (&quot;Terms&quot;) govern your use of {OPERATOR_NAME}. By creating an account, signing
        in, or using the service, you agree to these Terms and to the Privacy Policy. If you do not agree, do not use{' '}
        {OPERATOR_NAME}.
      </p>

      <h2>1. The service</h2>
      <p>
        {OPERATOR_NAME} is an online tool that rewrites a prompt you submit. You choose a mode: Developer, Beginner, or
        Step-by-step. {OPERATOR_NAME} sends the text to an AI model and returns a revised prompt, an explanation, and a
        summary of the changes. You can keep a history of runs, save items in a library with collection names, ask
        follow-up questions about a result, create a share link, and, in browsers that support it, dictate a prompt with
        the microphone.
      </p>
      <p>
        The operator-provided model is Google Gemini. You may supply your own API key, including a key for OpenAI,
        Anthropic, or Groq, as described in the Privacy Policy. A provider is called only when a key is available for
        it.
      </p>
      <p>
        We may change, suspend, or discontinue features. Where practical, we will give notice of a major change.{' '}
        {OPERATOR_NAME} does not charge a fee for the service. If you use your own API key, that provider bills you
        under its own terms. {OPERATOR_NAME} does not process payments.
      </p>

      <h2>2. Eligibility</h2>
      <p>
        You must be at least 13 years old, and older if the law where you live sets a higher age to use this kind of
        service or to agree to these Terms. You must be able to form a binding contract, and you must not be barred from
        using the service. If you use {OPERATOR_NAME} for an organization, you confirm that you have authority to bind
        that organization.
      </p>

      <h2>3. Your account</h2>
      <ul>
        <li>You may register with an email address and a password, or with Google.</li>
        <li>You are responsible for activity on your account and for keeping your password and API keys secure.</li>
        <li>Provide accurate registration information, and keep your name and email address current in Settings.</li>
        <li>
          Tell us at {CONTACT_EMAIL} if you believe someone else has accessed your account.
        </li>
        <li>
          You may delete your account in Settings. Deletion requires you to type DELETE after a recent sign-in. It
          removes your profile and the application data described in the Privacy Policy. Information stored only in a
          browser remains until that browser data is cleared.
        </li>
      </ul>

      <h2>4. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use the service for unlawful, harmful, harassing, or fraudulent activity.</li>
        <li>
          Submit content that infringes another person&apos;s copyright, privacy, or trade secrets, or that contains
          malware.
        </li>
        <li>Probe, disrupt, or overload the service, or attempt to access another person&apos;s account.</li>
        <li>Reverse engineer or scrape the service, except where the law expressly allows it.</li>
        <li>Present AI output as a person&apos;s own writing where that presentation is deceptive or unlawful.</li>
        <li>Bypass rate limits, authentication, or a provider&apos;s restrictions.</li>
      </ul>
      <p>
        {OPERATOR_NAME} applies rate limits to optimization and to follow-up questions. We may suspend or close access
        if we reasonably believe these rules were broken, or if the account creates a risk to the service or to other
        people.
      </p>

      <h2>5. Your content</h2>
      <p>
        You keep ownership of the prompts and other content you submit. You grant {OPERATOR_NAME} a non-exclusive,
        worldwide, royalty-free license to host, process, transmit, display, and store that content only to operate the
        service. That includes generating a result, saving it to your library or history, answering a follow-up
        question, and showing a share link you create.
      </p>
      <p>
        You confirm that you have the rights needed to submit the content, and that doing so does not break the law or
        a third-party agreement.
      </p>

      <h2>6. AI output</h2>
      <p>
        <strong>AI output can be wrong, incomplete, biased, or unsuitable.</strong> Optimized prompts and explanations
        are suggestions. You decide whether to use them, and how.
      </p>
      <ul>
        <li>Do not treat {OPERATOR_NAME} as professional, medical, legal, financial, or safety advice.</li>
        <li>Review output before you rely on it, including in a production system.</li>
        <li>You are responsible for complying with the rules of any product or API where you use a prompt.</li>
      </ul>
      <p>
        The service is provided <strong>&quot;as is&quot; and &quot;as available.&quot;</strong> To the fullest extent
        the law allows, {OPERATOR_NAME} disclaims warranties of merchantability, fitness for a particular purpose, and
        non-infringement, and any warranty that the service will be uninterrupted or error-free.
      </p>

      <h2>7. Third-party providers and API keys</h2>
      <p>
        Optimization and follow-up answers are produced by third-party AI providers. Google Gemini is the provider{' '}
        {OPERATOR_NAME} is configured to use with an operator key. OpenAI, Anthropic, and Groq are available when you
        select them and a key is present. Your use of a provider is also subject to that provider&apos;s terms,
        including its acceptable use rules and any charges it bills.
      </p>
      <p>
        If you supply an API key, you are responsible for its security, for charges the provider bills to you, and for
        complying with the provider&apos;s terms. {OPERATOR_NAME} is not responsible for a provider&apos;s outage, rate
        limit, model change, or data practices outside {OPERATOR_NAME}&apos;s own systems.
      </p>

      <h2>8. Share links</h2>
      <p>
        A share link is a read-only view of one optimization. Anyone with the link can open it without an account. You
        are responsible for the content and for the people you send the link to. You can stop sharing in the
        application. Do not share confidential information unless you accept that anyone with the link can read it.
      </p>

      <h2>9. Intellectual property</h2>
      <p>
        The {OPERATOR_NAME} name, interface, and software, excluding your content, belong to the operator or the
        operator&apos;s licensors. You may not copy, modify, or distribute that branding or code except as the law
        allows or as we permit in writing.
      </p>

      <h2>10. Privacy</h2>
      <p>
        The{' '}
        <Link href="/privacy" className="text-sky-400 hover:text-sky-300">
          Privacy Policy
        </Link>{' '}
        explains how personal information is collected and used. It forms part of these Terms.
      </p>

      <h2>11. Limitation of liability</h2>
      <p>
        To the fullest extent the law allows, the operator and the operator&apos;s suppliers will not be liable for
        indirect, incidental, special, consequential, or punitive damages, or for loss of profits, data, goodwill, or
        business opportunities, arising out of your use of the service.
      </p>
      <p>
        {OPERATOR_NAME} does not charge a subscription. Our total liability for a claim relating to the service is
        limited to the greater of the amount you paid the operator for {OPERATOR_NAME} in the twelve months before the
        claim, or one hundred United States dollars (USD 100), except where the law does not allow that limit.
      </p>

      <h2>12. Indemnity</h2>
      <p>
        You will indemnify and hold harmless the operator from claims, damages, and reasonable legal expenses arising
        from your content, your use of the service, your breach of these Terms, or your violation of another
        person&apos;s rights or a provider&apos;s terms.
      </p>

      <h2>13. Termination</h2>
      <p>
        You may stop using {OPERATOR_NAME} at any time. We may suspend or end access if you break these Terms, if the
        account creates a risk, if the law requires it, or if the service is discontinued. Sections that should survive
        by their nature, including disclaimers, liability limits, indemnity, and governing law, survive termination.
      </p>

      <h2>14. Governing law</h2>
      <p>
        These Terms are governed by the laws of India. If a dispute arises, contact us first at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-sky-400 hover:text-sky-300">
          {CONTACT_EMAIL}
        </a>{' '}
        and we will try to resolve it in good faith. If we cannot, the courts of India have jurisdiction, except where
        the law gives you the right to bring a claim somewhere else.
      </p>

      <h2>15. Changes to these Terms</h2>
      <p>
        We may update these Terms. The revised version will be posted on this page, and the &quot;Last updated&quot; date
        will change. Where practical, material changes will be noted in the application or by email. Continued use after the
        update is acceptance of the revised Terms, except where the law requires a different process.
      </p>

      <h2>16. Contact</h2>
      <p>
        Questions about these Terms:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-sky-400 hover:text-sky-300">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </>
  );
}

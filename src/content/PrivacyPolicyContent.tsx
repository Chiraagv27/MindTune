import Link from 'next/link';

/** Privacy policy shown on the public site. */
const OPERATOR_NAME = 'MindTune';
const CONTACT_EMAIL = 'chiraagv62@gmail.com';

export function PrivacyPolicyContent() {
  return (
    <>
      <p className="lead text-zinc-300">
        This Privacy Policy explains what information {OPERATOR_NAME} collects, how that information is used, which
        service providers process it, and the choices you have. It is a legal document written in plain language. If a
        mandatory law conflicts with this policy, that law applies.
      </p>

      <h2>1. Who we are</h2>
      <p>
        {OPERATOR_NAME} is a web application that turns a rough idea into a clearer prompt, together with an explanation
        and a summary of the edits. The service is operated by the person you can reach at the email address below. The
        application does not identify a separate company.
      </p>
      <p>
        Privacy questions and requests:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-sky-400 hover:text-sky-300">
          {CONTACT_EMAIL}
        </a>
        .
      </p>

      <h2>2. Information we collect</h2>

      <h3>2.1 Information you provide</h3>
      <ul>
        <li>
          Account details for email and password sign-up: your email address, your password, and the name you enter.
          The name is stored as your username and display name. Passwords are handled by Supabase Auth. {OPERATOR_NAME}{' '}
          does not keep a copy of your password in its own application tables.
        </li>
        <li>
          If you choose Google sign-in, the account identifier, email address, and name that Google shares with
          Supabase so we can create or open your {OPERATOR_NAME} account.
        </li>
        <li>Prompt text you type or paste, and the transcript produced when you use the microphone.</li>
        <li>Follow-up questions about a result, and the answers.</li>
        <li>
          Library items you choose to save, including the title, collection name, original prompt, optimized prompt,
          explanation, mode, and provider.
        </li>
        <li>Optional API keys you paste in Settings.</li>
        <li>Messages you send us by email.</li>
      </ul>

      <h3>2.2 Information created when you use {OPERATOR_NAME}</h3>
      <ul>
        <li>The optimized prompt, explanation, and list of changes returned for a run.</li>
        <li>
          A history record for each successful run: the original prompt, the result, the mode (Developer, Beginner, or
          Step-by-step), the provider, the model name, character counts, the time, and a session identifier.
        </li>
        <li>A share identifier, if you create a share link for that run.</li>
        <li>
          Profile details: email address, display name, a robot avatar address, and counts derived from your history,
          such as how many optimizations you have run and which mode you use most often.
        </li>
        <li>A record that you completed sign-up, so a new account is not discarded.</li>
      </ul>

      <h3>2.3 Information collected automatically</h3>
      <ul>
        <li>Sign-in session data stored in your browser by the Supabase authentication client.</li>
        <li>
          Other values stored in your browser, including a theme preference, your analytics choice, and any API keys you
          save.
        </li>
        <li>
          Technical logs kept by the host and by Supabase, which can include IP address, browser type, and the time of a
          request.
        </li>
        <li>
          The IP address of certain requests, which {OPERATOR_NAME} reads only to apply short-lived rate limits. Those
          counters are held in server memory. The IP address is not saved on your account.
        </li>
      </ul>

      <h3>2.4 Microphone</h3>
      <p>
        In browsers that support it, you can dictate a prompt. {OPERATOR_NAME} uses the browser speech recognition API
        and receives the transcript as text. {OPERATOR_NAME} does not receive or store an audio recording. Your browser,
        or the speech service it uses, processes the audio under that browser&apos;s own terms.
      </p>

      <h2>3. How we use information</h2>
      <p>We use the information above to:</p>
      <ul>
        <li>
          Create and protect your account, including email and password sign-in, Google sign-in, password reset, and
          confirmation of an email address change.
        </li>
        <li>Optimize prompts, answer follow-up questions, and show the result.</li>
        <li>Keep your history, library, and profile, and show usage summaries in Settings.</li>
        <li>Create, display, and remove share links that you request.</li>
        <li>Apply rate limits and protect the service from abuse.</li>
        <li>Reply to messages you send us and enforce the Terms of Service.</li>
        <li>
          Record a small number of product events if you allow optional analytics and an analytics measurement ID is
          configured for the site.
        </li>
      </ul>
      <p>
        <strong>{OPERATOR_NAME} does not sell your personal information.</strong> {OPERATOR_NAME} does not use your
        prompts, library, history, or account data to train an AI model of its own.
      </p>

      <h2>4. API keys you supply</h2>
      <p>
        Settings includes an optional area where you may paste your own API key for Google Gemini, OpenAI, Anthropic, or
        Groq. If you do:
      </p>
      <ul>
        <li>
          The key is stored in local storage in that browser, on that device, in an entry that includes your account
          identifier.
        </li>
        <li>
          The key is sent to {OPERATOR_NAME} only with the request that needs it: verifying the key, optimizing a
          prompt, or asking a follow-up question.
        </li>
        <li>
          {OPERATOR_NAME} uses the key to call the provider for that request. The key is not written to your account
          record, your library, or a share link.
        </li>
        <li>You are responsible for keeping the key confidential and for revoking it with the provider if it is exposed.</li>
      </ul>
      <p>
        The operator-provided provider used to run {OPERATOR_NAME} is Google Gemini. If a Google API key is configured
        for the service, a request can run without a key from you. OpenAI, Anthropic, and Groq are called only when you
        select that provider and a key is available, either a key you supplied or a key the operator has configured for
        that provider.
      </p>

      <h2>5. AI providers</h2>
      <p>
        The text required to answer a request is sent to the provider you are using. On the default path, that provider
        is Google, through the Gemini API. The default model is Gemini 2.5 Flash. Other Gemini models may be tried if
        the first model cannot complete the request. If you select OpenAI, Anthropic, or Groq and a key is available,
        the request is sent to that provider instead.
      </p>
      <p>
        Each provider processes the text under its own terms and privacy policy. {OPERATOR_NAME} does not control
        whether a provider retains prompts or uses them under its own rules. Review the provider&apos;s terms before you
        submit confidential material.
      </p>

      <h2>6. Other service providers</h2>
      <ul>
        <li>
          <strong>Supabase</strong> provides authentication and the Postgres database that stores profiles, saved
          prompts, optimization history, questions and answers, share identifiers, and sign-up records. Password reset
          messages and email change confirmations are sent through Supabase Auth.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website and the API routes.
        </li>
        <li>
          <strong>RoboHash</strong> (robohash.org) serves profile pictures. Your browser requests the image from
          RoboHash. The image address uses a hash. It does not contain your prompt text.
        </li>
        <li>
          <strong>Analytics, if enabled.</strong> If you opt in and a measurement ID is configured, event names may be
          passed to a Google Analytics-style function already present on the page. {OPERATOR_NAME} does not bundle an
          analytics script of its own. See Section 9.
        </li>
      </ul>
      <p>
        These providers process information so we can operate {OPERATOR_NAME}. We do not authorize them to sell your
        information.
      </p>

      <h2>7. Share links</h2>
      <p>
        When you create a share link, anyone with the URL can view that optimization without an account. The page shows
        the original prompt, the optimized prompt, the explanation, the changes, the mode, and the date. The page is
        marked so search engines should not index it. The link still works for anyone who has it.
      </p>
      <p>
        You can stop sharing from the application. Deleting that history entry, or deleting your account, removes the
        shared record. Treat a share link as an unlisted address. Do not include secrets, passwords, API keys, or other
        confidential information in a prompt you share. You are responsible for who receives the link.
      </p>

      <h2>8. Retention and deletion</h2>
      <ul>
        <li>
          <strong>Library items</strong> remain until you delete them or you delete your account.
        </li>
        <li>
          <strong>History</strong>, including prompts, results, and related questions and answers, remains until you
          delete the entry or your account. Deleting an entry also removes its share link and its saved questions and
          answers.
        </li>
        <li>
          <strong>Account deletion</strong> is available in Settings. You must type DELETE, and you must have signed in
          within the previous five minutes. Deletion removes your authentication user and the associated profile,
          personal information, saved prompts, optimization history, questions and answers, share links, and the record
          that sign-up was completed.
        </li>
        <li>
          <strong>Browser storage</strong>, including API keys, remains on that device until you remove it in Settings
          or clear this site&apos;s data. Deleting your account does not erase local storage on another device.
        </li>
      </ul>
      <p>
        Vercel and Supabase may keep their own operational logs and backups for a period they control. {OPERATOR_NAME}{' '}
        does not keep a separate backup archive of your prompts.
      </p>

      <h2>9. Browser storage and analytics</h2>
      <p>
        {OPERATOR_NAME} keeps essential data in your browser so the application can sign you in and remember your
        settings. That storage is not an advertising cookie.
      </p>
      <ul>
        <li>
          <strong>Essential.</strong> The sign-in session, preferences, optional API keys, and your analytics choice.
          These are required for the features they support.
        </li>
        <li>
          <strong>Analytics (optional).</strong> Off unless you choose Accept all, or turn Analytics on in Cookie
          preferences. The choice is stored in local storage. If you allow analytics, and only if the site is configured
          with an analytics measurement ID, {OPERATOR_NAME} may record event names such as the start of sign-in or
          sign-up. If no measurement ID is configured, allowing analytics does not send those events.
        </li>
      </ul>
      <p>
        You can change the choice from the banner when it is shown, or by clearing this site&apos;s data in your browser.
        Clearing site data can sign you out and remove API keys stored on that device.
      </p>

      <h2>10. Your rights</h2>
      <p>Depending on where you live, you may have the right to:</p>
      <ul>
        <li>Access, correct, or delete personal information we hold about you.</li>
        <li>Object to or restrict certain processing.</li>
        <li>Withdraw consent for optional analytics.</li>
        <li>Lodge a complaint with a data protection authority.</li>
      </ul>
      <p>
        There is no self-serve download of your full account. You can delete library items, history entries, and your
        account in the application. To request a copy of the information we hold, or to exercise another right, email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-sky-400 hover:text-sky-300">
          {CONTACT_EMAIL}
        </a>
        . We may need to confirm that the request comes from you.
      </p>

      <h2>11. Security</h2>
      <p>
        {OPERATOR_NAME} uses HTTPS, authenticated API routes, database access controls, and the security features of its
        providers. API keys you supply are kept in your browser rather than in the account database. No online service
        is perfectly secure. Use a strong, unique password, protect your device, and do not share API keys or share
        links that contain sensitive text.
      </p>

      <h2>12. Children</h2>
      <p>
        {OPERATOR_NAME} is not directed to children under 13. We do not knowingly collect personal information from
        children under 13. If you believe a child has provided personal information, email us and we will delete the
        account as appropriate.
      </p>

      <h2>13. International processing</h2>
      <p>
        Supabase, Vercel, Google, and any other AI provider you select may process information in countries other than
        your own. Those countries may have different data protection laws. By using {OPERATOR_NAME}, you understand that
        your information will be processed where those providers operate.
      </p>

      <h2>14. Changes to this policy</h2>
      <p>
        We may update this Privacy Policy. The new version will be posted on this page, and the &quot;Last updated&quot;
        date will change. If a change is material, we will give notice in the application or by email when that is practical.
        Continued use of {OPERATOR_NAME} after the update means you accept the revised policy, except where the law
        requires a different process.
      </p>

      <h2>15. Contact</h2>
      <p>
        Email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-sky-400 hover:text-sky-300">
          {CONTACT_EMAIL}
        </a>{' '}
        for privacy questions or requests.
      </p>

      <h2>16. Related documents</h2>
      <p>
        Please also read the{' '}
        <Link href="/terms" className="text-sky-400 hover:text-sky-300">
          Terms of Service
        </Link>
        , which govern your use of {OPERATOR_NAME}.
      </p>
    </>
  );
}

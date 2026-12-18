import Link from 'next/link';

/** Privacy policy shown on the public site. */
const CONTACT_EMAIL = 'chiraagv62@gmail.com';
const SITE_URL = 'https://mind-tune-red.vercel.app';
const linkClass = 'text-sky-400 hover:text-sky-300';

export function PrivacyPolicyContent() {
  return (
    <>
      <p className="lead text-zinc-300">
        This Privacy Policy explains what information MindTune collects, how that information is used, which third-party
        service providers process it, how long information is retained, and the choices available to you.
      </p>
      <p>
        MindTune is committed to handling personal information responsibly and transparently. If a mandatory legal
        requirement conflicts with this Privacy Policy, the applicable legal requirement will prevail.
      </p>

      <h2>1. Who We Are</h2>
      <p>
        MindTune is an AI-powered web application that helps users transform rough ideas into clearer, more structured
        prompts, together with explanations and summaries of the changes.
      </p>
      <p>
        MindTune is operated by an individual and is not currently operated through a separately identified registered
        company.
      </p>
      <p>For privacy-related questions, requests, or concerns, you can contact us at:</p>
      <p>
        Email:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
      </p>

      <h2>2. Information We Collect</h2>
      <p>
        We collect information that you provide directly, information generated through your use of MindTune, and certain
        technical information collected automatically.
      </p>

      <h3>2.1 Information You Provide</h3>
      <p>Depending on how you use MindTune, we may collect:</p>
      <ul>
        <li>
          Account information: Your email address, username, and display name when you register using an email address
          and password.
        </li>
        <li>
          Google authentication information: Your account identifier, email address, and name shared by Google through
          Supabase when you use Google sign-in.
        </li>
        <li>Prompt information: Text that you type, paste, or submit for optimization.</li>
        <li>Voice input transcripts: Text generated when you use the microphone feature.</li>
        <li>Follow-up conversations: Questions you ask about optimization results and the responses generated.</li>
        <li>
          Saved library items: Titles, collection names, original prompts, optimized prompts, explanations, selected
          modes, and AI providers associated with saved items.
        </li>
        <li>API keys: Optional API keys that you provide through the Settings section.</li>
        <li>Communications: Messages and information you provide when contacting us through email.</li>
      </ul>
      <p>
        Passwords are handled by Supabase Authentication. MindTune does not store a separate copy of your password in its
        application database.
      </p>

      <h3>2.2 Information Generated Through Your Use of MindTune</h3>
      <p>When you use the service, certain information is generated and stored, including:</p>
      <ul>
        <li>Optimized prompts, explanations, and summaries of changes.</li>
        <li>
          Optimization history, including the original prompt, generated result, selected mode, provider, model name,
          character counts, timestamp, and session identifier.
        </li>
        <li>Share identifiers created when you generate shareable links.</li>
        <li>
          Profile information, including your email address, display name, avatar address, and usage statistics derived
          from your history.
        </li>
        <li>Records confirming completion of the account registration process.</li>
      </ul>

      <h3>2.3 Information Collected Automatically</h3>
      <p>Certain information is collected automatically when you access or use MindTune.</p>
      <p>This may include:</p>
      <ul>
        <li>Authentication session information stored in your browser through the Supabase authentication client.</li>
        <li>
          Browser storage values, including theme preferences, analytics preferences, and API keys you choose to save.
        </li>
        <li>
          Technical logs maintained by our hosting and authentication providers, which may include IP addresses, browser
          information, and request timestamps.
        </li>
        <li>IP addresses temporarily processed by MindTune for rate limiting and abuse prevention.</li>
      </ul>
      <p>
        IP addresses used for application-level rate limiting are held in server memory and are not stored as part of your
        account information.
      </p>

      <h3>2.4 Microphone and Voice Input</h3>
      <p>
        MindTune allows you to dictate prompts through microphone input in supported browsers and devices.
      </p>
      <p>
        This functionality uses the browser&apos;s speech recognition capabilities. MindTune receives the resulting text
        transcript rather than an audio recording.
      </p>
      <p>
        MindTune does not receive or store an audio recording through this feature. Your browser or the speech recognition
        service it uses may process audio under its own terms and privacy practices.
      </p>

      <h2>3. How We Use Your Information</h2>
      <p>We use collected information for the following purposes:</p>
      <ul>
        <li>
          Account management: Creating and maintaining accounts, processing authentication, handling password resets, and
          confirming email address changes.
        </li>
        <li>
          Prompt optimization: Processing submitted prompts and generating optimized results, explanations, and summaries.
        </li>
        <li>
          Follow-up interactions: Processing questions and generating responses related to previous optimization results.
        </li>
        <li>Personalization: Maintaining your history, saved library, collections, and profile information.</li>
        <li>Usage information: Displaying statistics and summaries related to your activity within MindTune.</li>
        <li>Sharing: Creating, displaying, and removing shareable optimization links at your request.</li>
        <li>Security: Applying rate limits, detecting misuse, and protecting the service against unauthorized access.</li>
        <li>Communication: Responding to inquiries, support requests, and other messages.</li>
        <li>
          Analytics: Recording limited product usage events when you explicitly enable optional analytics and an analytics
          measurement ID is configured for the website.
        </li>
      </ul>
      <p>
        We process information only for purposes reasonably connected to operating, maintaining, securing, and providing
        the features of MindTune, subject to applicable law.
      </p>

      <h3>Our Approach to User Data</h3>
      <p>MindTune does not sell your personal information.</p>
      <p>
        MindTune does not use your prompts, optimization history, saved library, or account information to train an AI
        model of its own.
      </p>
      <p>
        However, when you use an integrated third-party AI provider, your submitted information may be processed by that
        provider under its own terms and privacy policy.
      </p>

      <h2>4. API Keys You Provide</h2>
      <p>
        MindTune provides an optional section in Settings where you can configure your own API keys for supported AI
        providers, including:
      </p>
      <ul>
        <li>Google Gemini</li>
        <li>OpenAI</li>
        <li>Anthropic</li>
        <li>Groq</li>
      </ul>
      <p>If you choose to provide an API key, the following practices apply:</p>
      <ul>
        <li>Your API key is stored in your browser&apos;s local storage on that device.</li>
        <li>The stored entry includes your MindTune account identifier.</li>
        <li>
          Your API key is sent to MindTune only when a request requires it, such as key verification, prompt optimization,
          or a follow-up question.
        </li>
        <li>MindTune uses the supplied key to authenticate the relevant request with the selected AI provider.</li>
        <li>
          Your API key is not stored in your MindTune account database, saved library, optimization history, or shareable
          links.
        </li>
      </ul>
      <p>Google Gemini is the default provider configured for MindTune through an operator-provided API key.</p>
      <p>If a Google API key is configured for the service, you may use Gemini without supplying your own key.</p>
      <p>
        Other supported providers may be available through an API key supplied by you or an API key configured by the
        operator, depending on the provider configuration.
      </p>
      <p>
        You are responsible for maintaining the confidentiality of your API keys. If you believe a key has been exposed or
        compromised, you should revoke it through the relevant provider.
      </p>
      <p>
        <strong>Important:</strong> Removing your MindTune account does not automatically remove API keys stored in browser
        local storage on other devices. You can remove those keys through Settings or by clearing the relevant website data
        in your browser.
      </p>

      <h2>5. Third-Party AI Providers</h2>
      <p>
        MindTune uses third-party artificial intelligence providers to process optimization requests and follow-up
        questions.
      </p>
      <p>The information required to fulfill your request is transmitted to the provider selected for that request.</p>

      <h3>Supported AI Providers</h3>

      <h3>Google Gemini</h3>
      <p>Google Gemini is the default AI provider used by MindTune through an operator-provided API key.</p>
      <p>
        The default model is Gemini 2.5 Flash. Other Gemini models may be attempted if the initial model cannot complete a
        request.
      </p>

      <h3>OpenAI</h3>
      <p>
        OpenAI may process your submitted prompts and follow-up questions when you select an OpenAI model and the required
        API credentials are available.
      </p>

      <h3>Anthropic</h3>
      <p>
        Anthropic may process your submitted prompts and follow-up questions when you select an Anthropic model and the
        required API credentials are available.
      </p>

      <h3>Groq</h3>
      <p>
        Groq may process your submitted prompts and follow-up questions when you select a Groq model and the required API
        credentials are available.
      </p>

      <h3>Third-Party Data Processing</h3>
      <p>
        Each provider processes submitted information according to its own terms of service, privacy policy, and data
        handling practices.
      </p>
      <p>
        MindTune does not control the independent data retention, processing, or model usage practices of these providers.
      </p>
      <p>
        We recommend reviewing the applicable provider&apos;s privacy policy and terms before submitting confidential,
        sensitive, or proprietary information.
      </p>
      <p>Relevant provider websites:</p>
      <ul>
        <li>
          Google:{' '}
          <a href="https://policies.google.com/privacy" className={linkClass} target="_blank" rel="noopener noreferrer">
            https://policies.google.com/privacy
          </a>
        </li>
        <li>
          OpenAI:{' '}
          <a
            href="https://openai.com/policies/privacy-policy"
            className={linkClass}
            target="_blank"
            rel="noopener noreferrer"
          >
            https://openai.com/policies/privacy-policy
          </a>
        </li>
        <li>
          Anthropic:{' '}
          <a
            href="https://www.anthropic.com/legal/privacy"
            className={linkClass}
            target="_blank"
            rel="noopener noreferrer"
          >
            https://www.anthropic.com/legal/privacy
          </a>
        </li>
        <li>
          Groq:{' '}
          <a href="https://groq.com/privacy-policy/" className={linkClass} target="_blank" rel="noopener noreferrer">
            https://groq.com/privacy-policy/
          </a>
        </li>
      </ul>

      <h2>6. Other Third-Party Service Providers</h2>
      <p>MindTune relies on external services to provide its functionality and maintain its infrastructure.</p>
      <p>The services currently used include:</p>

      <h3>Supabase</h3>
      <p>Supabase provides authentication and the PostgreSQL database used by MindTune.</p>
      <p>
        It stores information such as account profiles, saved prompts, optimization history, follow-up questions and
        answers, share identifiers, and account registration records.
      </p>
      <p>Supabase Authentication also handles password reset messages and email address change confirmations.</p>
      <p>
        Website:{' '}
        <a href="https://supabase.com/privacy" className={linkClass} target="_blank" rel="noopener noreferrer">
          https://supabase.com/privacy
        </a>
      </p>

      <h3>Vercel</h3>
      <p>Vercel hosts the MindTune website and its API routes.</p>
      <p>
        It may process technical information associated with website requests, infrastructure operations, and service
        delivery.
      </p>
      <p>
        Website:{' '}
        <a
          href="https://vercel.com/legal/privacy-policy"
          className={linkClass}
          target="_blank"
          rel="noopener noreferrer"
        >
          https://vercel.com/legal/privacy-policy
        </a>
      </p>

      <h3>RoboHash</h3>
      <p>RoboHash provides profile avatar images.</p>
      <p>
        Your browser requests avatar images directly from RoboHash. The image address uses a hash and does not contain your
        prompt text.
      </p>
      <p>
        Website:{' '}
        <a href="https://robohash.org/" className={linkClass} target="_blank" rel="noopener noreferrer">
          https://robohash.org/
        </a>
      </p>

      <h3>Gravatar</h3>
      <p>
        If a RoboHash avatar image fails to load, your browser may request a fallback image from Gravatar using an MD5 hash
        of your account email address. That request does not include your prompt text or other MindTune content.
      </p>
      <p>
        Website:{' '}
        <a href="https://gravatar.com/privacy" className={linkClass} target="_blank" rel="noopener noreferrer">
          https://gravatar.com/privacy
        </a>
      </p>

      <h3>Analytics Services</h3>
      <p>
        If you enable optional analytics and an analytics measurement ID is configured, limited product event information
        may be passed to an analytics function already present on the website.
      </p>
      <p>MindTune does not bundle a separate analytics script of its own.</p>
      <p>Further information is provided in Section 9.</p>
      <p>
        These providers process information to support the operation of MindTune. Their independent processing practices
        are governed by their respective terms and privacy policies.
      </p>

      <h2>7. Shareable Links</h2>
      <p>MindTune allows you to create shareable links for individual optimization results.</p>
      <p>
        When you generate a shareable link, the selected optimization becomes accessible to anyone who possesses the URL.
      </p>
      <p>The shared page may display:</p>
      <ul>
        <li>Your original prompt.</li>
        <li>The optimized prompt.</li>
        <li>The generated explanation.</li>
        <li>The summary of changes.</li>
        <li>The selected optimization mode.</li>
        <li>The date associated with the optimization.</li>
      </ul>
      <p>Recipients do not need a MindTune account to access a shared result.</p>
      <p>
        Share pages are marked with instructions intended to prevent search engine indexing. However, this does not make
        the content private. Anyone who obtains the link may access it.
      </p>
      <p>
        You can disable sharing through the application. Deleting the associated history entry or deleting your MindTune
        account also removes the corresponding shared record.
      </p>
      <p>
        We recommend avoiding the inclusion of passwords, API keys, confidential information, or other sensitive material
        in prompts that you intend to share.
      </p>
      <p>You are responsible for deciding what information you share and who receives access to it.</p>

      <h2>8. Data Retention and Deletion</h2>
      <p>
        MindTune retains information for as long as necessary to provide the service or until you delete the relevant
        information or your account, subject to applicable legal requirements.
      </p>
      <p>The following practices apply:</p>

      <h3>Library Items</h3>
      <p>
        Saved library items remain associated with your account until you delete them or delete your account.
      </p>

      <h3>Optimization History</h3>
      <p>
        Optimization history, including original prompts, generated results, and related follow-up questions and answers,
        remains available until you delete the relevant history entry or your account.
      </p>
      <p>
        Deleting a history entry also removes its associated share link and saved follow-up questions and answers.
      </p>

      <h3>Account Deletion</h3>
      <p>You can delete your account through the Settings section.</p>
      <p>For security purposes, the deletion process requires:</p>
      <ul>
        <li>Recent authentication, with a sign-in within the previous five minutes.</li>
        <li>Confirmation by entering the word DELETE.</li>
      </ul>
      <p>After successful deletion, MindTune removes your authentication user and associated application records, including:</p>
      <ul>
        <li>Profile information.</li>
        <li>Personal account information.</li>
        <li>Saved library items.</li>
        <li>Optimization history.</li>
        <li>Follow-up questions and answers.</li>
        <li>Share links.</li>
        <li>Account registration completion records.</li>
      </ul>

      <h3>Browser Storage</h3>
      <p>
        Information stored locally in your browser, including API keys and preferences, may remain on your device after
        account deletion.
      </p>
      <p>
        You can remove this information through the available Settings controls or by clearing the website&apos;s data in
        your browser.
      </p>

      <h3>Third-Party Retention</h3>
      <p>
        Supabase and Vercel may retain operational logs, infrastructure records, and backups according to their respective
        retention practices.
      </p>
      <p>MindTune does not maintain a separate backup archive of your prompts.</p>
      <p>
        Deletion from MindTune does not necessarily result in the immediate deletion of information already processed or
        retained independently by third-party providers.
      </p>

      <h2>9. Browser Storage and Analytics Preferences</h2>
      <p>
        MindTune uses browser storage to support authentication, remember preferences, and provide certain application
        features.
      </p>
      <p>This storage is not used for advertising purposes.</p>

      <h3>Essential Browser Storage</h3>
      <p>Essential storage may include:</p>
      <ul>
        <li>Authentication session information.</li>
        <li>Theme preferences.</li>
        <li>API keys that you choose to save.</li>
        <li>Your analytics preference.</li>
      </ul>
      <p>These values support the functionality of the application and the features you choose to use.</p>

      <h3>Optional Analytics</h3>
      <p>
        Analytics are disabled by default unless you explicitly choose to enable them through the available Cookie
        Preferences controls.
      </p>
      <p>
        You may enable analytics by selecting Accept All or turning Analytics on through Cookie Preferences.
      </p>
      <p>
        If analytics are enabled and a measurement ID is configured, MindTune may record limited product events, such as the
        start of sign-in or sign-up.
      </p>
      <p>If no analytics measurement ID is configured, enabling analytics does not send those events.</p>

      <h3>Managing Your Preferences</h3>
      <p>
        You can change your analytics preference through the available Cookie Preferences controls when the banner is
        displayed.
      </p>
      <p>You may also clear the website&apos;s stored data through your browser settings.</p>
      <p>
        Please note that clearing website data may sign you out of MindTune and remove API keys saved on that device.
      </p>

      <h2>10. Your Privacy Rights</h2>
      <p>
        Depending on your location and applicable data protection laws, you may have certain rights regarding your personal
        information.
      </p>
      <p>These rights may include:</p>
      <ul>
        <li>Right to Access: Request information about personal data we hold about you.</li>
        <li>Right to Correction: Request correction of inaccurate or incomplete personal information.</li>
        <li>Right to Deletion: Request deletion of personal information, subject to applicable legal requirements.</li>
        <li>
          Right to Object or Restrict Processing: Request restrictions on certain types of processing where available under
          applicable law.
        </li>
        <li>Right to Withdraw Consent: Withdraw consent for optional processing, including analytics.</li>
        <li>Right to Complain: Lodge a complaint with the relevant data protection authority where applicable.</li>
      </ul>
      <p>
        MindTune currently does not provide a self-service feature to download your complete account information.
      </p>
      <p>
        You can delete individual library items, optimization history entries, and your account through the application.
      </p>
      <p>To request a copy of information held about you or exercise another applicable privacy right, contact:</p>
      <p>
        Email:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
      </p>
      <p>We may request reasonable verification to confirm your identity before processing a privacy-related request.</p>
      <p>We will handle requests in accordance with applicable legal requirements.</p>

      <h2>11. Security</h2>
      <p>MindTune takes reasonable technical and organizational measures to protect information handled through the service.</p>
      <p>These measures include:</p>
      <ul>
        <li>HTTPS encryption for data transmitted between your browser and the service.</li>
        <li>Authenticated API routes.</li>
        <li>Database access controls.</li>
        <li>Authentication and security features provided by Supabase.</li>
        <li>Browser-based storage of API keys supplied by users rather than storage in the application account database.</li>
      </ul>
      <p>
        Despite these measures, no online service or method of electronic storage can guarantee absolute security.
      </p>
      <p>
        You are responsible for using a strong, unique password, securing your devices, protecting your API keys, and
        avoiding the sharing of sensitive information through public links.
      </p>
      <p>
        If you become aware of a potential security issue involving your account, contact us at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
        .
      </p>

      <h2>12. Children&apos;s Privacy</h2>
      <p>MindTune is not directed to children under the age of 13.</p>
      <p>We do not knowingly collect personal information from children under 13.</p>
      <p>
        If we become aware that a child under 13 has provided personal information without the required authorization, we
        will take appropriate steps to address the situation, including deleting the relevant account and information where
        appropriate.
      </p>
      <p>
        If you believe that a child has provided personal information to MindTune, please contact us at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
        .
      </p>
      <p>
        This section does not override any higher age requirements or parental consent obligations imposed by applicable
        laws.
      </p>

      <h2>13. International Data Processing</h2>
      <p>
        MindTune relies on third-party infrastructure and AI providers that may process information in countries outside your
        country of residence.
      </p>
      <p>These providers may include Supabase, Vercel, Google, OpenAI, Anthropic, and Groq.</p>
      <p>
        As a result, information submitted through MindTune may be processed or stored in jurisdictions with data protection
        laws that differ from those in your country.
      </p>
      <p>
        Such processing is subject to the applicable providers&apos; terms, privacy policies, and relevant legal
        requirements.
      </p>

      <h2>14. Changes to This Privacy Policy</h2>
      <p>
        We may update this Privacy Policy from time to time to reflect changes in our services, technology, data handling
        practices, or legal obligations.
      </p>
      <p>When changes are made:</p>
      <ul>
        <li>The revised Privacy Policy will be published on this page.</li>
        <li>The &quot;Last updated&quot; date will be changed accordingly.</li>
        <li>Where reasonably practicable, material changes may also be communicated through the application or by email.</li>
      </ul>
      <p>
        If applicable law requires additional notice or consent for a particular change, we will follow the required
        process.
      </p>
      <p>
        We encourage you to review this page periodically to remain informed about how MindTune handles your information.
      </p>

      <h2>15. Contact Information</h2>
      <p>
        If you have questions, concerns, requests, or complaints regarding this Privacy Policy or the handling of your
        personal information, please contact us:
      </p>
      <p>
        Email:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
      </p>
      <p>
        Website:{' '}
        <a href={SITE_URL} className={linkClass} target="_blank" rel="noopener noreferrer">
          {SITE_URL}
        </a>
      </p>
      <p>We will make reasonable efforts to respond to privacy-related inquiries within an appropriate timeframe.</p>

      <h2>16. Related Documents</h2>
      <p>Your use of MindTune is also governed by our Terms of Service.</p>
      <p>
        Please review the{' '}
        <Link href="/terms" className={linkClass}>
          Terms of Service
        </Link>{' '}
        to understand the conditions, responsibilities, and limitations associated with using MindTune.
      </p>
      <p>
        By using MindTune, you acknowledge that you have read this Privacy Policy and understand how your information is
        collected, used, stored, and processed.
      </p>
    </>
  );
}
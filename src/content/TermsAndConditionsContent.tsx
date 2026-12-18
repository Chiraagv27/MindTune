import Link from 'next/link';

const OPERATOR_NAME = 'MindTune';
const CONTACT_EMAIL = 'chiraagv62@gmail.com';
const SITE_URL = 'https://mind-tune-red.vercel.app';
const linkClass = 'text-sky-400 hover:text-sky-300';

export function TermsAndConditionsContent() {
  return (
    <>
      <p className="lead text-zinc-300">
        These Terms of Service (&quot;Terms&quot;) govern your access to and use of {OPERATOR_NAME}, including its
        website, features, and related services. Throughout these Terms, &quot;MindTune&quot;, &quot;we&quot;,
        &quot;us&quot;, and &quot;our&quot; refer to the operator of the MindTune service.
      </p>
      <p>
        By accessing MindTune, creating an account, signing in, or using any part of the service, you acknowledge that
        you have read, understood, and agreed to these Terms and our{' '}
        <Link href="/privacy" className={linkClass}>
          Privacy Policy
        </Link>
        . If you do not agree to these Terms, you must discontinue using the service.
      </p>

      <h2>1. Description of the Service</h2>
      <p>
        MindTune is an AI-powered prompt optimization platform designed to help users improve, structure, and refine
        prompts for use with artificial intelligence models.
      </p>
      <p>The service allows users to:</p>
      <ul>
        <li>Submit prompts for optimization using available modes, including Developer, Beginner, and Step-by-step.</li>
        <li>Receive optimized prompts, explanations, and summaries of changes.</li>
        <li>Access previous optimization results through their history.</li>
        <li>Save and organize optimized prompts in a personal library using collections.</li>
        <li>Ask follow-up questions about generated results.</li>
        <li>Generate shareable links that allow others to view selected optimization results.</li>
        <li>Use microphone-based voice input in supported browsers and devices.</li>
      </ul>
      <p>
        MindTune currently uses Google Gemini through an operator-provided API key. Users may also select supported
        third-party providers, including OpenAI, Anthropic, and Groq, by supplying their own API keys. Provider
        availability depends on the configuration and availability of the relevant credentials.
      </p>
      <p>
        We reserve the right to modify, introduce, suspend, or discontinue any feature of the service. Where reasonably
        practicable, we will provide notice of significant changes.
      </p>
      <p>
        MindTune is currently provided free of charge. Users who supply their own API keys are responsible for any
        charges incurred through the respective AI providers. MindTune does not directly process payments for AI provider
        usage.
      </p>

      <h2>2. Eligibility</h2>
      <p>By using MindTune, you represent and agree that:</p>
      <ul>
        <li>
          You are at least 13 years old, or meet the higher minimum age required by applicable law in your
          jurisdiction.
        </li>
        <li>You have the legal capacity to agree to these Terms.</li>
        <li>Your use of the service is not prohibited by applicable laws or regulations.</li>
        <li>You will use MindTune in compliance with these Terms and all applicable laws.</li>
      </ul>
      <p>
        If you access MindTune on behalf of a company, organization, or other legal entity, you represent that you are
        authorized to accept these Terms on its behalf.
      </p>

      <h2>3. User Accounts and Security</h2>
      <p>Certain features of MindTune require you to create an account.</p>
      <p>You may register using an email address and password or through Google authentication.</p>
      <p>When creating and maintaining an account, you agree to:</p>
      <ul>
        <li>Provide accurate and complete registration information.</li>
        <li>Keep your account information up to date through the available account settings.</li>
        <li>Maintain the confidentiality of your password and any API keys you provide.</li>
        <li>
          Accept responsibility for activities conducted through your account, except where caused by our failure to
          meet applicable legal obligations.
        </li>
        <li>
          Notify us promptly at{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
            {CONTACT_EMAIL}
          </a>{' '}
          if you suspect unauthorized access or suspicious activity involving your account.
        </li>
      </ul>
      <p>You must not share your account credentials or knowingly allow unauthorized individuals to access your account.</p>

      <h3>Account Deletion</h3>
      <p>
        You may request deletion of your account through the account settings available within MindTune. The deletion
        process requires recent authentication and confirmation by entering the specified deletion phrase.
      </p>
      <p>
        Upon successful deletion, your profile and associated application data will be handled in accordance with the
        deletion practices described in our Privacy Policy and applicable legal requirements.
      </p>
      <p>Information stored locally in your browser may remain until you clear the relevant browser data.</p>

      <h2>4. Acceptable Use</h2>
      <p>You agree to use MindTune responsibly and only for lawful purposes.</p>
      <p>You must not:</p>
      <ul>
        <li>Use the service for unlawful, fraudulent, abusive, threatening, or harmful activities.</li>
        <li>
          Submit content that infringes intellectual property rights, violates privacy rights, or unlawfully discloses
          confidential or proprietary information.
        </li>
        <li>Upload or transmit malware, malicious code, or other harmful material.</li>
        <li>Attempt to gain unauthorized access to accounts, systems, databases, or infrastructure.</li>
        <li>Interfere with, disrupt, damage, or overload the service or its underlying infrastructure.</li>
        <li>
          Reverse engineer, decompile, copy, or attempt to extract the source code of the service, except where
          expressly permitted by applicable law.
        </li>
        <li>Scrape, harvest, or systematically collect data from the service without authorization.</li>
        <li>Circumvent authentication mechanisms, usage restrictions, or rate limits.</li>
        <li>Use the service in a manner that violates the terms or acceptable use policies of integrated third-party providers.</li>
        <li>
          Misrepresent AI-generated content in a manner that constitutes fraud, deception, or another unlawful activity.
        </li>
      </ul>
      <p>
        MindTune may enforce reasonable usage limits on prompt optimization and follow-up requests to maintain service
        availability and prevent misuse.
      </p>
      <p>
        We reserve the right to restrict, suspend, or terminate access if we reasonably believe that an account has
        violated these Terms or poses a security, legal, or operational risk.
      </p>

      <h2>5. User Content and Ownership</h2>
      <p>
        You retain ownership of the prompts, text, and other content that you submit to MindTune (&quot;User
        Content&quot;), subject to any rights belonging to third parties.
      </p>
      <p>
        By submitting User Content, you grant MindTune a non-exclusive, worldwide, royalty-free license to host, store,
        process, reproduce, transmit, and display that content solely to the extent necessary to provide, maintain, and
        secure the functionality of the service.
      </p>
      <p>This license includes processing your content to:</p>
      <ul>
        <li>Generate optimized prompts and related explanations.</li>
        <li>Store optimization results in your history and personal library.</li>
        <li>Process follow-up questions and generate related responses.</li>
        <li>Create and display shareable links when you choose to share an optimization.</li>
        <li>Maintain the technical operation, security, and reliability of the service.</li>
      </ul>
      <p>
        This license does not transfer ownership of your User Content to MindTune. It continues only for as long as
        reasonably necessary for the purposes described above, subject to applicable legal retention requirements.
      </p>
      <p>
        You represent that you own or have obtained all necessary rights and permissions to submit your User Content
        and authorize its processing through MindTune and the relevant third-party providers.
      </p>
      <p>You are responsible for the content you submit and the manner in which you use it.</p>

      <h2>6. AI-Generated Content and Limitations</h2>
      <p>
        MindTune uses third-party artificial intelligence models to generate optimized prompts, explanations, and
        responses.
      </p>
      <p>
        AI-generated content is probabilistic and may contain inaccurate, incomplete, misleading, biased, or inappropriate
        information. Results may vary depending on the selected provider, model, input, and configuration.
      </p>
      <p>You acknowledge and agree that:</p>
      <ul>
        <li>AI-generated content is provided for informational and productivity purposes only.</li>
        <li>Optimized prompts and explanations are suggestions and are not guaranteed to produce specific results.</li>
        <li>You are responsible for reviewing, validating, and evaluating all generated content before using it.</li>
        <li>MindTune does not guarantee the accuracy, reliability, originality, or suitability of AI-generated content.</li>
        <li>
          You remain responsible for complying with the terms and policies of any third-party platform or AI service
          where you use generated prompts.
        </li>
      </ul>
      <p>
        MindTune must not be relied upon as a substitute for professional medical, legal, financial, security, or other
        specialized advice.
      </p>

      <h3>Disclaimer of Warranties</h3>
      <p>
        The service and all generated content are provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis, to
        the fullest extent permitted by applicable law.
      </p>
      <p>
        We do not guarantee uninterrupted availability, error-free operation, compatibility with every device or
        browser, or the continued availability of any particular AI model or provider.
      </p>
      <p>
        To the fullest extent permitted by applicable law, we disclaim implied warranties of merchantability, fitness for
        a particular purpose, and non-infringement.
      </p>

      <h2>7. Third-Party AI Providers and API Keys</h2>
      <p>
        MindTune integrates with third-party AI providers to process optimization requests and follow-up questions.
      </p>
      <p>Supported providers include:</p>
      <ul>
        <li>Google Gemini</li>
        <li>OpenAI</li>
        <li>Anthropic</li>
        <li>Groq</li>
      </ul>
      <p>
        Google Gemini is configured through an operator-provided API key. Other supported providers may be accessed when
        users configure and supply their own API keys.
      </p>
      <p>
        Your use of these providers is subject to their respective terms of service, privacy policies, usage restrictions,
        and acceptable use policies.
      </p>
      <p>If you provide your own API key, you acknowledge that:</p>
      <ul>
        <li>You are responsible for obtaining and maintaining a valid API key.</li>
        <li>You are responsible for keeping your API key confidential and secure.</li>
        <li>
          You are responsible for all charges, usage fees, and billing obligations imposed by the relevant provider.
        </li>
        <li>You must comply with the applicable provider&apos;s terms and policies.</li>
      </ul>
      <p>
        MindTune does not control third-party providers and is not responsible for their availability, outages, rate
        limits, model changes, pricing changes, or independent data handling practices.
      </p>
      <p>
        Information submitted for AI processing may be transmitted to the selected provider as necessary to generate the
        requested results. Please refer to our{' '}
        <Link href="/privacy" className={linkClass}>
          Privacy Policy
        </Link>{' '}
        for further information about this processing.
      </p>

      <h2>8. Shareable Links</h2>
      <p>MindTune allows users to generate shareable links for individual optimization results.</p>
      <p>When you create a shareable link:</p>
      <ul>
        <li>The selected optimization becomes accessible through that link.</li>
        <li>Anyone possessing the link may view the shared content without creating a MindTune account.</li>
        <li>You are responsible for deciding what information you share and with whom.</li>
        <li>
          You must not share confidential, sensitive, personal, or proprietary information unless you are authorized to
          disclose it.
        </li>
      </ul>
      <p>You may disable an active share link through the available application controls.</p>
      <p>
        Disabling a share link prevents further access through that link, subject to technical limitations and any
        copies previously obtained by recipients.
      </p>
      <p>
        MindTune is not responsible for how recipients use, copy, distribute, or otherwise handle content that you
        voluntarily make accessible through a shareable link.
      </p>

      <h2>9. Intellectual Property Rights</h2>
      <p>
        All rights, title, and interest in MindTune, including its name, branding, interface, design, software,
        features, and underlying technology, belong to the operator or its respective licensors, except for User Content
        and third-party materials.
      </p>
      <p>
        You are granted a limited, non-exclusive, non-transferable, revocable license to access and use MindTune for its
        intended purposes, subject to these Terms.
      </p>
      <p>
        You may not reproduce, distribute, modify, commercially exploit, or create derivative works from MindTune&apos;s
        software, branding, or proprietary materials without prior written authorization, except where permitted by
        applicable law.
      </p>
      <p>Nothing in these Terms transfers ownership of MindTune&apos;s intellectual property to you.</p>

      <h2>10. Privacy and Data Protection</h2>
      <p>
        Your use of MindTune is also governed by our{' '}
        <Link href="/privacy" className={linkClass}>
          Privacy Policy
        </Link>
        .
      </p>
      <p>
        The Privacy Policy explains what information we collect, how we use and process it, how information is shared
        with third-party providers, and the measures we take to protect user information.
      </p>
      <p>
        By using MindTune, you acknowledge that your information may be processed as described in the Privacy Policy and
        in accordance with applicable data protection laws.
      </p>

      <h2>11. Limitation of Liability</h2>
      <p>
        To the maximum extent permitted by applicable law, MindTune and its operator, affiliates, licensors, and service
        providers shall not be liable for any indirect, incidental, special, consequential, exemplary, or punitive damages.
      </p>
      <p>This includes, without limitation:</p>
      <ul>
        <li>Loss of profits, revenue, business opportunities, or anticipated savings.</li>
        <li>Loss, corruption, or unauthorized disclosure of data.</li>
        <li>Business interruption or service unavailability.</li>
        <li>Reliance on inaccurate, incomplete, or unsuitable AI-generated content.</li>
        <li>Issues arising from third-party AI providers, APIs, or external services.</li>
      </ul>
      <p>
        To the maximum extent permitted by applicable law, the aggregate liability of MindTune and its operator for all
        claims arising out of or relating to the service shall not exceed the greater of:
      </p>
      <p>
        (a) The total amount paid directly to MindTune, if any, during the twelve months preceding the event giving rise
        to the claim; or
      </p>
      <p>(b) USD 100.</p>
      <p>Since MindTune is currently provided free of charge, no subscription or service fees are payable directly to MindTune.</p>
      <p>
        Nothing in these Terms excludes or limits liability that cannot legally be excluded or limited under applicable
        law.
      </p>

      <h2>12. Indemnification</h2>
      <p>
        To the extent permitted by applicable law, you agree to indemnify and hold harmless MindTune, its operator,
        affiliates, licensors, and service providers from claims, liabilities, damages, losses, costs, and reasonable
        legal expenses arising from or relating to:
      </p>
      <ul>
        <li>Your misuse of the service.</li>
        <li>Your submitted User Content.</li>
        <li>Your violation of these Terms.</li>
        <li>Your violation of applicable laws or regulations.</li>
        <li>Your infringement of third-party rights.</li>
        <li>Your violation of third-party provider terms or policies.</li>
      </ul>
      <p>
        This obligation does not apply to the extent that a claim results from our own breach of applicable law or other
        liability that cannot legally be transferred to you.
      </p>

      <h2>13. Suspension and Termination</h2>
      <p>You may discontinue using MindTune or delete your account at any time.</p>
      <p>
        We reserve the right to suspend, restrict, or terminate your access to the service, with or without prior notice
        where reasonably necessary, if:
      </p>
      <ul>
        <li>You violate these Terms.</li>
        <li>Your activities create security, legal, or operational risks.</li>
        <li>Your use threatens the stability or availability of the service.</li>
        <li>We are required to do so by applicable law or a competent authority.</li>
        <li>We decide to discontinue the service or a significant part of it.</li>
      </ul>
      <p>
        Where reasonably practicable, we may provide notice and an opportunity to address the issue before taking action.
      </p>
      <p>Upon termination, your right to access and use the service will cease.</p>
      <p>
        Provisions that by their nature should survive termination, including intellectual property rights, disclaimers,
        limitation of liability, indemnification, and governing law, shall continue to apply.
      </p>

      <h2>14. Governing Law and Dispute Resolution</h2>
      <p>
        These Terms shall be governed by and interpreted in accordance with the laws of India, without regard to
        conflict-of-law principles.
      </p>
      <p>
        If you have a complaint, concern, or dispute relating to MindTune, we encourage you to contact us first at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>{' '}
        so that we can attempt to resolve the matter amicably and in good faith.
      </p>
      <p>
        If a dispute cannot be resolved through informal discussions, it shall be subject to the jurisdiction of the
        competent courts in India, subject to any mandatory rights or protections available to you under applicable law.
      </p>

      <h2>15. Changes to These Terms</h2>
      <p>
        We may revise or update these Terms from time to time to reflect changes in our services, technology, legal
        obligations, or business practices.
      </p>
      <p>When changes are made:</p>
      <ul>
        <li>The revised Terms will be published on this page.</li>
        <li>The &quot;Last updated&quot; date will be modified accordingly.</li>
        <li>Where reasonably practicable, material changes may also be communicated through the application or by email.</li>
      </ul>
      <p>
        Your continued use of MindTune after revised Terms become effective constitutes acceptance of the updated Terms,
        except where applicable law requires additional consent or notification.
      </p>
      <p>If you do not agree with the revised Terms, you must stop using the service.</p>

      <h2>16. General Provisions</h2>
      <p>
        <strong>Entire Agreement:</strong> These Terms, together with the Privacy Policy, constitute the agreement between
        you and the operator of MindTune concerning your use of the service.
      </p>
      <p>
        <strong>Severability:</strong> If any provision of these Terms is found to be invalid or unenforceable, the
        remaining provisions will continue in full force and effect.
      </p>
      <p>
        <strong>No Waiver:</strong> Our failure to enforce any provision of these Terms shall not constitute a waiver of
        our right to enforce that provision in the future.
      </p>
      <p>
        <strong>Assignment:</strong> You may not transfer or assign your rights or obligations under these Terms without
        our prior written consent. We may assign our rights and obligations in connection with a business transfer,
        merger, restructuring, or similar transaction, subject to applicable law.
      </p>
      <p>
        <strong>Force Majeure:</strong> We shall not be responsible for delays or failures caused by circumstances beyond
        our reasonable control, including internet disruptions, infrastructure failures, natural disasters, government
        actions, or third-party service outages.
      </p>

      <h2>17. Contact Information</h2>
      <p>If you have questions, concerns, or requests regarding these Terms of Service, please contact us:</p>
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
      <p>We will make reasonable efforts to respond to inquiries within an appropriate timeframe.</p>
      <p>By accessing or using MindTune, you acknowledge that you have read and agreed to these Terms of Service.</p>
    </>
  );
}
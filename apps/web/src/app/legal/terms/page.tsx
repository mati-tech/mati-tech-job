import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Mati-Tech Jobs",
  description: "The terms governing your use of Mati-Tech Jobs.",
};

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="legal-updated">Last updated: [DATE] · Draft for review</p>

      <p>
        These Terms govern your use of Mati-Tech Jobs (the &quot;Service&quot;), operated by [LEGAL
        OPERATOR NAME] (&quot;we&quot;, &quot;us&quot;). By creating an account or using the Service
        you agree to these Terms. If you do not agree, do not use the Service.
      </p>

      <h2>1. The Service</h2>
      <p>
        Mati-Tech Jobs helps you organise your job search: build a profile from your CV, discover
        relevant roles from reviewed employer sources, and track your applications. The Service is a
        tool to assist you; it does not guarantee interviews, offers or employment.
      </p>

      <h2>2. Your account</h2>
      <p>
        You must provide accurate registration details and keep your credentials secure. You are
        responsible for activity under your account. You must be at least 16 years old, or the
        minimum age of digital consent in your country, to use the Service.
      </p>

      <h2>3. Acceptable use</h2>
      <ul>
        <li>Do not upload content you have no right to share, or anyone else&apos;s CV as your own.</li>
        <li>Do not attempt to disrupt, overload, reverse-engineer or gain unauthorised access to the Service.</li>
        <li>Do not use the Service for unlawful purposes or to harass others.</li>
      </ul>

      <h2>4. Your content</h2>
      <p>
        You retain ownership of the CVs, notes and other content you provide. You grant us the
        limited licence needed to store and process that content solely to operate the Service for
        you, as described in the <a href="/legal/privacy">Privacy Policy</a>. You can export or
        delete your content at any time.
      </p>

      <h2>5. Applications are always yours to send</h2>
      <p>
        The Service never submits an application or sends a message to an employer on your behalf
        without your explicit action. Any drafts it prepares are suggestions for you to review, edit
        and send yourself.
      </p>

      <h2>6. Paid plans</h2>
      <p>
        Some features may require a paid subscription. Prices, billing cycles and what each plan
        includes are shown on the pricing page. Subscriptions renew until cancelled; you can cancel
        at any time, effective at the end of the current billing period. Statutory withdrawal rights
        apply where required by law. [CONFIRM billing, refund and cancellation terms with counsel.]
      </p>

      <h2>7. Availability and changes</h2>
      <p>
        We work to keep the Service available but do not guarantee uninterrupted operation. We may
        change, suspend or discontinue features, and will give reasonable notice of material
        changes where practicable.
      </p>

      <h2>8. Disclaimer and liability</h2>
      <p>
        The Service is provided &quot;as is&quot; to the extent permitted by law. We are not liable
        for employment outcomes or for the accuracy, availability or content of third-party job
        listings. Nothing in these Terms excludes liability that cannot be excluded by law. [CONFIRM
        liability wording with counsel.]
      </p>

      <h2>9. Termination</h2>
      <p>
        You may stop using the Service and delete your account at any time. We may suspend or
        terminate access for breach of these Terms.
      </p>

      <h2>10. Governing law</h2>
      <p>
        These Terms are governed by the laws of [JURISDICTION], without prejudice to mandatory
        consumer-protection rules of your country of residence. Place of jurisdiction is
        [JURISDICTION], where permitted by law.
      </p>

      <h2>11. Contact</h2>
      <p>Questions about these Terms: [CONTACT EMAIL].</p>
    </>
  );
}

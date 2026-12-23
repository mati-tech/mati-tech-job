import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Mati-Tech Jobs",
  description: "How Mati-Tech Jobs collects, uses and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="legal-updated">Last updated: [DATE] · Draft for review</p>

      <p>
        This Privacy Policy explains how [LEGAL OPERATOR NAME] (&quot;we&quot;, &quot;us&quot;)
        processes personal data when you use Mati-Tech Jobs (the &quot;Service&quot;). We are the
        controller for this processing within the meaning of the EU General Data Protection
        Regulation (GDPR). Contact: [CONTACT EMAIL].
      </p>

      <h2>1. What data we process</h2>
      <ul>
        <li>
          <strong>Account data:</strong> your email address and authentication details, created
          when you register and sign in.
        </li>
        <li>
          <strong>Profile and CV data:</strong> the CV files you upload and the skills, roles and
          preferences extracted from them or that you enter yourself. Skills are extracted only by
          matching words that already appear in your own document; nothing is inferred or invented.
        </li>
        <li>
          <strong>Job-search data:</strong> the jobs you save, application statuses, notes, planned
          next actions and any HR contact details you choose to store.
        </li>
        <li>
          <strong>Technical data:</strong> basic logs needed to operate and secure the Service
          (e.g. request metadata and error reports).
        </li>
      </ul>
      <p>
        We do <strong>not</strong> ask for or store payment card numbers ourselves; if paid plans
        are offered, payments are handled by a third-party payment processor (see §4).
      </p>

      <h2>2. Why we process it, and our legal basis</h2>
      <ul>
        <li>
          <strong>To provide the Service</strong> (store your profile, match jobs, track
          applications): performance of a contract with you (Art. 6(1)(b) GDPR).
        </li>
        <li>
          <strong>To secure and maintain the Service</strong> and prevent abuse: our legitimate
          interests (Art. 6(1)(f) GDPR).
        </li>
        <li>
          <strong>To send you service or, with your consent, job-alert emails</strong>: consent
          (Art. 6(1)(a) GDPR), which you may withdraw at any time.
        </li>
      </ul>

      <h2>3. Job listings</h2>
      <p>
        Job listings shown in the Service are retrieved from employers&apos; own official career
        sources whose access and reuse terms have been reviewed. We do not display invented
        vacancies, and we never submit an application on your behalf without your explicit action.
      </p>

      <h2>4. Processors and recipients</h2>
      <p>
        We use carefully selected service providers who process data on our behalf under data
        processing agreements, including: our database and authentication provider [e.g. Supabase],
        our application hosting provider [e.g. Render], our email delivery provider [PROVIDER], and,
        for paid plans, our payment processor [e.g. Stripe]. Some providers may process data outside
        the EU/EEA; where they do, appropriate safeguards (such as EU Standard Contractual Clauses)
        are in place. [CONFIRM each provider and transfer mechanism with counsel.]
      </p>

      <h2>5. Cookies</h2>
      <p>
        We use only strictly necessary cookies required to keep you signed in and to secure the
        Service. We do not currently use advertising or third-party tracking cookies. If analytics
        or other non-essential cookies are introduced, we will ask for your consent first and update
        this policy.
      </p>

      <h2>6. Retention</h2>
      <p>
        We keep your account and profile data for as long as your account exists. Retrieved job
        listings are kept only for a limited period. When you delete your account, your personal
        data and uploaded files are deleted. [CONFIRM concrete retention periods.]
      </p>

      <h2>7. Your rights</h2>
      <p>Under the GDPR you have the right to:</p>
      <ul>
        <li>access the personal data we hold about you, and receive a copy (data portability);</li>
        <li>rectify inaccurate data and complete incomplete data;</li>
        <li>erase your data (&quot;right to be forgotten&quot;);</li>
        <li>restrict or object to certain processing;</li>
        <li>withdraw consent at any time, without affecting prior processing;</li>
        <li>lodge a complaint with a supervisory authority.</li>
      </ul>
      <p>
        You can export and delete your data directly from your account settings at any time. For any
        other request, contact [CONTACT EMAIL]. The competent supervisory authority is [AUTHORITY].
      </p>

      <h2>8. Security</h2>
      <p>
        Access to your data is restricted to your own account through row-level security, transport
        is encrypted, and uploaded files are stored privately. No system is perfectly secure, but we
        take appropriate technical and organisational measures to protect your data.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update this policy. Material changes will be communicated through the Service. The
        &quot;last updated&quot; date above reflects the current version.
      </p>
    </>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Imprint — Mati-Tech Jobs",
  description: "Provider identification (Impressum) for Mati-Tech Jobs.",
};

export default function ImprintPage() {
  return (
    <>
      <h1>Imprint</h1>
      <p className="legal-updated">Information pursuant to § 5 DDG (Germany) · Draft for review</p>

      <p>
        German law requires an easily recognisable, directly accessible provider identification
        (Impressum) for business online services. Complete the fields below with the operator&apos;s
        real details before launch, and confirm the exact requirements for your legal form with a
        lawyer.
      </p>

      <h2>Provider</h2>
      <p>
        [LEGAL OPERATOR NAME]
        <br />
        [STREET ADDRESS]
        <br />
        [POSTAL CODE, CITY]
        <br />
        [COUNTRY]
      </p>

      <h2>Represented by</h2>
      <p>[NAME OF REPRESENTATIVE / MANAGING DIRECTOR]</p>

      <h2>Contact</h2>
      <p>
        Email: [CONTACT EMAIL]
        <br />
        Phone: [PHONE, if applicable]
      </p>

      <h2>Register entry</h2>
      <p>
        [If applicable: Register court, register number, e.g. Amtsgericht … HRB …]
        <br />
        [VAT identification number pursuant to § 27a UStG, if applicable: DE…]
      </p>

      <h2>Responsible for content</h2>
      <p>[NAME AND ADDRESS of the person responsible, if different from above]</p>

      <h2>Online dispute resolution</h2>
      <p>
        The European Commission provides a platform for online dispute resolution (ODR):{" "}
        <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer">
          https://ec.europa.eu/consumers/odr
        </a>
        . We are [willing / not willing / not obliged] to participate in dispute-resolution
        proceedings before a consumer arbitration board. [CONFIRM the correct statement.]
      </p>
    </>
  );
}

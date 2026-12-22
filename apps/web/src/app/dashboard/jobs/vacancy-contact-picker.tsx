"use client";

import { useMemo, useState } from "react";
import { extractVacancyEmailContacts } from "@/lib/vacancy-contacts";

export function VacancyContactPicker() {
  const [vacancyText, setVacancyText] = useState("");
  const [selectedEmail, setSelectedEmail] = useState("");
  const contacts = useMemo(() => extractVacancyEmailContacts(vacancyText), [vacancyText]);

  function updateVacancyText(value: string) {
    setVacancyText(value);
    const next = extractVacancyEmailContacts(value);
    if (!next.some((contact) => contact.email.toLocaleLowerCase() === selectedEmail.toLocaleLowerCase())) {
      setSelectedEmail("");
    }
  }

  return (
    <div className="profile-field-grid">
      <label className="profile-field profile-field-wide">
        <span>Paste vacancy text (optional)</span>
        <textarea
          name="vacancy_text"
          rows={6}
          maxLength={20000}
          value={vacancyText}
          onChange={(event) => updateVacancyText(event.target.value)}
          placeholder="Paste the vacancy description here. Email addresses written explicitly in the text will be listed below."
        />
      </label>
      <fieldset className="profile-field profile-field-wide" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 600, marginBottom: "0.5rem" }}>Contact email from vacancy (optional)</legend>
        {contacts.length ? (
          <div role="radiogroup" aria-label="Contact email extracted from vacancy">
            {contacts.map((contact) => (
              <label key={contact.email.toLocaleLowerCase()} className="profile-field" style={{ display: "block", marginBottom: "0.75rem" }}>
                <span>
                  <input
                    type="radio"
                    name="contact_email"
                    value={contact.email}
                    checked={selectedEmail === contact.email}
                    onChange={() => setSelectedEmail(contact.email)}
                  />{" "}
                  {contact.email}
                </span>
                <small>{contact.sourceExcerpt}</small>
              </label>
            ))}
          </div>
        ) : (
          <p>{vacancyText.trim() ? "No literal email address found. Nothing is guessed or enriched." : "Paste vacancy text to review any email addresses it contains."}</p>
        )}
      </fieldset>
    </div>
  );
}

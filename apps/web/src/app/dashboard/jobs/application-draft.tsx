"use client";

import { useMemo, useState } from "react";

type ApplicationDraftProps = {
  title: string;
  company: string;
  displayName: string;
  headline: string;
  skills: string[];
};

/**
 * A review-only application draft. It composes a short message from the user's
 * own profile facts and the job they saved — nothing is invented, nothing is
 * sent. The user edits and copies it, then applies through the employer's own
 * channel themselves.
 */
function buildDraft({ title, company, displayName, headline, skills }: ApplicationDraftProps): string {
  const lines: string[] = [];
  lines.push("Dear Hiring Team,");
  lines.push("");
  lines.push(
    `I am writing to express my interest in the ${title} role at ${company}.`,
  );
  if (headline.trim()) {
    lines.push(`I work as ${headline.trim()}.`);
  }
  if (skills.length) {
    const top = skills.slice(0, 6).join(", ");
    lines.push(
      `My background includes hands-on experience with ${top}, and I am keen to bring this to your team.`,
    );
  }
  lines.push(
    "I would welcome the opportunity to discuss how I can contribute. Thank you for your time and consideration.",
  );
  lines.push("");
  lines.push("Best regards,");
  lines.push(displayName.trim() || "");
  return lines.join("\n").trimEnd();
}

export function ApplicationDraft(props: ApplicationDraftProps) {
  const initial = useMemo(() => buildDraft(props), [props]);
  const [text, setText] = useState(initial);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <details className="application-draft">
      <summary>Draft an application note</summary>
      <p className="application-draft-note">
        Generated from your profile and this job — nothing is invented and nothing is sent. Review and edit
        it, copy it, then apply through the employer’s own channel yourself.
      </p>
      <label className="profile-field">
        <span className="application-draft-label">Your draft (editable)</span>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          aria-label={`Application note draft for ${props.title} at ${props.company}`}
        />
      </label>
      <div className="application-draft-actions">
        <button type="button" className="secondary-button" onClick={copy}>
          {copied ? "Copied ✓" : "Copy draft"}
        </button>
        <button
          type="button"
          className="text-button"
          onClick={() => setText(initial)}
        >
          Reset to generated draft
        </button>
      </div>
    </details>
  );
}

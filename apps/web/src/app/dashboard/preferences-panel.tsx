"use client";

import { useMemo, useRef, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { COUNTRIES, countryName } from "@/lib/countries";
import { savePreferences } from "./profile-actions";

export type Preferences = {
  target_roles: string[];
  preferred_countries: string[];
  work_modes: string[];
  seniority_levels: string[];
  employment_types: string[];
  preferred_languages: string[];
};

const WORK_MODES = ["remote", "hybrid", "onsite"] as const;
const WORK_MODE_LABELS: Record<string, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Free-text chip input: type a value, press Enter or comma to add it. */
function TagInput({
  label,
  hint,
  placeholder,
  values,
  onChange,
}: {
  label: string;
  hint?: string;
  placeholder?: string;
  values: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function add(raw: string) {
    const token = raw.trim().replace(/,+$/, "").trim();
    if (!token) return;
    if (!values.some((v) => v.toLowerCase() === token.toLowerCase())) {
      onChange([...values, token]);
    }
    setDraft("");
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div className="pref-field">
      <span className="pref-field-label">{label}</span>
      <div className="tag-input" onClick={() => inputRef.current?.focus()}>
        {values.map((value) => (
          <span className="chip-removable" key={value}>
            {value}
            <button
              type="button"
              className="chip-x"
              aria-label={`Remove ${value}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(values.filter((v) => v !== value));
              }}
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="tag-input-field"
          aria-label={label}
          value={draft}
          placeholder={values.length ? "" : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
        />
      </div>
      {hint ? <small className="pref-field-hint">{hint}</small> : null}
    </div>
  );
}

/** Country combobox: search by name or code, click to add. Stores codes. */
function CountrySelect({
  values,
  onChange,
}: {
  values: string[];
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const selected = new Set(values.map((v) => v.toUpperCase()));
    return COUNTRIES.filter((c) => !selected.has(c.code))
      .filter(
        (c) =>
          !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [query, values]);

  function addCode(code: string) {
    if (!values.some((v) => v.toUpperCase() === code.toUpperCase())) {
      onChange([...values, code]);
    }
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  return (
    <div className="pref-field">
      <span className="pref-field-label">Preferred countries</span>
      <div className="tag-input" onClick={() => inputRef.current?.focus()}>
        {values.map((value) => (
          <span className="chip-removable" key={value}>
            {countryName(value)}
            <button
              type="button"
              className="chip-x"
              aria-label={`Remove ${countryName(value)}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(values.filter((v) => v !== value));
              }}
            >
              ×
            </button>
          </span>
        ))}
        <div className="combo">
          <input
            ref={inputRef}
            className="tag-input-field"
            aria-label="Preferred countries"
            value={query}
            placeholder={values.length ? "" : "Search countries…"}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches.length) {
                e.preventDefault();
                addCode(matches[0].code);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
          />
          {open && matches.length ? (
            <ul className="combo-menu" role="listbox">
              {matches.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    className="combo-option"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => addCode(c.code)}
                  >
                    <span>{c.name}</span>
                    <span className="combo-code">{c.code}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <small className="pref-field-hint">Pick from the list — used only to search those job markets.</small>
    </div>
  );
}

function ReadonlyRow({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="pref-row">
      <span className="pref-row-label">{label}</span>
      {values.length ? (
        <div className="fact-chips">
          {values.map((v) => (
            <span className="fact-chip" key={v}>
              {v}
            </span>
          ))}
        </div>
      ) : (
        <span className="pref-row-empty">Not set</span>
      )}
    </div>
  );
}

export function PreferencesPanel({ preferences }: { preferences: Preferences }) {
  const [editing, setEditing] = useState(false);
  const [roles, setRoles] = useState(preferences.target_roles);
  const [countries, setCountries] = useState(preferences.preferred_countries);
  const [seniority, setSeniority] = useState(preferences.seniority_levels);
  const [employment, setEmployment] = useState(preferences.employment_types);
  const [languages, setLanguages] = useState(preferences.preferred_languages);
  const [workModes, setWorkModes] = useState(preferences.work_modes);

  function reset() {
    setRoles(preferences.target_roles);
    setCountries(preferences.preferred_countries);
    setSeniority(preferences.seniority_levels);
    setEmployment(preferences.employment_types);
    setLanguages(preferences.preferred_languages);
    setWorkModes(preferences.work_modes);
  }

  function toggleMode(mode: string, on: boolean) {
    setWorkModes((prev) =>
      on ? [...new Set([...prev, mode])] : prev.filter((m) => m !== mode),
    );
  }

  if (!editing) {
    const hasAny =
      preferences.target_roles.length ||
      preferences.preferred_countries.length ||
      preferences.work_modes.length ||
      preferences.seniority_levels.length ||
      preferences.employment_types.length ||
      preferences.preferred_languages.length;

    return (
      <div className="pref-readonly">
        {hasAny ? (
          <div className="pref-rows">
            <ReadonlyRow label="Target roles" values={preferences.target_roles} />
            <ReadonlyRow
              label="Preferred countries"
              values={preferences.preferred_countries.map(countryName)}
            />
            <ReadonlyRow label="Seniority levels" values={preferences.seniority_levels} />
            <ReadonlyRow label="Employment types" values={preferences.employment_types} />
            <ReadonlyRow label="Preferred languages" values={preferences.preferred_languages} />
            <ReadonlyRow
              label="Work modes"
              values={preferences.work_modes.map((m) => WORK_MODE_LABELS[m] ?? titleCase(m))}
            />
          </div>
        ) : (
          <div className="profile-empty-state">
            <strong>No job preferences yet</strong>
            <span>Add your target roles, countries and work modes so matching knows what to look for.</span>
          </div>
        )}
        <div className="pref-actions">
          <button type="button" className="primary-button" onClick={() => setEditing(true)}>
            {hasAny ? "Edit preferences" : "Add preferences"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      action={savePreferences}
      className="profile-form"
      onSubmit={() => setEditing(false)}
    >
      <input type="hidden" name="target_roles" value={roles.join(", ")} />
      <input type="hidden" name="preferred_countries" value={countries.join(", ")} />
      <input type="hidden" name="seniority_levels" value={seniority.join(", ")} />
      <input type="hidden" name="employment_types" value={employment.join(", ")} />
      <input type="hidden" name="preferred_languages" value={languages.join(", ")} />

      <div className="pref-edit-grid">
        <TagInput
          label="Target roles"
          placeholder="Type a role, press Enter"
          values={roles}
          onChange={setRoles}
        />
        <CountrySelect values={countries} onChange={setCountries} />
        <TagInput
          label="Seniority levels"
          placeholder="e.g. Junior, Mid, Senior"
          values={seniority}
          onChange={setSeniority}
        />
        <TagInput
          label="Employment types"
          placeholder="e.g. Full-time, Contract"
          values={employment}
          onChange={setEmployment}
        />
        <TagInput
          label="Preferred languages"
          placeholder="e.g. English, German"
          values={languages}
          onChange={setLanguages}
        />
      </div>

      <fieldset className="profile-work-modes">
        <legend>Work modes</legend>
        {WORK_MODES.map((mode) => (
          <label key={mode}>
            <input
              type="checkbox"
              name="work_modes"
              value={mode}
              checked={workModes.includes(mode)}
              onChange={(e) => toggleMode(mode, e.target.checked)}
            />
            <span>{WORK_MODE_LABELS[mode]}</span>
          </label>
        ))}
      </fieldset>

      <div className="profile-form-footer">
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            reset();
            setEditing(false);
          }}
        >
          Cancel
        </button>
        <SubmitButton className="primary-button" pendingText="Saving preferences…">
          Save preferences
        </SubmitButton>
      </div>
    </form>
  );
}

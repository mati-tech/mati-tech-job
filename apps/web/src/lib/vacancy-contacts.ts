export type VacancyEmailContact = {
  email: string;
  sourceExcerpt: string;
};

/**
 * Extract only literal email addresses from user-pasted vacancy text.
 * Obfuscated forms such as "name at example dot com" are intentionally ignored.
 */
export function extractVacancyEmailContacts(text: string): VacancyEmailContact[] {
  const contacts = new Map<string, VacancyEmailContact>();
  const lines = text.split(/\r?\n/);

  for (const line of lines) {
    const matches = line.match(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+/gi) ?? [];
    for (const match of matches) {
      const email = match.replace(/[),.;:!?]+$/, "");
      if (email.length > 254 || email.length === 0) continue;
      const key = email.toLocaleLowerCase("en-US");
      if (!contacts.has(key)) {
        contacts.set(key, {
          email,
          sourceExcerpt: line.trim().slice(0, 240),
        });
      }
    }
  }

  return [...contacts.values()];
}

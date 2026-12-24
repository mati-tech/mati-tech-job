/**
 * Minimal structured error reporter.
 *
 * Today it writes a single structured line to the server/browser console, which
 * is enough to surface errors in hosting logs. It is intentionally the one
 * place errors are reported so that wiring an external sink later (e.g. Sentry,
 * once a DSN is configured) is a one-file change rather than a hunt through the
 * codebase. It never throws — reporting an error must not cause another.
 */

export interface ErrorContext {
  [key: string]: unknown;
}

export function reportError(error: unknown, context: ErrorContext = {}): void {
  try {
    const normalized =
      error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : { message: String(error) };

    const payload = {
      at: new Date().toISOString(),
      ...normalized,
      ...context,
    };

    // Seam: when an external error sink is configured, forward `payload` here.
    console.error("[mati-tech] error", JSON.stringify(payload));
  } catch {
    // Never let error reporting throw.
  }
}

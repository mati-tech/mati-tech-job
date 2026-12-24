import Link from "next/link";

const serif = "font-[family-name:var(--font-fraunces)]";

export default function LegalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="min-h-screen bg-[#0a0a0c] text-[#f3efe6]">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-7 sm:px-8">
        <Link
          href="/"
          className={`text-lg font-medium tracking-tight ${serif}`}
          aria-label="Mati-Tech Jobs home"
        >
          Mati-Tech <span className="text-[#d9bd84]">Jobs</span>
        </Link>
        <nav aria-label="Site" className="flex items-center gap-3 text-sm text-[#cdc6b6]">
          <Link href="/pricing" className="transition hover:text-[#f3efe6]">
            Pricing
          </Link>
          <Link href="/login" className="transition hover:text-[#f3efe6]">
            Sign in
          </Link>
        </nav>
      </header>

      <article className="mx-auto w-full max-w-3xl px-5 pb-20 pt-6 sm:px-8">
        <div className="mb-8 rounded-xl border border-[#c9a96a4d] bg-[#c9a96a14] p-4 text-sm leading-6 text-[#d9bd84]">
          Draft template for review. This is provided for convenience and is{" "}
          <strong>not legal advice</strong>. The operator must complete the bracketed
          placeholders and have the text reviewed by a qualified lawyer before relying on it.
        </div>
        <div className="legal-prose text-[#cdc6b6]">{children}</div>
      </article>

      <footer className="mx-auto flex w-full max-w-3xl flex-col gap-2 border-t border-[#ece4d21a] px-5 py-7 text-xs text-[#716a5e] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 Mati-Tech Jobs</span>
        <span className="flex gap-4">
          <Link href="/legal/privacy" className="transition hover:text-[#a8a295]">
            Privacy
          </Link>
          <Link href="/legal/terms" className="transition hover:text-[#a8a295]">
            Terms
          </Link>
          <Link href="/legal/imprint" className="transition hover:text-[#a8a295]">
            Imprint
          </Link>
        </span>
      </footer>
    </main>
  );
}

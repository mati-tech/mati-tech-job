import Link from "next/link";

const serif = "font-[family-name:var(--font-fraunces)]";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0c] px-5 text-center text-[#f3efe6]">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#c9a96a]">
        404
      </p>
      <h1 className={`text-3xl font-medium tracking-tight text-[#f6f2e9] sm:text-4xl ${serif}`}>
        This page could not be found.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-[#a8a295]">
        The link may be broken or the page may have moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-6 py-3 text-sm font-semibold text-[#17130a] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2cb95]"
        >
          Go home
        </Link>
        <Link
          href="/dashboard"
          className="rounded-xl border border-[#c9a96a66] px-6 py-3 text-sm font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}

"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/report-error";

const serif = "font-[family-name:var(--font-fraunces)]";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "route", digest: error.digest });
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0c] px-5 text-center text-[#f3efe6]">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#c9a96a]">
        Something went wrong
      </p>
      <h1 className={`text-3xl font-medium tracking-tight text-[#f6f2e9] sm:text-4xl ${serif}`}>
        We hit an unexpected error.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-[#a8a295]">
        The issue has been logged. You can try again, or head back and continue your job search.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-6 py-3 text-sm font-semibold text-[#17130a] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2cb95]"
        >
          Try again
        </button>
        <a
          href="/dashboard"
          className="rounded-xl border border-[#c9a96a66] px-6 py-3 text-sm font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
        >
          Back to dashboard
        </a>
      </div>
    </main>
  );
}

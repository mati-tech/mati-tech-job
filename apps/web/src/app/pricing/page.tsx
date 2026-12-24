import type { Metadata } from "next";
import Link from "next/link";

import { PLANS, PLAN_ORDER, formatPlanPrice } from "@/lib/plans";

const serif = "font-[family-name:var(--font-fraunces)]";

export const metadata: Metadata = {
  title: "Pricing — Mati-Tech Jobs",
  description:
    "Start free. Upgrade to Pro for unlimited tracking, job alerts, advanced matching and AI-assisted applications.",
};

// Billing goes live once Stripe keys are configured on the server. Until then
// the Pro call-to-action invites people to start free and be notified.
const billingEnabled = Boolean(process.env.STRIPE_SECRET_KEY);

function Check() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-0.5 h-4 w-4 flex-none text-[#d9bd84]"
      fill="currentColor"
    >
      <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.1 3.1 6.8-6.8a1 1 0 0 1 1.4 0z" />
    </svg>
  );
}

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0c] text-[#f3efe6]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-7 sm:px-8">
        <Link
          href="/"
          className={`text-lg font-medium tracking-tight ${serif}`}
          aria-label="Mati-Tech Jobs home"
        >
          Mati-Tech <span className="text-[#d9bd84]">Jobs</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-[#cdc6b6] transition hover:bg-[#ffffff0d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-4 py-2 text-sm font-semibold text-[#17130a] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2cb95]"
          >
            Create account
          </Link>
        </nav>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        <div className="max-w-2xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-[#c9a96a]">
            Simple, honest pricing
          </p>
          <h1
            className={`text-4xl font-medium leading-[1.08] tracking-tight text-[#f6f2e9] sm:text-6xl ${serif}`}
          >
            Start free.
            <span className="mt-1 block italic text-[#d9bd84]">Upgrade when it helps.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-[#a8a295]">
            Every plan keeps your data yours — export or delete it anytime, and nothing is ever
            applied to a job without you. Pro adds speed and reach for an active search.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id];
            const isPro = id === "pro";
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-8 ${
                  isPro
                    ? "border-[#c9a96a66] bg-[#15130e] shadow-[0_18px_50px_rgba(201,169,106,0.14)]"
                    : "border-[#ece4d21a] bg-[#141417]"
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className={`text-2xl font-medium text-[#f3efe6] ${serif}`}>{plan.name}</h2>
                  {isPro ? (
                    <span className="rounded-full bg-[#c9a96a1f] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#d9bd84]">
                      Most capable
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm text-[#a8a295]">{plan.tagline}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className={`text-4xl font-medium text-[#f6f2e9] ${serif}`}>
                    {formatPlanPrice(plan)}
                  </span>
                </p>

                <ul className="mt-7 flex flex-col gap-3 text-sm leading-6 text-[#cdc6b6]">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <Check />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 pt-2">
                  {isPro ? (
                    billingEnabled ? (
                      <Link
                        href="/dashboard/billing"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-6 py-3.5 text-sm font-semibold text-[#17130a] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2cb95]"
                      >
                        Upgrade to Pro
                      </Link>
                    ) : (
                      <div>
                        <span className="inline-flex w-full cursor-default items-center justify-center rounded-xl border border-[#c9a96a66] px-6 py-3.5 text-sm font-semibold text-[#d9bd84]">
                          Pro is launching soon
                        </span>
                        <p className="mt-3 text-center text-xs text-[#716a5e]">
                          Create a free account and you&apos;ll be the first to know.
                        </p>
                      </div>
                    )
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex w-full items-center justify-center rounded-xl border border-[#c9a96a66] px-6 py-3.5 text-sm font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
                    >
                      Start free
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-10 max-w-3xl text-sm leading-6 text-[#716a5e]">
          Prices are shown per month in euro and may change before billing launches. Job sources are
          enabled only after their access and reuse terms have been reviewed; availability depends on
          approved sources.
        </p>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 border-t border-[#ece4d21a] px-5 py-7 text-xs text-[#716a5e] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 Mati-Tech Jobs</span>
        <span className="flex flex-wrap gap-4">
          <Link href="/" className="transition hover:text-[#a8a295]">
            Home
          </Link>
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

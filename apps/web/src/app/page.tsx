import Link from "next/link";

const features = [
  {
    title: "Keep your profile truthful",
    description:
      "Organise your skills, experience and preferences in one private profile. Missing details stay unknown until you add them.",
  },
  {
    title: "Discover permitted opportunities",
    description:
      "Browse listings from reviewed employer sources when discovery is available. No invented vacancies or match scores.",
  },
  {
    title: "Stay on top of applications",
    description:
      "Save roles, track application statuses and keep your job search organised in one workspace.",
  },
];

const serif = "font-[family-name:var(--font-fraunces)]";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0a0a0c] text-[#f3efe6]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-7 sm:px-8">
        <Link href="/" className={`text-lg font-medium tracking-tight ${serif}`} aria-label="Mati-Tech Jobs home">
          Mati-Tech <span className="text-[#d9bd84]">Jobs</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-3">
          <Link
            href="/pricing"
            className="rounded-lg px-4 py-2 text-sm font-medium text-[#cdc6b6] transition hover:bg-[#ffffff0d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
          >
            Pricing
          </Link>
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

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
        <div className="max-w-3xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-[#c9a96a]">
            A clearer way to manage your job search
          </p>
          <h1 className={`text-5xl font-medium leading-[1.05] tracking-tight text-[#f6f2e9] sm:text-7xl ${serif}`}>
            Find your next role.
            <span className="mt-1 block italic text-[#d9bd84]">Keep every step in view.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-[#a8a295] sm:text-lg">
            Mati-Tech Jobs brings your career profile, permitted job discovery and application tracking
            together. You stay in control: your information is yours, and applications are never
            submitted without your approval.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-6 py-3.5 text-sm font-semibold text-[#17130a] shadow-[0_10px_30px_rgba(201,169,106,0.22)] transition hover:translate-y-[-1px] hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2cb95]"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-[#c9a96a66] px-6 py-3.5 text-sm font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a96a]"
            >
              Sign in
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-[#ece4d21a] bg-[#141417] p-7 transition hover:border-[#c9a96a4d]"
            >
              <h2 className={`text-xl font-medium text-[#f3efe6] ${serif}`}>{feature.title}</h2>
              <p className="mt-3 text-sm leading-6 text-[#a8a295]">{feature.description}</p>
            </article>
          ))}
        </div>

        <p className="max-w-3xl text-sm leading-6 text-[#716a5e]">
          Job sources are enabled only after their access and reuse terms have been reviewed. Availability
          depends on approved sources; we do not display sample vacancies as if they were live jobs.
        </p>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 border-t border-[#ece4d21a] px-5 py-7 text-xs text-[#716a5e] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 Mati-Tech Jobs</span>
        <span className="flex flex-wrap gap-4">
          <Link href="/pricing" className="transition hover:text-[#a8a295]">
            Pricing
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

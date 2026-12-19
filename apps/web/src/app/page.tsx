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

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Link href="/" className="text-lg font-semibold tracking-tight" aria-label="Mati-Tech Jobs home">
          Mati-Tech <span className="text-cyan-400">Jobs</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Create account
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
            A clearer way to manage your job search
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white sm:text-6xl">
            Find your next role.
            <span className="block text-cyan-300">Keep every step in view.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
            Mati-Tech Jobs brings your career profile, permitted job discovery and application tracking
            together. You stay in control: your information is yours, and applications are never
            submitted without your approval.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              Sign in
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h2 className="text-lg font-semibold text-white">{feature.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">{feature.description}</p>
            </article>
          ))}
        </div>

        <p className="max-w-3xl text-sm leading-6 text-slate-400">
          Job sources are enabled only after their access and reuse terms have been reviewed. Availability
          depends on approved sources; we do not display sample vacancies as if they were live jobs.
        </p>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 border-t border-slate-800 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 Mati-Tech Jobs</span>
        <span>Clear, user-controlled job search.</span>
      </footer>
    </main>
  );
}

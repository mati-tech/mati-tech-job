import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { signIn, signUp } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="auth-page">
      <div className="auth-top">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </Link>
        <Link className="auth-back" href="/">← Back to home</Link>
      </div>

      <section className="auth-content">
        <div className="auth-intro">
          <div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>One workspace.<br /><span>More possibilities.</span></h1>
          <p>Sign in to organize your search, prepare applications, and keep your career progress in view.</p>
          <div className="auth-points">
            <div><span>✓</span> Keep your job search organized</div>
            <div><span>✓</span> Manage multiple CV versions</div>
            <div><span>✓</span> Review every application before submission</div>
          </div>
        </div>

        <div className="auth-forms">
          {params.error === "account-delete" ? <p className="auth-alert error" role="alert">Account deletion could not be completed. Your account may still exist; sign in and retry, or contact support.</p> : null}
          {params.message === "account-deleted" ? <p className="auth-alert success" role="status">Your account and private CV files have been deleted.</p> : null}
          {params.error && params.error !== "account-delete" ? <p className="auth-alert error" role="alert">{params.error}</p> : null}
          {params.message && params.message !== "account-deleted" ? <p className="auth-alert success" role="status">{params.message}</p> : null}

          <section className="auth-card">
            <div className="auth-card-heading">
              <h2>Welcome back</h2>
              <p>Sign in to continue to your workspace.</p>
            </div>
            <form action={signIn} className="auth-form">
              <label htmlFor="signin-email">Email address</label>
              <input id="signin-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
              <label htmlFor="signin-password">Password</label>
              <input id="signin-password" name="password" type="password" autoComplete="current-password" minLength={10} maxLength={128} placeholder="At least 10 characters" required />
              <SubmitButton className="primary-button auth-submit" pendingText="Signing in…">Sign in <span>→</span></SubmitButton>
            </form>
          </section>

          <section className="auth-card signup-card">
            <div className="auth-card-heading">
              <h2>Create your account</h2>
              <p>Start free. Add your CV whenever you are ready.</p>
            </div>
            <form action={signUp} className="auth-form">
              <label htmlFor="signup-email">Email address</label>
              <input id="signup-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
              <label htmlFor="signup-password">Create password</label>
              <input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} placeholder="At least 10 characters" required />
              <SubmitButton className="secondary-button auth-submit" pendingText="Creating account…">Create account <span>→</span></SubmitButton>
            </form>
          </section>
          <p className="auth-terms">By continuing, you agree to use accurate information in your profile and applications.</p>
        </div>
      </section>
    </main>
  );
}

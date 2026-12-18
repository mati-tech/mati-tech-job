import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

// Authenticated pages require request cookies and runtime Supabase configuration.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  const claims = data?.claims;

  if (error || !claims) {
    redirect("/login");
  }

  const email =
    typeof claims.email === "string" ? claims.email : "Signed-in account";

  return (
    <main className="account-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </Link>
        <form action={signOut}>
          <button className="secondary-button signout-button" type="submit">Sign out</button>
        </form>
      </header>

      <section className="account-card">
        <div className="eyebrow">PRIVATE WORKSPACE</div>
        <h1>You’re signed in.</h1>
        <p className="account-email">{email}</p>
        <p className="account-note">
          Your account session is active. The next step is to connect your profile,
          CV library, and job preferences to the secure database.
        </p>
        <div className="account-status">
          <span className="status-dot" />
          Authentication session verified
        </div>
        <Link className="text-button account-home" href="/">Return to overview →</Link>
      </section>
    </main>
  );
}

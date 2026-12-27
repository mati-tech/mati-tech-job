import Link from "next/link";
import { notFound } from "next/navigation";

import { getAdminIdentity } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/sources", label: "Sources" },
  { href: "/admin/boards", label: "Boards" },
  { href: "/admin/listings", label: "Listings" },
];

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await getAdminIdentity();
  // Non-admins (including anonymous visitors) must not learn the area exists.
  if (!admin) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f3efe6]">
      <header className="border-b border-[#ece4d21a]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin" className={`text-lg font-medium tracking-tight ${serif}`}>
              Admin <span className="text-[#d9bd84]">console</span>
            </Link>
            <span className="rounded-full bg-[#c9a96a1f] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#d9bd84]">
              Restricted
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-[#a8a295]">
            <span className="hidden sm:inline">{admin.email}</span>
            <Link href="/dashboard" className="transition hover:text-[#f3efe6]">
              ← Back to app
            </Link>
          </div>
        </div>
        <nav className="mx-auto flex w-full max-w-6xl gap-1 px-3 pb-2 sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#cdc6b6] transition hover:bg-[#ffffff0d]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">{children}</main>
    </div>
  );
}

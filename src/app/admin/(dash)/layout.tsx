import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="text-lg font-bold tracking-tight text-brand-700">
            Tayari<span className="text-accent">.</span>{" "}
            <span className="font-semibold text-slate-700">Requests</span>
          </Link>
          <form action={signOut}>
            <button className="text-sm font-medium text-slate-500 hover:text-slate-900">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}

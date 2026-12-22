import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/admin" className="flex items-center gap-3">
            <Image
              src="/letterhead.jpeg"
              alt="Tayari — Your process, handled."
              width={1600}
              height={633}
              priority
              className="h-9 w-auto"
            />
            <span className="border-l border-slate-200 pl-3 text-sm font-semibold text-slate-700">Requests</span>
          </Link>
          <form action={signOut}>
            <button className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </>
  );
}

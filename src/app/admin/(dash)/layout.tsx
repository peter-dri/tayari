import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/admin" className="text-lg font-bold">Requests</Link>
        <form action={signOut}>
          <button className="text-sm font-medium text-slate-500 hover:text-slate-900">Sign out</button>
        </form>
      </div>
      {children}
    </div>
  );
}

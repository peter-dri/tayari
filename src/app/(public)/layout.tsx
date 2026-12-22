import Image from "next/image";
import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:py-4">
          <Link href="/" className="block w-full" aria-label="Tayari — Your process, handled.">
            <Image
              src="/letterhead.png"
              alt="Tayari — Your process, handled."
              width={1600}
              height={298}
              priority
              unoptimized
              className="block h-auto w-full"
            />
          </Link>
        </div>
        <nav className="border-t border-slate-100 bg-slate-50/60">
          <div className="mx-auto flex max-w-5xl items-center justify-end gap-6 px-4 py-2 text-sm font-medium">
            <Link href="/#services" className="text-slate-600 transition hover:text-brand-600">
              Services
            </Link>
            <Link href="/track" className="text-slate-600 transition hover:text-brand-600">
              Track
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold text-slate-800">Tayari</span>
            <span className="mx-2 text-slate-300">·</span>
            Independent coordination service — not a government agency.
          </p>
          <Link href="/terms" className="font-medium transition hover:text-brand-600">
            Terms
          </Link>
        </div>
      </footer>
    </>
  );
}

import Image from "next/image";
import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
          <Link href="/" className="shrink-0" aria-label="Tayari — Your process, handled.">
            <Image
              src="/letterhead.jpeg"
              alt="Tayari — Your process, handled."
              width={1600}
              height={633}
              priority
              className="h-9 w-auto sm:h-11"
            />
          </Link>
          <div className="flex items-center gap-3 text-sm font-medium sm:gap-5">
            <Link href="/#services" className="text-slate-600 transition hover:text-brand-600">
              Services
            </Link>
            <Link href="/track" className="text-slate-600 transition hover:text-brand-600">
              Track
            </Link>
            <Link
              href="/request"
              className="rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-brand-600/20 transition hover:bg-brand-700"
            >
              Request
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold text-slate-800">Tayari</span>
            <span className="mx-2 text-slate-300">·</span>
            Independent coordination service — not a government agency.
          </p>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/request" className="transition hover:text-brand-600">Make a request</Link>
            <Link href="/track" className="transition hover:text-brand-600">Track</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

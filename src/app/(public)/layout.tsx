import Image from "next/image";
import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-slate-200/80 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:py-4">
          <Link href="/" className="shrink-0" aria-label="Tayari — Your process, handled.">
            <Image
              src="/letterhead.jpeg"
              alt="Tayari — Your process, handled."
              width={1600}
              height={633}
              priority
              className="h-14 w-auto sm:h-20"
            />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium sm:gap-6">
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
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold text-slate-800">Tayari</span>
            <span className="mx-2 text-slate-300">·</span>
            Independent coordination service — not a government agency.
          </p>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/track" className="transition hover:text-brand-600">Track</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

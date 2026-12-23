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
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 text-sm text-slate-500">
          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600"
          >
            <Link href="/services/attachment" className="transition hover:text-brand-600">
              Attachment
            </Link>
            <Link href="/services/internship" className="transition hover:text-brand-600">
              Internship
            </Link>
            <Link href="/services/sponsors" className="transition hover:text-brand-600">
              Sponsors
            </Link>
            <Link href="/services/passport" className="transition hover:text-brand-600">
              Passport follow-up
            </Link>
            <Link href="/track" className="transition hover:text-brand-600">
              Track
            </Link>
            <Link href="/terms" className="transition hover:text-brand-600">
              Terms
            </Link>
          </nav>
          <p className="border-t border-slate-100 pt-3">
            <span className="font-semibold text-slate-800">Tayari</span>
            <span className="mx-2 text-slate-300">·</span>
            Independent coordination service — not a government agency.
          </p>
        </div>
      </footer>
    </>
  );
}

import Image from "next/image";
import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/" className="shrink-0" aria-label="Tayari — Your process, handled.">
            <Image
              src="/letterhead.jpeg"
              alt="Tayari — Your process, handled."
              width={1600}
              height={633}
              priority
              className="h-10 w-auto sm:h-12"
            />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/#services" className="text-slate-600 hover:text-slate-900">Services</Link>
            <Link href="/track" className="text-slate-600 hover:text-slate-900">Track</Link>
            <Link href="/request" className="rounded-lg bg-brand-600 px-3 py-2 text-white hover:bg-brand-700">
              Request
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-slate-500">
          <p className="font-medium text-slate-700">Tayari — Less hassle. Better connections. Real opportunities.</p>
          <p className="mt-1">We coordinate and follow up on your behalf. We are not a government agency.</p>
        </div>
      </footer>
    </>
  );
}

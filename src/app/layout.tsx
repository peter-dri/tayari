import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Tayari — Your process, handled.", template: "%s · Tayari" },
  description:
    "Tayari connects students, individuals and businesses with attachments, internships, partners, sponsors and clients. Less hassle. Better connections. Real opportunities.",
};

export const viewport: Viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-xl font-bold tracking-tight text-brand-700">
              Tayari<span className="text-accent">.</span>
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
      </body>
    </html>
  );
}

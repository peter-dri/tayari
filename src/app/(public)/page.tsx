import Link from "next/link";
import { getActiveServices } from "@/lib/services-db";
import type { ServiceIconKey } from "@/lib/services";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

const STEPS = [
  { num: "01", title: "Submit a request", body: "Share what you need in two minutes." },
  { num: "02", title: "Chat on WhatsApp", body: "We confirm the scope and plan with you." },
  { num: "03", title: "Agree & pay", body: "Pay via M-Pesa once we agree on the fee." },
  { num: "04", title: "We handle it", body: "We coordinate everything and keep you updated." },
];

function ServiceIcon({ icon }: { icon: ServiceIconKey }) {
  const cls = "h-5 w-5";
  switch (icon) {
    case "attachment":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
        </svg>
      );
    case "internship":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 13h18" />
        </svg>
      );
    case "passport":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <circle cx="12" cy="11" r="3" />
          <path d="M9 17h6" />
        </svg>
      );
    case "partners":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "sponsors":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
        </svg>
      );
    case "clients":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 4 5-6" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8" />
          <path d="M8 12h8" />
        </svg>
      );
  }
}

export default async function Home() {
  const services = await getActiveServices();

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-brand-50/50 to-slate-50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-brand-600/8 blur-3xl"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:py-22">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl sm:leading-[1.08]">
            Your process,{" "}
            <span className="bg-gradient-to-r from-brand-600 to-accent bg-clip-text text-transparent">
              handled.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Attachments, internships, partners, sponsors, and clients — tell us what you need and
            we&apos;ll coordinate it end to end.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/request" className="btn-primary">
              Make a request
              <span aria-hidden="true">→</span>
            </Link>
            {WHATSAPP_NUMBER && (
              <a
                href={whatsappLink(WHATSAPP_NUMBER, "Hello Tayari, I'd like to know more.")}
                className="btn-whatsapp"
              >
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-14 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Services</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          What do you need help with?
        </h2>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Link
              key={s.slug}
              href={`/request?service=${s.slug}`}
              className="card-hover group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600">
                    <ServiceIcon icon={s.icon} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 text-slate-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-600"
                  >
                    →
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 transition group-hover:text-brand-600">
                  {s.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.description}</p>
              </div>
              {s.who && <p className="text-xs font-medium text-brand-500">{s.who}</p>}
            </Link>
          ))}
        </div>
        {services.length === 0 && (
          <p className="mt-4 text-sm text-slate-600">
            Services are being updated. Contact us on WhatsApp.
          </p>
        )}
      </section>

      <section className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Process</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <li
                key={step.num}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5"
              >
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-accent px-2 font-mono text-xs font-bold text-white shadow-sm">
                  {step.num}
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

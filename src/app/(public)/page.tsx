import Link from "next/link";
import { getActiveServices } from "@/lib/services-db";
import {
  CANCELLATION_FEE_PERCENT,
  REFUND_BUSINESS_DAYS,
  type ServiceIconKey,
} from "@/lib/services";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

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

const SERVICE_PHRASES: Record<string, string> = {
  attachment: "an attachment",
  internship: "an internship",
  sponsors: "a student project sponsor",
  passport: "passport follow-up",
};

function formatHeroServices(services: { slug: string; name: string }[]): string {
  const labels = services.map(
    (s) => SERVICE_PHRASES[s.slug] ?? s.name.toLowerCase(),
  );
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, or ${labels[labels.length - 1]}`;
}

export default async function Home() {
  const services = await getActiveServices();
  const heroServiceText = formatHeroServices(services);
  const siteUrl = "https://www.tayari.tech";
  const description =
    "Tayari is an independent coordination service in Kenya for industrial attachments, internships, student project & campus event sponsorships, and passport follow-up.";
  const refundPercent = 100 - CANCELLATION_FEE_PERCENT;
  const faqs = [
    {
      q: "What services does Tayari offer?",
      a: "Tayari coordinates industrial attachments, internships, sponsorships for student projects and university/campus events, and follow-up on already-submitted passport applications in Kenya.",
    },
    {
      q: "Who qualifies for Tayari sponsorship sourcing?",
      a: "Sponsorship sourcing on Tayari is strictly for student projects and university/campus events only.",
    },
    {
      q: "How do fees and payments work?",
      a: "Submitting a request is free. After confirming scope and fee on WhatsApp, you pay via M-Pesa STK Push using your secure payment link (deposit to start, balance to complete).",
    },
    {
      q: "What is Tayari's cancellation and refund policy?",
      a: `Cancelling before payment is free. After payment, ${CANCELLATION_FEE_PERCENT}% of the amount paid is non-refundable and the remaining ${refundPercent}% is refunded via M-Pesa within ${REFUND_BUSINESS_DAYS} business days.`,
    },
    {
      q: "Is Tayari a government agency?",
      a: "No. Tayari is an independent coordination service and is not a government agency. Passport follow-up applies strictly to applications already submitted by the client, and Tayari never asks for eCitizen passwords.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Tayari",
        url: siteUrl,
        logo: `${siteUrl}/letterhead.png`,
        description,
        areaServed: "KE",
        ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
        ...(WHATSAPP_NUMBER
          ? {
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                availableLanguage: ["English", "Swahili"],
                url: whatsappLink(WHATSAPP_NUMBER, "Hello Tayari, I'd like to know more."),
              },
            }
          : {}),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Tayari Coordination Services",
          itemListElement: services.map((s) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: s.name,
              description: s.description,
              url: `${siteUrl}/request?service=${s.slug}`,
              areaServed: "KE",
            },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Tayari",
        url: siteUrl,
        description,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-brand-50/50 to-slate-50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-brand-600/8 blur-3xl"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-7 sm:py-9">
          <h1 className="sr-only">Tayari — Your process, handled.</h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
            {heroServiceText ? (
              <>
                Need help getting <span className="font-semibold text-slate-900">{heroServiceText}</span>? Tell us what you need — we find and coordinate it for you.
              </>
            ) : (
              <>Tell us what you need help with — we find and coordinate it for you.</>
            )}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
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
          <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
            <li className="flex items-center gap-1.5">
              <span className="text-emerald-600" aria-hidden="true">✓</span>
              Free to apply
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-emerald-600" aria-hidden="true">✓</span>
              Confirmed on WhatsApp
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-emerald-600" aria-hidden="true">✓</span>
              Pay via M-Pesa
            </li>
          </ul>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-14 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Services</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          What do you need help with?
        </h2>
        <div className={`mt-7 grid gap-4 ${services.length === 4 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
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

      <section id="faq" className="border-t border-slate-200/70 bg-slate-50/70">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">FAQ</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Common questions
          </h2>
          <div className="mt-7 space-y-3">
            {faqs.map((item) => (
              <details key={item.q} className="card">
                <summary className="cursor-pointer font-semibold text-slate-900">
                  {item.q}
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

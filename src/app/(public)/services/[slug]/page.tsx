import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveServices, getServiceBySlug } from "@/lib/services-db";
import { getServiceSeoContent } from "@/lib/service-seo";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

const SITE_URL = "https://www.tayari.tech";
const FALLBACK_SLUGS = ["attachment", "internship", "sponsors", "passport"];

const STEPS = [
  { num: "01", title: "Submit free", body: "Share your details online in two minutes." },
  { num: "02", title: "WhatsApp chat", body: "Confirm the scope and fee before paying." },
  { num: "03", title: "Pay deposit", body: "Use your secure M-Pesa STK Push link." },
  { num: "04", title: "Track to done", body: "Follow live updates until completion." },
];

export async function generateStaticParams() {
  const services = await getActiveServices();
  const slugs = services.length > 0 ? services.map((s) => s.slug) : FALLBACK_SLUGS;
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const svc = await getServiceBySlug(slug);
  if (!svc || !svc.active) {
    return { title: "Service not found", robots: { index: false } };
  }
  const seo = getServiceSeoContent(svc);
  return {
    title: seo.title,
    description: seo.metaDescription,
    keywords: seo.keywords,
    alternates: { canonical: `/services/${svc.slug}` },
    openGraph: {
      title: `${seo.title} · Tayari`,
      description: seo.metaDescription,
      url: `${SITE_URL}/services/${svc.slug}`,
      type: "website",
      locale: "en_KE",
    },
  };
}

export default async function ServiceLandingPage({
  params,
}: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const [svc, allServices] = await Promise.all([
    getServiceBySlug(slug),
    getActiveServices(),
  ]);
  if (!svc || !svc.active) notFound();

  const seo = getServiceSeoContent(svc);
  const others = allServices.filter((s) => s.slug !== svc.slug);
  const requestHref = `/request?service=${encodeURIComponent(svc.slug)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/#services` },
          {
            "@type": "ListItem",
            position: 3,
            name: svc.name,
            item: `${SITE_URL}/services/${svc.slug}`,
          },
        ],
      },
      {
        "@type": "Service",
        name: svc.name,
        serviceType: seo.title,
        description: seo.metaDescription,
        url: `${SITE_URL}/services/${svc.slug}`,
        areaServed: "KE",
        provider: {
          "@type": "Organization",
          name: "Tayari",
          url: SITE_URL,
        },
        offers: {
          "@type": "Offer",
          url: `${SITE_URL}${requestHref}`,
          priceCurrency: "KES",
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: seo.faqs.map((item) => ({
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-xs font-medium text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-brand-600 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/#services" className="hover:text-brand-600 hover:underline">
              Services
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-slate-800">{svc.name}</li>
        </ol>
      </nav>

      <header className="mt-5">
        {svc.who && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
            {svc.who}
          </p>
        )}
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {seo.title}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          {seo.intro}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href={requestHref} className="btn-primary">
            Request {svc.name}
            <span aria-hidden="true">→</span>
          </Link>
          {WHATSAPP_NUMBER && (
            <a
              href={whatsappLink(
                WHATSAPP_NUMBER,
                `Hello Tayari, I'd like to ask about ${svc.name}.`,
              )}
              className="btn-whatsapp"
            >
              Ask on WhatsApp
            </a>
          )}
        </div>
      </header>

      {svc.disclaimer && (
        <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm leading-relaxed text-amber-950">
          {svc.disclaimer}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-semibold text-slate-900">How Tayari helps</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            {seo.highlights.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="text-lg font-semibold text-slate-900">What you&apos;ll need</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            {seo.whatYouNeed.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">How it works</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="rounded-2xl border border-slate-200/80 bg-white p-4"
            >
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-accent px-2 font-mono text-xs font-bold text-white">
                {step.num}
              </span>
              <h3 className="mt-3 font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Common questions</h2>
        <div className="mt-4 space-y-3">
          {seo.faqs.map((item) => (
            <details key={item.q} className="card group">
              <summary className="cursor-pointer font-semibold text-slate-900">
                {item.q}
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {others.length > 0 && (
        <section className="mt-10 border-t border-slate-200/80 pt-8">
          <h2 className="text-lg font-semibold text-slate-900">Other Tayari services</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {others.map((other) => (
              <Link
                key={other.slug}
                href={`/services/${other.slug}`}
                className="card-hover flex flex-col justify-between gap-2"
              >
                <div>
                  <h3 className="font-semibold text-slate-900">{other.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{other.description}</p>
                </div>
                <span className="text-xs font-medium text-brand-600">Learn more →</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

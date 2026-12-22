import Image from "next/image";
import Link from "next/link";
import { SERVICES } from "@/lib/services";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

const STEPS = [
  { title: "Tell us what you need", body: "Submit a short request — it takes two minutes." },
  { title: "We talk", body: "We reach out on WhatsApp to understand your goal and agree on the plan." },
  { title: "Agree & pay", body: "Once we agree on the scope and fee, you pay via M-Pesa." },
  { title: "We handle it", body: "We find the opportunities, make the connections and keep you updated." },
];

export default function Home() {
  return (
    <>
      <div className="w-full border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 sm:py-6">
          <Image
            src="/letterhead.jpeg"
            alt="Tayari — Your process, handled."
            width={1600}
            height={633}
            priority
            className="mx-auto h-auto w-full max-w-3xl"
          />
        </div>
      </div>

      <section className="bg-gradient-to-b from-brand-50 to-transparent">
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:pt-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Tayari</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Your process, handled.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-600">
            Attachments, internships, partners, sponsors and clients — tell us what you need and we find the
            right people and opportunities, then coordinate the process for you.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/request" className="btn-primary">Make a request</Link>
            {WHATSAPP_NUMBER && (
              <a href={whatsappLink(WHATSAPP_NUMBER, "Hello Tayari, I'd like to know more.")} className="btn-whatsapp">
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-10">
        <h2 className="text-2xl font-bold">What we can help with</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <Link key={s.slug} href={`/request?service=${s.slug}`} className="card group block hover:border-brand-600">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{s.who}</p>
              <h3 className="mt-1 text-lg font-semibold group-hover:text-brand-700">{s.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{s.description}</p>
              {s.disclaimer && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{s.disclaimer}</p>}
              <p className="mt-3 text-sm font-semibold text-brand-600">Request →</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="card">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

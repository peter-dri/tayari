import "server-only";
import { getActiveServices } from "@/lib/services-db";
import { CANCELLATION_FEE_PERCENT, REFUND_BUSINESS_DAYS, type Service } from "@/lib/services";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

const SITE_URL = "https://www.tayari.tech";

export const LLMS_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "X-Robots-Tag": "index, follow",
} as const;

function formatServiceLines(services: Service[]): string[] {
  if (services.length === 0) {
    return [`- View current services at ${SITE_URL}/`];
  }
  return services.map(
    (s) =>
      `- [${s.name}](${SITE_URL}/services/${s.slug}): ${s.description}${s.who ? ` (${s.who})` : ""} — [Request directly](${SITE_URL}/request?service=${s.slug})`,
  );
}

function formatContactLines(): string[] {
  const lines = [`- Website: ${SITE_URL}`];
  if (WHATSAPP_NUMBER) {
    lines.push(
      `- WhatsApp: ${whatsappLink(WHATSAPP_NUMBER, "Hello Tayari, I'd like to know more.")}`,
    );
  }
  if (CONTACT_EMAIL) {
    lines.push(`- Email: ${CONTACT_EMAIL}`);
  }
  lines.push(`- Service Area: Kenya`);
  return lines;
}

export async function buildLlmsTxt(): Promise<string> {
  const services = await getActiveServices();
  const refundPercent = 100 - CANCELLATION_FEE_PERCENT;

  return [
    "# Tayari",
    "",
    "> Tayari (tayari.tech) is an independent coordination service in Kenya helping students and individuals with industrial attachments, internships, student project & campus event sponsorships, and passport application follow-up. Your process, handled.",
    "",
    "## Services",
    "",
    ...formatServiceLines(services),
    "",
    "## Key Pages",
    "",
    `- [Home](${SITE_URL}/): Overview of Tayari services and process.`,
    `- [Make a request](${SITE_URL}/request): Submit a free service request without creating an account.`,
    `- [Track or cancel a request](${SITE_URL}/track): Check live status, pay deposit or balance, or cancel using a reference number and phone number.`,
    `- [Terms & Conditions](${SITE_URL}/terms): Plain-English fee, cancellation, refund, and passport policies.`,
    `- [Full AI Reference](${SITE_URL}/llms-full.txt): Detailed service requirements, document uploads, and FAQ.`,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Public URLs indexed for search engines.`,
    "",
    "## How It Works",
    "",
    "1. Submit a free request online (no account needed) with optional CV, abstract, or supporting documents and receive a reference number.",
    "2. Confirm scope and fee directly with a Tayari coordinator on WhatsApp.",
    "3. Pay the agreed deposit via M-Pesa STK Push using your secure payment link.",
    "4. Tayari coordinates your process and keeps status updated on the tracker.",
    "5. Once ready, pay any remaining balance via M-Pesa to complete.",
    "",
    "## Fees, Cancellation & Refunds",
    "",
    "- Submitting a request is free; payment is only made after scope and fee are agreed.",
    "- Cancelling before payment is free.",
    `- After payment, ${CANCELLATION_FEE_PERCENT}% of the amount paid is non-refundable and the remaining ${refundPercent}% is refunded via M-Pesa within ${REFUND_BUSINESS_DAYS} business days.`,
    `- If Tayari declines a request after payment, a refund is arranged within ${REFUND_BUSINESS_DAYS} business days.`,
    "",
    "## Scope & Disclaimers",
    "",
    "- Sponsorship sourcing is strictly for student projects and university/campus events only.",
    "- Tayari is an independent coordination service and is not a government agency.",
    "- Passport follow-up applies strictly to applications the client has already submitted themselves; Tayari never processes passport applications, collects government fees, or asks for eCitizen passwords.",
    "",
    "## Contact",
    "",
    ...formatContactLines(),
    "",
  ].join("\n");
}

function serviceRequirementNotes(s: Service): string[] {
  const base = [
    `### ${s.name}`,
    `- URL: ${SITE_URL}/request?service=${s.slug}`,
    `- Summary: ${s.description}`,
  ];
  if (s.who) base.push(`- Audience: ${s.who}`);

  if (s.slug === "attachment" || s.slug === "internship") {
    base.push(
      "- Required details: Full name, WhatsApp/phone number, course/field of study, institution (e.g., Tharaka University), year of study, preferred location, preferred start date.",
      "- Optional uploads: CV / Resume plus up to 2 supporting documents (e.g., introduction letter, transcript). Accepted: PDF, DOC, DOCX, JPG, PNG, WebP (max 4 MB each).",
    );
  } else if (s.slug === "sponsors") {
    base.push(
      "- Eligibility: Strictly for student projects and university/campus events only.",
      "- Required details: Full name, WhatsApp/phone number, what the sponsorship is for, amount needed (KES), and deadline.",
      "- Optional uploads: Abstract / proposal plus up to 2 supporting documents (e.g., budget, event poster). Accepted: PDF, DOC, DOCX, JPG, PNG, WebP (max 4 MB each).",
    );
  } else if (s.slug === "passport") {
    base.push(
      "- Required details: Full name, WhatsApp/phone number, application date, and collection office (e.g., Nyayo House Nairobi, Mombasa, Kisumu, Eldoret).",
      "- Privacy & disclaimer: Tayari only follows up on applications already submitted by the client. We are not a government agency, do not collect government fees, and never ask for eCitizen passwords or extra documents.",
    );
  }
  return base;
}

export async function buildLlmsFullTxt(): Promise<string> {
  const summary = await buildLlmsTxt();
  const services = await getActiveServices();
  const refundPercent = 100 - CANCELLATION_FEE_PERCENT;

  const requirementSections = services.flatMap((s) => [...serviceRequirementNotes(s), ""]);

  const faq = [
    "## Frequently Asked Questions",
    "",
    "### What is Tayari?",
    "Tayari (https://www.tayari.tech) is an independent coordination service in Kenya that coordinates industrial attachments, internships, student project and university/campus event sponsorships, and passport application follow-ups.",
    "",
    "### Who is Tayari for?",
    "University and college students in Kenya seeking industrial attachments, internships, or sponsorship for student projects and campus events, as well as individuals who need follow-up on an already-submitted Kenyan passport application.",
    "",
    "### How much does it cost?",
    "Submitting a request is free. Fees are agreed transparently on WhatsApp based on your specific request before you pay anything.",
    "",
    "### How do payments work?",
    "Payments are made in Kenyan Shillings (KES) via M-Pesa STK Push using a secure link sent after the fee is agreed. Clients can pay a deposit to start work and settle any remaining balance once the request is ready to complete.",
    "",
    "### What documents can I upload?",
    "For attachments and internships, you can optionally upload your CV/Resume and up to 2 supporting documents (such as an introduction letter or transcript). For sponsorships, you can optionally upload an abstract/proposal and up to 2 supporting documents (such as a budget or event poster). Files can be PDF, Word (.doc/.docx), JPG, PNG, or WebP up to 4 MB each. Passport follow-up requests do not ask for document uploads or eCitizen passwords.",
    "",
    "### How do I track or cancel a request?",
    `Visit ${SITE_URL}/track and enter your reference number and phone number. From there you can check live status, pay a deposit or remaining balance, or cancel a request before it is marked ready/completed.`,
    "",
    "### What is the cancellation and refund policy?",
    `Cancelling before making a payment is free. If you cancel after paying, ${CANCELLATION_FEE_PERCENT}% of the amount paid is non-refundable to cover processing and coordination costs, and the remaining ${refundPercent}% is refunded via M-Pesa within ${REFUND_BUSINESS_DAYS} business days. If Tayari declines your request after payment, we arrange a refund within ${REFUND_BUSINESS_DAYS} business days.`,
    "",
    "### Is Tayari affiliated with Kenyan Immigration or eCitizen?",
    "No. Tayari is an independent coordination service and is not a government agency. For passport follow-ups, Tayari only follows up on applications already submitted through official government channels and never asks for eCitizen passwords or government fees.",
    "",
  ];

  return [
    summary.trimEnd(),
    "",
    "## Service Requirements & Documents",
    "",
    ...requirementSections,
    ...faq,
  ].join("\n");
}

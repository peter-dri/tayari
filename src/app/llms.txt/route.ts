import { getActiveServices } from "@/lib/services-db";

export async function GET() {
  const services = await getActiveServices();

  const serviceLines =
    services.length > 0
      ? services.map(
          (s) =>
            `- [${s.name}](https://www.tayari.tech/request?service=${s.slug}): ${s.description}${s.who ? ` (${s.who})` : ""}`,
        )
      : ["- View current services at https://www.tayari.tech/"];

  const body = [
    "# Tayari",
    "",
    "> Independent coordination service in Kenya for attachments, internships, sponsors, and passport follow-up.",
    "",
    "## Services",
    "",
    ...serviceLines,
    "",
    "## Key Pages",
    "",
    "- [Home](https://www.tayari.tech/): Overview of Tayari services and process.",
    "- [Make a request](https://www.tayari.tech/request): Submit a service request without creating an account.",
    "- [Track a request](https://www.tayari.tech/track): Check request status using a reference number and phone number.",
    "- [Sitemap](https://www.tayari.tech/sitemap.xml): Public URLs indexed for search engines.",
    "",
    "## How It Works",
    "",
    "- Submit a short request online (no account needed) and receive a reference number.",
    "- Confirm scope and plan directly with a Tayari coordinator on WhatsApp.",
    "- Agree on the fee and pay via M-Pesa only after confirming how Tayari will help.",
    "- Track request progress anytime at https://www.tayari.tech/track.",
    "",
    "## Policies & Clarifications",
    "",
    "- Submitting a request is free; payment is only made after scope and fee are agreed.",
    "- Tayari is an independent coordination service and is not a government agency.",
    "- Passport follow-up applies strictly to applications the client has already submitted themselves.",
    "- Tayari never processes passport applications, collects government fees, or asks for eCitizen passwords.",
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

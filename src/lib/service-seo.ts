import {
  CANCELLATION_FEE_PERCENT,
  REFUND_BUSINESS_DAYS,
  type Service,
} from "@/lib/services";

export type ServiceFaq = { q: string; a: string };

export type ServiceSeoContent = {
  title: string;
  headline: string;
  metaDescription: string;
  intro: string;
  keywords: string[];
  whatYouNeed: string[];
  highlights: string[];
  faqs: ServiceFaq[];
};

const REFUND_PERCENT = 100 - CANCELLATION_FEE_PERCENT;

const BY_SLUG: Record<string, ServiceSeoContent> = {
  attachment: {
    title: "Industrial Attachment Placement in Kenya",
    headline: "Industrial attachment placement, coordinated for you.",
    metaDescription:
      "Need an industrial attachment in Kenya? Tayari helps university and TVET students coordinate attachment placements matched to course, location, and start date.",
    intro:
      "Whether you study at Tharaka University or any university, college, or TVET institution across Kenya, Tayari helps you coordinate industrial attachment placements matched to your course, preferred town, and academic calendar.",
    keywords: [
      "industrial attachment Kenya",
      "attachment placement Kenya",
      "university attachment Kenya",
      "TVET industrial attachment",
      "Tharaka University attachment",
      "Tayari attachment",
    ],
    highlights: [
      "Matched to your course, year of study, and preferred town or county.",
      "Submit your request free — pay only after we agree on the plan on WhatsApp.",
      "Upload your CV and optional intro letter or transcript right inside the form.",
      "Live status tracking with your reference number and phone number.",
    ],
    whatYouNeed: [
      "Full name and WhatsApp / phone number",
      "Course or field of study",
      "Institution (e.g., Tharaka University)",
      "Year of study",
      "Preferred location and start date",
      "Optional: CV / Resume plus up to 2 supporting documents (PDF, Word, or image, max 4 MB each)",
    ],
    faqs: [
      {
        q: "Which institutions does Tayari support for industrial attachment?",
        a: "Tayari supports university, college, and TVET students across Kenya — including Tharaka University and other campuses nationwide.",
      },
      {
        q: "Do I need to upload my CV when applying?",
        a: "Uploading your CV and supporting documents (such as an introduction letter or transcript) is optional, though it speeds up matching you to a suitable placement.",
      },
      {
        q: "When do I pay for attachment coordination?",
        a: `Submitting your request is free. After we confirm scope and fee on WhatsApp, you pay a deposit via M-Pesa STK Push and settle any balance once ready. Cancelling before payment is free; after payment, ${CANCELLATION_FEE_PERCENT}% is non-refundable and ${REFUND_PERCENT}% is refunded within ${REFUND_BUSINESS_DAYS} business days.`,
      },
    ],
  },
  internship: {
    title: "Internship Placement in Kenya",
    headline: "Internship placement, coordinated for you.",
    metaDescription:
      "Looking for an internship in Kenya? Tayari helps students and fresh graduates coordinate internship placements matched to course, field, location, and availability.",
    intro:
      "Tayari coordinates internship placements in Kenya for students and recent graduates who want clear communication, realistic options matched to their course and location, and simple tracking from start to finish.",
    keywords: [
      "internship placement Kenya",
      "internships in Kenya for students",
      "graduate internship Kenya",
      "apply internship Kenya",
      "Tayari internship",
    ],
    highlights: [
      "Coordinated around your field of study, preferred town, and start date.",
      "Direct WhatsApp follow-up with clear scope and fee before any payment.",
      "Optional CV / Resume and supporting document uploads (up to 4 MB each).",
      "Track live progress anytime at tayari.tech/track.",
    ],
    whatYouNeed: [
      "Full name and WhatsApp / phone number",
      "Course or field of study",
      "Institution (e.g., Tharaka University)",
      "Year of study or graduate status",
      "Preferred location and start date",
      "Optional: CV / Resume plus up to 2 supporting documents (PDF, Word, or image, max 4 MB each)",
    ],
    faqs: [
      {
        q: "Can fresh graduates apply for internships through Tayari?",
        a: "Yes. Both continuing students and recent graduates in Kenya can submit an internship placement request.",
      },
      {
        q: "What documents can I attach to my internship request?",
        a: "You can optionally upload your CV / Resume and up to 2 supporting documents (such as a transcript or recommendation letter) as PDF, Word (.doc/.docx), JPG, PNG, or WebP up to 4 MB each.",
      },
      {
        q: "How does payment work?",
        a: `Submitting is free. Once we agree on the fee on WhatsApp, you pay via M-Pesa STK Push. If you cancel after paying, ${CANCELLATION_FEE_PERCENT}% is non-refundable and ${REFUND_PERCENT}% is refunded within ${REFUND_BUSINESS_DAYS} business days.`,
      },
    ],
  },
  sponsors: {
    title: "Student Project & Campus Event Sponsorship in Kenya",
    headline: "Sponsorship sourcing for student projects & campus events.",
    metaDescription:
      "Need sponsors for a student project or university/campus event in Kenya? Tayari coordinates sponsor sourcing strictly for student projects and campus events.",
    intro:
      "Tayari helps Kenyan university and college students source sponsors strictly for student projects and university/campus events. Share what you are building or hosting, your target budget, and your deadline — we coordinate outreach with potential sponsors.",
    keywords: [
      "student project sponsorship Kenya",
      "university event sponsorship Kenya",
      "campus event sponsors Kenya",
      "final year project funding Kenya",
      "Tayari sponsors",
    ],
    highlights: [
      "Dedicated strictly to student projects and university/campus events only.",
      "Upload your abstract, proposal, budget, or event poster right when applying.",
      "Free to submit — agree on the coordination fee on WhatsApp before paying.",
      "Track outreach progress and manage payments directly online.",
    ],
    whatYouNeed: [
      "Full name and WhatsApp / phone number",
      "What the sponsorship is for (student project or campus event)",
      "Target amount needed (KES)",
      "Deadline for funding or event date",
      "Optional: Abstract / proposal plus up to 2 supporting documents (e.g., budget, event poster — max 4 MB each)",
    ],
    faqs: [
      {
        q: "Who can request sponsorship sourcing on Tayari?",
        a: "Sponsorship sourcing on Tayari is strictly for student projects and university/campus events only.",
      },
      {
        q: "Should I upload my project abstract or event proposal?",
        a: "Uploading an abstract, proposal, budget, or event poster is optional, but it helps us present your project or campus event clearly to potential sponsors.",
      },
      {
        q: "Is sponsorship guaranteed?",
        a: `No — sponsor decisions depend on the sponsors we approach. If we cannot proceed or secure a match after you have paid, we follow up on WhatsApp to arrange your refund within ${REFUND_BUSINESS_DAYS} business days.`,
      },
    ],
  },
  passport: {
    title: "Kenya Passport Application Follow-Up",
    headline: "Follow-up on your already-submitted passport application.",
    metaDescription:
      "Already applied for a Kenyan passport? Tayari provides independent follow-up coordination on submitted applications. Not a government agency. No eCitizen passwords.",
    intro:
      "Tayari is an independent coordination service that follows up on Kenyan passport applications you have already submitted yourself through official government channels. We keep the process simple, minimal, and privacy-first.",
    keywords: [
      "Kenya passport follow-up",
      "Nyayo House passport follow-up",
      "passport application status Kenya",
      "track passport progress Kenya",
      "Tayari passport follow-up",
    ],
    highlights: [
      "For passport applications you have already submitted yourself.",
      "Collects only the minimum needed: application date and collection office.",
      "Never asks for eCitizen passwords or extra sensitive documents.",
      "Independent coordination service — not a government agency.",
    ],
    whatYouNeed: [
      "Full name and WhatsApp / phone number",
      "Date you submitted your passport application",
      "Collection office (e.g., Nyayo House Nairobi, Mombasa, Kisumu, Eldoret)",
      "No document uploads and never your eCitizen password",
    ],
    faqs: [
      {
        q: "Is Tayari affiliated with Kenyan Immigration or eCitizen?",
        a: "No. Tayari is an independent coordination service and is not a government agency. We never process passport applications or collect government fees.",
      },
      {
        q: "Will Tayari ever ask for my eCitizen password?",
        a: "Never. Do not share your eCitizen password with anyone. We only need your application date and collection office to follow up.",
      },
      {
        q: "Can Tayari apply for a new passport on my behalf?",
        a: "No. Passport follow-up applies strictly to applications you have already submitted yourself through official government channels.",
      },
    ],
  },
};

export function getServiceSeoContent(service: Service): ServiceSeoContent {
  const known = BY_SLUG[service.slug];
  if (known) return known;

  return {
    title: `${service.name} in Kenya`,
    headline: `${service.name}, coordinated for you.`,
    metaDescription: `${service.description} Coordinated independently in Kenya by Tayari. Submit a free request online and track progress via WhatsApp and M-Pesa.`,
    intro: service.description,
    keywords: [service.name, `${service.name} Kenya`, "Tayari", "tayari.tech"],
    highlights: [
      "Free to submit — pay only after agreeing on scope and fee on WhatsApp.",
      "Pay securely via M-Pesa STK Push.",
      "Live status tracking with your reference number and phone number.",
    ],
    whatYouNeed: [
      "Full name and WhatsApp / phone number",
      "Short description of what you need help with",
      "Optional email and town / county",
    ],
    faqs: [
      {
        q: `How do I request ${service.name} on Tayari?`,
        a: "Submit the short request form online (no account needed). You will get a reference number immediately and a coordinator will follow up on WhatsApp.",
      },
      {
        q: "When do I pay?",
        a: `Submitting a request is free. Payment is made via M-Pesa only after we confirm the scope and fee with you. After payment, ${CANCELLATION_FEE_PERCENT}% is non-refundable if cancelled, with ${REFUND_PERCENT}% refunded within ${REFUND_BUSINESS_DAYS} business days.`,
      },
      {
        q: "How do I track my request?",
        a: "Visit https://www.tayari.tech/track and enter your reference number and phone number anytime.",
      },
    ],
  };
}

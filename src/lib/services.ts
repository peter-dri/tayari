// Client-safe service types, icon options, and request statuses.
// Offered services live in Supabase (public.services) — see src/lib/services-db.ts.

export const SERVICE_ICONS = [
  { value: "attachment", label: "Graduation cap (Attachment)" },
  { value: "internship", label: "Briefcase (Internship)" },
  { value: "passport", label: "Document / ID (Passport)" },
  { value: "partners", label: "People (Partners)" },
  { value: "sponsors", label: "Star (Sponsors)" },
  { value: "clients", label: "Growth chart (Clients)" },
  { value: "other", label: "Plus circle (General)" },
] as const;

export type ServiceIconKey = (typeof SERVICE_ICONS)[number]["value"];

export type Service = {
  slug: string;
  name: string;
  who: string;
  description: string;
  placeholder: string;
  disclaimer: string | null;
  ack_label: string | null;
  icon: ServiceIconKey;
  sort_order: number;
  active: boolean;
  default_amount: number | null;
  default_deposit: number | null;
};

export const CANCELLATION_FEE_PERCENT = 8;
export const REFUND_BUSINESS_DAYS = 3;

export function calculateRefund(totalPaid: number) {
  const paid = Math.max(0, Number(totalPaid) || 0);
  const nonRefundable = Math.round(paid * (CANCELLATION_FEE_PERCENT / 100) * 100) / 100;
  const refundable = Math.max(0, Math.round((paid - nonRefundable) * 100) / 100);
  return { totalPaid: paid, nonRefundable, refundable };
}

export const STATUSES = [
  { value: "new", label: "New", client: "Received — we will reach out shortly" },
  { value: "agreed", label: "Awaiting deposit", client: "Awaiting deposit payment" },
  { value: "in_progress", label: "In progress", client: "Deposit paid — we are working on it" },
  { value: "completed", label: "Completed", client: "Completed" },
  { value: "rejected", label: "Rejected", client: "Request declined" },
  { value: "cancelled", label: "Cancelled", client: "Cancelled by you" },
] as const;

export type Status = (typeof STATUSES)[number]["value"];

export function statusInfo(value: string) {
  return STATUSES.find((s) => s.value === value) ?? STATUSES[0];
}

export const REJECTION_REASONS = [
  {
    value: "payment_failed",
    label: "Payment failed / not received",
    client: "We could not confirm payment for this request.",
  },
  {
    value: "out_of_scope",
    label: "Out of scope",
    client: "This request falls outside the services we currently handle.",
  },
  {
    value: "no_match",
    label: "Unable to find a match / placement",
    client: "We were unable to secure a suitable placement, sponsor, or match at this time.",
  },
  {
    value: "vague_request",
    label: "Request too vague / incomplete",
    client:
      "The details provided were not enough for us to proceed. Please submit a clearer request or message us on WhatsApp.",
  },
  {
    value: "other",
    label: "Other",
    client: "We are unable to proceed with this request at this time.",
  },
] as const;

export type RejectionReason = (typeof REJECTION_REASONS)[number]["value"];

export function rejectionReasonInfo(value: string | null | undefined) {
  return REJECTION_REASONS.find((r) => r.value === value);
}

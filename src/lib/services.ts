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
};

export const STATUSES = [
  { value: "new", label: "New", client: "Received — we will reach out shortly" },
  { value: "contacted", label: "Contacted", client: "We have contacted you" },
  { value: "agreed", label: "Agreed", client: "Agreed — awaiting payment" },
  { value: "paid", label: "Paid", client: "Payment received" },
  { value: "in_progress", label: "In progress", client: "We are working on it" },
  { value: "completed", label: "Completed", client: "Completed" },
  { value: "closed", label: "Closed", client: "Closed" },
] as const;

export type Status = (typeof STATUSES)[number]["value"];

export function statusInfo(value: string) {
  return STATUSES.find((s) => s.value === value) ?? STATUSES[0];
}

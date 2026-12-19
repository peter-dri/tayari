// Services clients can request. Keep slugs in sync with the check
// constraint on requests.service in supabase/migrations.

export type Service = {
  slug: string;
  name: string;
  who: string;
  description: string;
  disclaimer?: string;
  placeholder: string;
};

export const SERVICES: Service[] = [
  {
    slug: "attachment",
    name: "Attachment",
    who: "Students",
    description: "We find you an industrial attachment placement that fits your course and location.",
    placeholder: "Your course, institution, year of study, preferred location and attachment dates…",
  },
  {
    slug: "internship",
    name: "Internship",
    who: "Students & graduates",
    description: "We connect you with internship opportunities in your field.",
    placeholder: "Your field, qualifications, preferred location and when you can start…",
  },
  {
    slug: "passport",
    name: "Passport follow-up",
    who: "Individuals",
    description: "Already applied for your passport? We follow up on the progress for you.",
    disclaimer:
      "We do not process passport applications or collect government fees. You must have applied yourself through the official government channel first.",
    placeholder: "When and where you applied, and your application/tracking number if you have it…",
  },
  {
    slug: "partners",
    name: "Business partners",
    who: "Businesses",
    description: "We identify and introduce potential partners for your business.",
    placeholder: "What your business does and the kind of partner you are looking for…",
  },
  {
    slug: "sponsors",
    name: "Sponsors",
    who: "Students, events & projects",
    description: "We help you find sponsors for your education, event or project.",
    placeholder: "What needs sponsoring, how much support you need, and by when…",
  },
  {
    slug: "clients",
    name: "Find clients",
    who: "Businesses",
    description: "We help your business reach potential customers.",
    placeholder: "What you sell, who your ideal customers are, and where…",
  },
  {
    slug: "other",
    name: "Something else",
    who: "Anyone",
    description: "Tell us what you need and we will see how we can help.",
    placeholder: "Describe what you need help with…",
  },
];

export function getService(slug: string | null | undefined) {
  return SERVICES.find((s) => s.slug === slug);
}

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

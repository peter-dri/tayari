"use server";

import { redirect } from "next/navigation";
import { publicClient } from "@/lib/supabase/server";
import { getServiceBySlug } from "@/lib/services-db";

export type FormState = { error?: string; values?: Record<string, string> } | undefined;

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function submitRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  // Honeypot: real people never fill this hidden field.
  if (text(fd, "website")) redirect("/");

  const service = text(fd, "service");
  const fullName = text(fd, "full_name");
  const phone = text(fd, "phone");
  const email = text(fd, "email");
  const location = text(fd, "location");
  const details = text(fd, "details");

  // Sent back on error so the form keeps what the person typed.
  const values = { service, full_name: fullName, phone, email, location, details };
  const fail = (error: string): FormState => ({ error, values });

  const svc = await getServiceBySlug(service);
  if (!svc || !svc.active) return fail("Please choose a service.");
  if (fullName.length < 2) return fail("Please enter your full name.");
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 13) return fail("Please enter a valid phone number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Please enter a valid email or leave it blank.");
  if (details.length < 5) return fail("Please tell us a bit more about what you need.");
  if (details.length > 4000) return fail("Please keep the details under 4000 characters.");
  const passportAck = fd.get("passport_ack") === "on";
  if (svc.ack_label && !passportAck)
    return fail(`Please confirm: ${svc.ack_label}`);

  const { data: ref, error } = await publicClient().rpc("submit_request", {
    p_service: service,
    p_full_name: fullName,
    p_phone: phone,
    p_email: email,
    p_location: location,
    p_details: details,
    p_passport_ack: passportAck,
  });

  if (error?.message === "rate_limited")
    return fail("You have already sent 3 requests today. Please message us on WhatsApp and we will help you there.");
  if (error?.message === "invalid_service")
    return fail("Please choose a valid service.");
  if (error?.message === "passport_ack_required")
    return fail(svc.ack_label ? `Please confirm: ${svc.ack_label}` : "Please tick the required confirmation.");
  if (error || !ref) {
    console.error("submit_request failed", error);
    return fail("Something went wrong saving your request. Please try again.");
  }

  redirect(`/request/sent?ref=${encodeURIComponent(ref)}&service=${service}`);
}

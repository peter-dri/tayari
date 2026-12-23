"use server";

import { redirect } from "next/navigation";
import { publicClient } from "@/lib/supabase/server";
import { getServiceBySlug } from "@/lib/services-db";
import { notifyNewRequest } from "@/lib/notify";
import { createUploadToken } from "@/lib/upload-token";

export type FormState = {
  error?: string;
  values?: Record<string, string>;
  uploaded?: { ref: string; service: string; uploadToken: string };
} | undefined;

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function submitRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  // Honeypot: real people never fill this hidden field.
  if (text(fd, "website")) redirect("/");

  const service = text(fd, "service");
  const fullName = text(fd, "full_name");
  const phone = text(fd, "phone");
  const email = text(fd, "email");
  const location = text(fd, "location");
  const detailsInput = text(fd, "details");

  const course = text(fd, "course");
  const institution = text(fd, "institution");
  const year = text(fd, "year");
  const startDate = text(fd, "start_date");
  const sponsorFor = text(fd, "sponsor_for");
  const sponsorAmount = text(fd, "sponsor_amount");
  const sponsorDeadline = text(fd, "sponsor_deadline");
  const passportDate = text(fd, "passport_date");
  const passportOffice = text(fd, "passport_office");
  const notes = text(fd, "notes");

  // Sent back on error so the form keeps what the person typed.
  const values = {
    service,
    full_name: fullName,
    phone,
    email,
    location,
    details: detailsInput,
    course,
    institution,
    year,
    start_date: startDate,
    sponsor_for: sponsorFor,
    sponsor_amount: sponsorAmount,
    sponsor_deadline: sponsorDeadline,
    passport_date: passportDate,
    passport_office: passportOffice,
    notes,
  };
  const fail = (error: string): FormState => ({ error, values });

  const svc = await getServiceBySlug(service);
  if (!svc || !svc.active) return fail("Please choose a service.");
  if (fullName.length < 2) return fail("Please enter your full name.");
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 13) return fail("Please enter a valid phone number.");

  const passportAck = fd.get("passport_ack") === "on";
  if (svc.ack_label && !passportAck)
    return fail(`Please confirm: ${svc.ack_label}`);

  if (fd.get("terms_ack") !== "on")
    return fail("Please agree to the Terms & Conditions to continue.");

  let finalEmail = email;
  let finalLocation = location;
  let details = detailsInput;

  if (service === "attachment" || service === "internship") {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return fail("Please enter a valid email or leave it blank.");
    if (course.length < 2) return fail("Please enter your course or field of study.");
    if (institution.length < 2) return fail("Please enter your institution.");
    if (year.length < 1) return fail("Please enter your year of study.");
    if (location.length < 2) return fail("Please enter your preferred location.");
    if (!startDate) return fail("Please choose your preferred start date.");
    details = [
      `Course: ${course}`,
      `Institution: ${institution}`,
      `Year: ${year}`,
      `Preferred location: ${location}`,
      `Start date: ${startDate}`,
      ...(notes ? ["", `Notes: ${notes}`] : []),
    ].join("\n");
  } else if (service === "sponsors") {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return fail("Please enter a valid email or leave it blank.");
    if (sponsorFor.length < 3) return fail("Please tell us what the sponsorship is for.");
    if (sponsorAmount.length < 1) return fail("Please enter the amount needed.");
    if (!sponsorDeadline) return fail("Please choose a deadline.");
    details = [
      `What it's for: ${sponsorFor}`,
      `Amount needed: ${sponsorAmount}`,
      `Deadline: ${sponsorDeadline}`,
      ...(notes ? ["", `Notes: ${notes}`] : []),
    ].join("\n");
  } else if (service === "passport") {
    if (!passportDate) return fail("Please enter the date you applied for your passport.");
    if (passportOffice.length < 2) return fail("Please enter your collection office.");
    finalEmail = "";
    finalLocation = passportOffice;
    details = [
      `Application date: ${passportDate}`,
      `Collection office: ${passportOffice}`,
    ].join("\n");
  } else {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return fail("Please enter a valid email or leave it blank.");
    if (details.length < 5) return fail("Please tell us a bit more about what you need.");
  }

  if (details.length > 4000) return fail("Please keep the details under 4000 characters.");

  const { data: ref, error } = await publicClient().rpc("submit_request", {
    p_service: service,
    p_full_name: fullName,
    p_phone: phone,
    p_email: finalEmail,
    p_location: finalLocation,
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

  await notifyNewRequest({
    ref: String(ref),
    serviceName: svc.name,
    fullName,
    phone,
    location: finalLocation,
    details,
  });

  if (text(fd, "has_files") === "1") {
    const refCode = String(ref);
    return {
      uploaded: {
        ref: refCode,
        service,
        uploadToken: createUploadToken(refCode),
      },
    };
  }

  redirect(`/request/sent?ref=${encodeURIComponent(ref)}&service=${service}`);
}

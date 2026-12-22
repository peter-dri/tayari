"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { staffClient } from "@/lib/supabase/server";
import { getPaymentSummary, syncQueuedPaymentByRef } from "@/lib/payhero";
import { REJECTION_REASONS, SERVICE_ICONS, STATUSES, rejectionReasonInfo, statusInfo } from "@/lib/services";

export type AdminState = { error?: string; ok?: string } | undefined;

export async function signIn(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const supabase = await staffClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Wrong email or password." };
  redirect("/admin");
}

export async function signOut() {
  const supabase = await staffClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function updateRequest(id: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  const { supabase, user } = await requireStaff();

  const status = String(fd.get("status") ?? "");
  if (!STATUSES.some((s) => s.value === status)) return { error: "Invalid status." };

  const assignedTo = String(fd.get("assigned_to") ?? "") || null;

  const { data: before } = await supabase
    .from("requests")
    .select("ref, status, paid_at, agreed_amount, deposit_amount, mpesa_code, rejection_reason, rejection_note")
    .eq("id", id)
    .single();
  if (!before) return { error: "Request not found." };

  let agreedAmount: number | null = before.agreed_amount;
  if (fd.has("agreed_amount")) {
    const amountRaw = String(fd.get("agreed_amount") ?? "").replace(/[, ]/g, "");
    agreedAmount = amountRaw === "" ? null : Number(amountRaw);
    if (agreedAmount !== null && (!Number.isFinite(agreedAmount) || agreedAmount < 0))
      return { error: "Agreed amount must be a number." };
  }

  let depositAmount: number | null = before.deposit_amount;
  if (fd.has("deposit_amount")) {
    const depositRaw = String(fd.get("deposit_amount") ?? "").replace(/[, ]/g, "");
    depositAmount = depositRaw === "" ? null : Number(depositRaw);
    if (depositAmount !== null && (!Number.isFinite(depositAmount) || depositAmount < 0))
      return { error: "Deposit amount must be a number." };
  }
  if (agreedAmount !== null && depositAmount !== null && depositAmount > agreedAmount) {
    return { error: "Deposit cannot be more than the agreed amount." };
  }

  let mpesaCode: string | null = before.mpesa_code;
  if (fd.has("mpesa_code")) {
    mpesaCode = String(fd.get("mpesa_code") ?? "").trim().toUpperCase() || null;
  }

  if (status === "agreed" && agreedAmount === null)
    return { error: "Enter the agreed amount before moving to Awaiting deposit." };
  if (status === "in_progress" && !mpesaCode) {
    // Allow confirming deposit payment using the request's own reference number.
    mpesaCode = before.ref;
  }

  if (status === "completed" && fd.get("confirm_unpaid") !== "on") {
    const summary = await getPaymentSummary({
      id,
      status: before.status,
      agreed_amount: agreedAmount,
      deposit_amount: depositAmount,
    });
    if (summary.balance > 0) {
      return {
        error: `Balance of KES ${summary.balance.toLocaleString("en-KE")} is still pending. Send the balance link first, or tick the override checkbox to mark completed.`,
      };
    }
  }

  let rejectionReason: string | null = null;
  let rejectionNote: string | null = null;
  if (status === "rejected") {
    rejectionReason = String(fd.get("rejection_reason") ?? "").trim();
    rejectionNote = String(fd.get("rejection_note") ?? "").trim() || null;
    if (!REJECTION_REASONS.some((r) => r.value === rejectionReason)) {
      return { error: "Choose a reason for rejecting this request." };
    }
    if (rejectionReason === "other" && !rejectionNote) {
      return { error: "Add a short note explaining why this request was rejected." };
    }
    if (rejectionNote && rejectionNote.length > 500) {
      return { error: "Rejection note must be 500 characters or fewer." };
    }
  }

  const paidAtUpdate =
    mpesaCode && !before.paid_at
      ? { paid_at: new Date().toISOString() }
      : fd.has("mpesa_code") && !mpesaCode
        ? { paid_at: null }
        : {};

  const { error } = await supabase
    .from("requests")
    .update({
      status,
      agreed_amount: agreedAmount,
      deposit_amount: depositAmount,
      mpesa_code: mpesaCode,
      assigned_to: assignedTo,
      rejection_reason: rejectionReason,
      rejection_note: rejectionNote,
      ...paidAtUpdate,
    })
    .eq("id", id);
  if (error) {
    console.error(error);
    return { error: "Could not save changes." };
  }

  const statusChanged = before.status !== status;
  const rejectionChanged =
    status === "rejected" &&
    (before.rejection_reason !== rejectionReason || before.rejection_note !== rejectionNote);

  if (statusChanged || rejectionChanged) {
    const body =
      status === "rejected"
        ? `Status: ${statusInfo(before.status).label} → Rejected (${rejectionReasonInfo(rejectionReason)?.label ?? rejectionReason}${rejectionNote ? `: ${rejectionNote}` : ""})`
        : `Status: ${statusInfo(before.status).label} → ${statusInfo(status).label}`;
    await supabase.from("request_notes").insert({
      request_id: id,
      author_id: user.id,
      body,
    });
  }

  refresh();
  return { ok: "Saved." };
}

export async function verifyPayheroPayment(ref: string): Promise<void> {
  await requireStaff();
  await syncQueuedPaymentByRef(ref);
  refresh();
}

const ALLOWED_QUICK_TRANSITIONS = new Set(["in_progress", "completed"]);

export async function advanceStatus(id: string, nextStatus: string): Promise<void> {
  const { supabase, user } = await requireStaff();
  if (!ALLOWED_QUICK_TRANSITIONS.has(nextStatus)) return;

  const { data: before } = await supabase
    .from("requests")
    .select("status, agreed_amount, deposit_amount")
    .eq("id", id)
    .maybeSingle();
  if (!before || before.status === nextStatus) return;

  if (nextStatus === "completed") {
    const summary = await getPaymentSummary({
      id,
      status: before.status,
      agreed_amount: before.agreed_amount,
      deposit_amount: before.deposit_amount,
    });
    if (summary.balance > 0) return;
  }

  const { error } = await supabase
    .from("requests")
    .update({ status: nextStatus })
    .eq("id", id);
  if (error) {
    console.error("advanceStatus failed", error);
    return;
  }

  await supabase.from("request_notes").insert({
    request_id: id,
    author_id: user.id,
    body: `Status: ${statusInfo(before.status).label} → ${statusInfo(nextStatus).label}`,
  });

  refresh();
}

export async function addNote(id: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  const { supabase, user } = await requireStaff();
  const body = String(fd.get("body") ?? "").trim();
  if (!body) return { error: "Write something first." };
  const { error } = await supabase.from("request_notes").insert({ request_id: id, author_id: user.id, body });
  if (error) return { error: "Could not add note." };
  refresh();
  return { ok: "Note added." };
}

// ---------- Services management ----------

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,49}$/;
const VALID_ICONS = new Set<string>(SERVICE_ICONS.map((i) => i.value));

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

function readServiceFields(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const who = String(fd.get("who") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const placeholder = String(fd.get("placeholder") ?? "").trim() || "Describe what you need help with…";
  const disclaimer = String(fd.get("disclaimer") ?? "").trim() || null;
  const ackLabel = String(fd.get("ack_label") ?? "").trim() || null;
  const iconRaw = String(fd.get("icon") ?? "other");
  const icon = VALID_ICONS.has(iconRaw) ? iconRaw : "other";
  const sortRaw = String(fd.get("sort_order") ?? "100").trim();
  const sortOrder = sortRaw === "" ? 100 : Number(sortRaw);
  const defAmtRaw = String(fd.get("default_amount") ?? "").replace(/[, ]/g, "");
  const defaultAmount = defAmtRaw === "" ? null : Number(defAmtRaw);
  const defDepRaw = String(fd.get("default_deposit") ?? "").replace(/[, ]/g, "");
  const defaultDeposit = defDepRaw === "" ? null : Number(defDepRaw);

  if (name.length < 2 || name.length > 80) return { error: "Name must be between 2 and 80 characters." };
  if (who.length > 80) return { error: "Audience must be 80 characters or fewer." };
  if (description.length < 2 || description.length > 300)
    return { error: "Description must be between 2 and 300 characters." };
  if (placeholder.length > 300) return { error: "Placeholder must be 300 characters or fewer." };
  if (disclaimer && disclaimer.length > 500) return { error: "Disclaimer must be 500 characters or fewer." };
  if (ackLabel && ackLabel.length > 200) return { error: "Confirmation label must be 200 characters or fewer." };
  if (!Number.isInteger(sortOrder)) return { error: "Order must be a whole number." };
  if (defaultAmount !== null && (!Number.isFinite(defaultAmount) || defaultAmount < 0))
    return { error: "Default fee must be a valid number." };
  if (defaultDeposit !== null && (!Number.isFinite(defaultDeposit) || defaultDeposit < 0))
    return { error: "Default deposit must be a valid number." };
  if (defaultAmount !== null && defaultDeposit !== null && defaultDeposit > defaultAmount)
    return { error: "Default deposit cannot be more than the default fee." };

  return {
    data: {
      name,
      who,
      description,
      placeholder,
      disclaimer,
      ack_label: ackLabel,
      icon,
      sort_order: sortOrder,
      default_amount: defaultAmount,
      default_deposit: defaultDeposit,
    },
  };
}

export async function createService(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const { supabase } = await requireStaff();
  const parsed = readServiceFields(fd);
  if (parsed.error || !parsed.data) return { error: parsed.error };

  const slugRaw = String(fd.get("slug") ?? "").trim();
  const slug = slugify(slugRaw || parsed.data.name);
  if (!SLUG_RE.test(slug)) return { error: "Slug can only use lowercase letters, numbers, and hyphens." };

  const { error } = await supabase.from("services").insert({
    slug,
    ...parsed.data,
    active: true,
  });

  if (error) {
    if (error.code === "23505") return { error: "A service with that slug already exists." };
    console.error("createService failed", error);
    return { error: "Could not add service." };
  }

  updateTag("services");
  refresh();
  return { ok: `Added "${parsed.data.name}".` };
}

export async function updateService(slug: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  const { supabase } = await requireStaff();
  const parsed = readServiceFields(fd);
  if (parsed.error || !parsed.data) return { error: parsed.error };

  const active = fd.get("active") === "on";
  const { error } = await supabase
    .from("services")
    .update({ ...parsed.data, active })
    .eq("slug", slug);

  if (error) {
    console.error("updateService failed", error);
    return { error: "Could not save service." };
  }

  updateTag("services");
  refresh();
  return { ok: "Saved." };
}

export async function toggleService(slug: string, nextActive: boolean): Promise<void> {
  const { supabase } = await requireStaff();
  const { error } = await supabase.from("services").update({ active: nextActive }).eq("slug", slug);
  if (error) {
    console.error("toggleService failed", error);
    return;
  }
  updateTag("services");
  refresh();
}

export async function deleteService(slug: string, _prev: AdminState, _fd: FormData): Promise<AdminState> {
  const { supabase } = await requireStaff();
  const { error } = await supabase.from("services").delete().eq("slug", slug);
  if (error) {
    if (error.code === "23503") {
      return { error: "This service already has requests. Hide it instead of deleting." };
    }
    console.error("deleteService failed", error);
    return { error: "Could not delete service." };
  }
  updateTag("services");
  refresh();
  return { ok: "Deleted." };
}

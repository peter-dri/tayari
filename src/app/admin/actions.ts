"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { staffClient } from "@/lib/supabase/server";
import { STATUSES, statusInfo } from "@/lib/services";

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

  const amountRaw = String(fd.get("agreed_amount") ?? "").replace(/[, ]/g, "");
  const agreedAmount = amountRaw === "" ? null : Number(amountRaw);
  if (agreedAmount !== null && (!Number.isFinite(agreedAmount) || agreedAmount < 0))
    return { error: "Agreed amount must be a number." };

  const mpesaCode = String(fd.get("mpesa_code") ?? "").trim().toUpperCase() || null;
  const assignedTo = String(fd.get("assigned_to") ?? "") || null;

  const { data: before } = await supabase.from("requests").select("status, paid_at").eq("id", id).single();
  if (!before) return { error: "Request not found." };

  if (status === "paid" && !mpesaCode) return { error: "Enter the M-Pesa code before marking as paid." };

  const paidAt = mpesaCode && !before.paid_at ? new Date().toISOString() : undefined;

  const { error } = await supabase
    .from("requests")
    .update({
      status,
      agreed_amount: agreedAmount,
      mpesa_code: mpesaCode,
      assigned_to: assignedTo,
      ...(paidAt ? { paid_at: paidAt } : {}),
    })
    .eq("id", id);
  if (error) {
    console.error(error);
    return { error: "Could not save changes." };
  }

  if (before.status !== status) {
    await supabase.from("request_notes").insert({
      request_id: id,
      author_id: user.id,
      body: `Status: ${statusInfo(before.status).label} → ${statusInfo(status).label}`,
    });
  }

  refresh();
  return { ok: "Saved." };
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

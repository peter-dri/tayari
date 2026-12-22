"use server";

import { publicClient } from "@/lib/supabase/server";
import { syncQueuedPaymentByRef } from "@/lib/payhero";
import { getServiceBySlug } from "@/lib/services-db";

export type TrackState =
  | {
      error?: string;
      result?: {
        ref: string;
        service: string;
        service_name: string;
        status: string;
        rejection_reason: string | null;
        rejection_note: string | null;
        created_at: string;
      };
    }
  | undefined;

export async function trackRequest(_prev: TrackState, fd: FormData): Promise<TrackState> {
  const ref = String(fd.get("ref") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  if (!ref || phone.replace(/\D/g, "").length < 9) return { error: "Enter your reference and phone number." };

  const { data, error } = await publicClient().rpc("track_request", { p_ref: ref, p_phone: phone });
  if (error) {
    console.error("track_request failed", error);
    return { error: "Something went wrong. Please try again." };
  }
  let row = Array.isArray(data) ? data[0] : null;
  if (!row) return { error: "We couldn't find a request with that reference and phone number." };

  if (row.status === "agreed") {
    const synced = await syncQueuedPaymentByRef(row.ref);
    if (synced) {
      const refreshed = await publicClient().rpc("track_request", { p_ref: ref, p_phone: phone });
      if (Array.isArray(refreshed.data) && refreshed.data[0]) {
        row = refreshed.data[0];
      }
    }
  }

  const svc = await getServiceBySlug(row.service);
  return { result: { ...row, service_name: svc?.name ?? row.service } };
}

import "server-only";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { staffClient } from "./supabase/server";

export type StaffUser = { id: string; name: string; role: "coordinator" | "admin" };

/** Returns the logged-in staff member, or redirects to login. Call in every admin page and action. */
export async function requireStaff() {
  // Supabase auth reads the clock (Date.now) while loading the session. Without this, partial
  // prefetching can run it during a prerender (cookies resolve there) and the page errors.
  await io();
  const supabase = await staffClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/admin/login");

  const { data: staff } = await supabase
    .from("staff")
    .select("user_id, full_name, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (!staff) redirect("/admin/login?error=not-staff");

  const user: StaffUser = { id: staff.user_id, name: staff.full_name, role: staff.role };
  return { supabase, user };
}

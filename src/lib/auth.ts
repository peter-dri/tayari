import "server-only";
import { redirect } from "next/navigation";
import { staffClient } from "./supabase/server";

export type StaffUser = { id: string; name: string; role: "coordinator" | "admin" };

/** Returns the logged-in staff member, or redirects to login. Call in every admin page and action. */
export async function requireStaff() {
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

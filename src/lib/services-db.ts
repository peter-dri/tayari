import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./supabase/server";
import type { Service } from "./services";

const COLUMNS =
  "slug, name, who, description, placeholder, disclaimer, ack_label, icon, sort_order, active, default_amount, default_deposit";

export async function getAllServices(): Promise<Service[]> {
  "use cache";
  cacheTag("services");
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("services")
    .select(COLUMNS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("getAllServices failed", error);
    return [];
  }
  return (data ?? []) as Service[];
}

export async function getActiveServices(): Promise<Service[]> {
  "use cache";
  cacheTag("services");
  cacheLife("hours");

  const all = await getAllServices();
  return all.filter((s) => s.active);
}

export async function getServiceBySlug(slug: string | null | undefined): Promise<Service | null> {
  if (!slug) return null;
  const all = await getAllServices();
  return all.find((s) => s.slug === slug) ?? null;
}

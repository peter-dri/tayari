import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { staffClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  await io();
  const params = await searchParams;
  const errorParam = typeof params.error === "string" ? params.error : "";

  if (!errorParam) {
    const supabase = await staffClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (userId) {
      const { data: staff } = await supabase
        .from("staff")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (staff) redirect("/admin");
    }
  }

  const initialError =
    errorParam === "not-staff"
      ? "This account does not have staff access. Sign in with a staff account."
      : undefined;

  return <LoginForm initialError={initialError} />;
}

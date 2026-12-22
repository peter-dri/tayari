"use client";

import Image from "next/image";
import { useActionState } from "react";
import { signIn, type AdminState } from "../actions";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(signIn, undefined);
  const errorMessage = state?.error ?? initialError;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Image
          src="/letterhead.png"
          alt="Tayari — Your process, handled."
          width={1600}
          height={298}
          priority
          unoptimized
          className="mx-auto mb-6 h-12 w-auto"
        />
        <form action={action} className="card space-y-4">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Staff login</h1>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
          </div>
          {errorMessage && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
          )}
          <button type="submit" disabled={pending} className="btn-primary w-full">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

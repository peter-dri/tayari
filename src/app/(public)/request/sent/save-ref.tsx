"use client";

import { useEffect, useState } from "react";

export function SaveRef({ refCode }: { refCode: string }) {
  useEffect(() => {
    if (!refCode) return;
    try {
      localStorage.setItem("tayari_last_ref", refCode);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
  }, [refCode]);

  return null;
}

export function CopyRefButton({ value, label = "Copy code" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}

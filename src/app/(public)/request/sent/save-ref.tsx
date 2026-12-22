"use client";

import { useEffect } from "react";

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

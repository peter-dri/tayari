import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { verifyUploadToken } from "@/lib/upload-token";

const BUCKET = "request-files";
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (fits within Vercel's 4.5 MB request body limit)
const MAX_FILES_PER_REQUEST = 3;
const ALLOWED_CATEGORIES = new Set(["cv", "abstract", "supporting"]);
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function safeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "document";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  return cleaned || "document";
}

export async function POST(request: Request) {
  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const ref = String(fd.get("ref") ?? "")
    .replace(/[^A-Z0-9]/gi, "")
    .toUpperCase();
  const category = String(fd.get("category") ?? "").trim().toLowerCase();
  const token = String(fd.get("token") ?? "").trim();
  const file = fd.get("file");

  if (!ref || !ALLOWED_CATEGORIES.has(category)) {
    return NextResponse.json({ error: "Missing or invalid reference/category." }, { status: 400 });
  }
  if (!verifyUploadToken(ref, token)) {
    return NextResponse.json({ error: "Invalid or expired upload session." }, { status: 401 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Each file must be 4 MB or smaller." }, { status: 413 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only PDF, Word (.doc/.docx), or image (JPG, PNG, WebP) files are allowed." },
      { status: 415 },
    );
  }

  const supabase = adminClient();
  const { data: reqRow } = await supabase
    .from("requests")
    .select("id, created_at")
    .eq("ref", ref)
    .maybeSingle();

  if (!reqRow) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  // Only allow uploads for freshly submitted requests (within 15 minutes).
  const ageMs = Date.now() - new Date(reqRow.created_at).getTime();
  if (!Number.isFinite(ageMs) || ageMs > 15 * 60 * 1000) {
    return NextResponse.json({ error: "Upload window has expired." }, { status: 403 });
  }

  const { count } = await supabase
    .from("request_files")
    .select("id", { count: "exact", head: true })
    .eq("request_id", reqRow.id);

  if ((count ?? 0) >= MAX_FILES_PER_REQUEST) {
    return NextResponse.json({ error: "Maximum 3 files per request." }, { status: 400 });
  }

  const cleanName = safeFileName(file.name);
  const storagePath = `${reqRow.id}/${crypto.randomUUID()}-${cleanName}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("Storage upload failed", uploadError);
    return NextResponse.json({ error: "Could not upload file. Please try again." }, { status: 500 });
  }

  const { error: metaError } = await supabase.from("request_files").insert({
    request_id: reqRow.id,
    category,
    file_name: cleanName,
    storage_path: storagePath,
    mime_type: file.type,
    size_bytes: file.size,
  });

  if (metaError) {
    console.error("request_files insert failed", metaError);
    await supabase.storage.from(BUCKET).remove([storagePath]);
    return NextResponse.json({ error: "Could not save file record." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, fileName: cleanName });
}

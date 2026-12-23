import "server-only";
import crypto from "node:crypto";

const DEFAULT_TTL_MS = 15 * 60 * 1000;
const DOMAIN_PREFIX = "tayari-upload-v1";

function getSecret(): string {
  const secret = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.PAYHERO_WEBHOOK_SECRET ||
    ""
  ).trim();
  if (!secret) {
    throw new Error("Missing server secret for upload token signing.");
  }
  return secret;
}

function normalizeRef(ref: string): string {
  return ref.replace(/[^A-Z0-9]/gi, "").toUpperCase();
}

function sign(cleanRef: string, expStr: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${DOMAIN_PREFIX}:${cleanRef}:${expStr}`)
    .digest("hex");
}

/** Mint a short-lived HMAC token bound to a freshly created request reference. */
export function createUploadToken(ref: string, ttlMs = DEFAULT_TTL_MS): string {
  const cleanRef = normalizeRef(ref);
  const expStr = String(Date.now() + ttlMs);
  return `${expStr}.${sign(cleanRef, expStr)}`;
}

/** Verify that an upload token matches the request reference and has not expired. */
export function verifyUploadToken(ref: string, token: string): boolean {
  const cleanRef = normalizeRef(ref);
  if (!cleanRef || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [expStr, sigHex] = parts;

  if (!/^\d+$/.test(expStr) || !/^[0-9a-f]{64}$/i.test(sigHex)) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  try {
    const expectedHex = sign(cleanRef, expStr);
    const providedBuf = Buffer.from(sigHex, "hex");
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  } catch {
    return false;
  }
}

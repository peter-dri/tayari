import { buildLlmsFullTxt, LLMS_HEADERS } from "@/lib/llms";

export async function GET() {
  const body = await buildLlmsFullTxt();
  return new Response(body, { headers: LLMS_HEADERS });
}

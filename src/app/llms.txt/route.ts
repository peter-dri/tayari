import { buildLlmsTxt, LLMS_HEADERS } from "@/lib/llms";

export async function GET() {
  const body = await buildLlmsTxt();
  return new Response(body, { headers: LLMS_HEADERS });
}

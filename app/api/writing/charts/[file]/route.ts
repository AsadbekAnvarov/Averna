import { getCurrentUser } from "@/lib/auth";
import { reserveLimits } from "@/lib/security/rate-limit";
import { chartForFile } from "@/lib/writing-images/registry";
import { loadWritingImage } from "@/lib/writing-images/load";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const user = await getCurrentUser().catch(() => null);
  if (!user?.id) return new Response(null, { status: 401, headers });
  const { file } = await context.params;
  if (!chartForFile(file)) return new Response(null, { status: 404, headers });
  try {
    const limit = await reserveLimits([{ key: "writing-charts:" + user.id, limit: 180, seconds: 60 }]);
    if (!limit.ok) return new Response(null, { status: 429, headers: { ...headers, "Retry-After": "60" } });
    const bytes = await loadWritingImage(file);
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": "image/webp", "Content-Length": String(bytes.byteLength) },
    });
  } catch {
    return new Response(null, { status: 503, headers: { ...headers, "Retry-After": "10" } });
  }
}

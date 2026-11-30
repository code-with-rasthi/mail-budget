import { NextResponse } from "next/server";
import { getEmailTemplate } from "@/lib/store";
import { renderEmail } from "@/lib/email-render";
import { SAMPLE_POST } from "@/lib/sample-post";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// GET ?audience=paid|free&format=html|text -> the final email, as a subscriber would receive it.
export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const url = new URL(req.url);
    const audience = url.searchParams.get("audience") === "free" ? "free" : "paid";
    const t = getEmailTemplate(id);
    const { html, text } = await renderEmail(t.content, SAMPLE_POST, audience);
    if (url.searchParams.get("format") === "text") {
      return new NextResponse(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "x-email-bytes": String(Buffer.byteLength(html)) } });
  } catch (e) {
    return handleError(e);
  }
}

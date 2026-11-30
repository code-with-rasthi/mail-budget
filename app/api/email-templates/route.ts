import { NextResponse } from "next/server";
import { duplicateEmailTemplate } from "@/lib/store";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

// POST { fromId } -> copy of an email template
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const t = duplicateEmailTemplate(String(body.fromId ?? ""));
    return NextResponse.json({ id: t.id }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}

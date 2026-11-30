import { NextResponse } from "next/server";
import { createTemplate, listTemplates } from "@/lib/store";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listTemplates().map(({ content, ...t }) => ({ ...t, blocks: content.content.length })));
}

// POST { name, fromTemplateId? } -> new template (blank or a copy)
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const t = createTemplate(String(body.name ?? ""), body.fromTemplateId ? String(body.fromTemplateId) : undefined);
    return NextResponse.json({ id: t.id }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}

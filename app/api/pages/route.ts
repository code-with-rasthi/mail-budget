import { NextResponse } from "next/server";
import { createPageFromTemplate, listPages } from "@/lib/store";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listPages().map(({ draft, published, ...p }) => p));
}

// POST { templateId } -> copies the template's JSON into a new page draft
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const p = createPageFromTemplate(String(body.templateId));
    return NextResponse.json({ id: p.id }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}

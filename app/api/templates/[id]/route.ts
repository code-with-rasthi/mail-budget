import { NextResponse } from "next/server";
import { getTemplate, saveTemplate } from "@/lib/store";
import { validateData } from "@/lib/validate";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    return NextResponse.json(getTemplate((await params).id));
  } catch (e) {
    return handleError(e);
  }
}

// PUT { data, version } -> validates against the block registry, then saves
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    const result = validateData(body.data);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 422 });
    const t = saveTemplate(id, result.data, Number(body.version));
    return NextResponse.json({ version: t.version });
  } catch (e) {
    return handleError(e);
  }
}

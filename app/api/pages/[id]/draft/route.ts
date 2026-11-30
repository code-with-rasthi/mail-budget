import { NextResponse } from "next/server";
import { saveDraft } from "@/lib/store";
import { validateData } from "@/lib/validate";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// PUT { data, version } -> 409 if someone saved a newer version, 422 if blocks are invalid
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    const result = validateData(body.data);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 422 });
    const p = saveDraft(id, result.data, Number(body.version));
    return NextResponse.json({ version: p.version });
  } catch (e) {
    return handleError(e);
  }
}

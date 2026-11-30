import { NextResponse } from "next/server";
import { saveEmailTemplate } from "@/lib/store";
import { validateEmailData } from "@/lib/email-validate";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// PUT { data, version } -> 422 if blocks are invalid or the article/footer is missing, 409 on conflict
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    const result = validateEmailData(body.data);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 422 });
    const t = saveEmailTemplate(id, result.data, Number(body.version));
    return NextResponse.json({ version: t.version });
  } catch (e) {
    return handleError(e);
  }
}

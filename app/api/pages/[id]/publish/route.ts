import { NextResponse } from "next/server";
import { publishPage } from "@/lib/store";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// POST -> copies draft into published
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const p = publishPage((await params).id);
    return NextResponse.json({ publishedAt: p.publishedAt });
  } catch (e) {
    return handleError(e);
  }
}

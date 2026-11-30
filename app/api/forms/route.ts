import { NextResponse } from "next/server";
import { addSubmission, getPage } from "@/lib/store";
import { checkSubmission, findForm } from "@/lib/forms";
import { handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

// POST { pageId, formId, values } -> checks values against the *published* form, then stores them.
// Production would add rate limiting, bot protection (e.g. Turnstile) and notification emails.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const page = getPage(String(body.pageId ?? ""));
    if (!page.published) return NextResponse.json({ error: "This form isn't published yet." }, { status: 404 });
    const found = findForm(page.published, String(body.formId ?? ""));
    if (!found) return NextResponse.json({ error: "This form no longer exists. Reload the page." }, { status: 404 });
    if (!found.fields.length) return NextResponse.json({ error: "This form has no fields." }, { status: 422 });
    const result = checkSubmission(found.fields, body.values);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 422 });
    const sub = addSubmission(page.id, String(body.formId), result.values);
    return NextResponse.json({ id: sub.id }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}

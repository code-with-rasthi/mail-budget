import { notFound } from "next/navigation";
import { EmailPreview } from "@/components/EmailPreview";
import { getEmailTemplate, NotFoundError } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EmailPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const t = getEmailTemplate(id);
    return <EmailPreview id={t.id} name={t.name} />;
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
}

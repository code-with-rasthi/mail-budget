import { notFound } from "next/navigation";
import { Editor } from "@/components/Editor";
import { getEmailTemplate, getPage, getTemplate, NotFoundError } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EditPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  try {
    if (kind === "page") {
      const p = getPage(id);
      return <Editor kind="page" id={p.id} name={p.name} initialData={p.draft} initialVersion={p.version} publishedAt={p.publishedAt} />;
    }
    if (kind === "email") {
      const t = getEmailTemplate(id);
      return <Editor kind="email" id={t.id} name={t.name} initialData={t.content} initialVersion={t.version} publishedAt={null} />;
    }
    if (kind === "template") {
      const t = getTemplate(id);
      return <Editor kind="template" id={t.id} name={t.name} initialData={t.content} initialVersion={t.version} publishedAt={null} />;
    }
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  notFound();
}

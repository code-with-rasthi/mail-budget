import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/SiteRenderer";
import { getPage, NotFoundError } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function SitePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ draft?: string }>;
}) {
  const { id } = await params;
  const { draft } = await searchParams;
  let page;
  try {
    page = getPage(id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  const showDraft = draft === "1";
  const data = showDraft ? page.draft : page.published;

  return (
    <>
      {showDraft && (
        <div className="draft-bar">
          Draft preview: readers can&apos;t see this yet. <Link href={`/edit/page/${id}`}>Back to editor</Link>
        </div>
      )}
      {data ? (
        <SiteRenderer data={data} pageId={showDraft ? undefined : id} />
      ) : (
        <div className="unpublished">
          <h1>Not published yet</h1>
          <p>
            Open the editor and click Publish. <Link href={`/edit/page/${id}`}>Open editor</Link>
          </p>
        </div>
      )}
    </>
  );
}

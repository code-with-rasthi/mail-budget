import Link from "next/link";
import { notFound } from "next/navigation";
import { getPage, listSubmissions, NotFoundError } from "@/lib/store";
import { findForm } from "@/lib/forms";

export const dynamic = "force-dynamic";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const show = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? ""));

export default async function Submissions({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let page;
  try {
    page = getPage(id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  const subs = listSubmissions(id);
  const byForm = new Map<string, typeof subs>();
  for (const s of subs) byForm.set(s.formId, [...(byForm.get(s.formId) ?? []), s]);

  return (
    <div className="home">
      <header className="home-head">
        <span className="eyebrow">
          <Link href="/">← Templates and sites</Link>
        </span>
        <h1>Form submissions</h1>
        <p>
          {page.name}. {subs.length ? `${subs.length} submission${subs.length === 1 ? "" : "s"}, newest first.` : "No submissions yet."}
        </p>
      </header>
      {[...byForm.entries()].map(([formId, rows], index) => {
        const def = page.published ? findForm(page.published, formId) : null;
        const cols = def?.fields.map((f) => ({ name: f.name, label: f.label })) ?? [];
        for (const r of rows) for (const k of Object.keys(r.values)) if (!cols.some((c) => c.name === k)) cols.push({ name: k, label: k });
        return (
          <section key={formId} className="home-section">
            <h2>
              {def?.form.props.layerName || `Form ${index + 1}`}
              {!def && " (no longer on the page)"}
            </h2>
            <div className="sub-table-wrap">
              <table className="sub-table">
                <thead>
                  <tr>
                    <th>Received</th>
                    {cols.map((c) => (
                      <th key={c.name}>{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="nowrap">{fmt(r.createdAt)}</td>
                      {cols.map((c) => (
                        <td key={c.name}>{show(r.values[c.name])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

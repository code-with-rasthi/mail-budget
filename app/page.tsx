import Link from "next/link";
import type { Data } from "@puckeditor/core";
import { countSubmissions, listEmailTemplates, listPages, listTemplates } from "@/lib/store";
import { BLOCKS, type BlockName } from "@/lib/blocks-meta";
import { DuplicateEmailButton, DuplicateTemplateButton, NewTemplateForm, UseTemplateButton } from "@/components/HomeActions";
import { blockMeta } from "@/lib/block-lookup";

export const dynamic = "force-dynamic";

function BlockStack({ data }: { data: Data }) {
  const items = data.content.slice(0, 7);
  const brand = (data.root?.props as { theme?: { colors?: { primary?: string } } } | undefined)?.theme?.colors?.primary ?? "#1d5f86";
  if (!items.length) return <div className="stack empty">Empty page</div>;
  return (
    <div className="stack" style={{ ["--b" as string]: brand }}>
      {items.map((it, i) => (
        <div key={i} className={`stack-row t-${it.type}`}>
          <span>{BLOCKS[it.type as BlockName]?.icon}</span>
          {BLOCKS[it.type as BlockName]?.label ?? it.type}
        </div>
      ))}
    </div>
  );
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

export default function Home() {
  const templates = listTemplates();
  const pages = listPages();
  const subCounts = countSubmissions();
  const emails = listEmailTemplates();
  return (
    <div className="home">
      <header className="home-head">
        <span className="eyebrow">Puck playground</span>
        <h1>Templates and sites</h1>
        <p>
          Pick a template to start a site, or edit a template itself. Using a template copies it, so later template edits don&apos;t change sites
          already made from it.
        </p>
      </header>

      <section className="home-section">
        <div className="home-section-head">
          <h2>Templates</h2>
          <NewTemplateForm />
        </div>
        <div className="tpl-grid">
          {templates.map((t) => (
            <article key={t.id} className="tpl-card">
              <BlockStack data={t.content} />
              <div className="tpl-body">
                <h3>{t.name}</h3>
                <p>{t.description}</p>
                <p className="meta">
                  {t.content.content.length} blocks · v{t.version}
                </p>
              </div>
              <div className="tpl-actions">
                <UseTemplateButton templateId={t.id} />
                <Link className="btn ghost" href={`/edit/template/${t.id}`}>
                  Edit template
                </Link>
                <DuplicateTemplateButton templateId={t.id} name={t.name} />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-head">
          <h2>Email templates</h2>
          <p className="meta">Each wraps the article you send. Switching templates keeps the article.</p>
        </div>
        <div className="tpl-grid">
          {emails.map((t) => {
            const rp = (t.content.root?.props ?? {}) as { pageBackground?: string; theme?: { colors?: Record<string, string> } };
            const c = rp.theme?.colors ?? {};
            const tone = (v?: string) => (v?.startsWith("$") ? c[v.slice(1)] : v);
            return (
              <article key={t.id} className="tpl-card">
                <div className="stack email-stack" style={{ background: tone(rp.pageBackground) ?? "#f3f4f6" }}>
                  <div className="email-sheet">
                    {t.content.content.slice(0, 7).map((it, i) => (
                      <div key={i} className={`stack-row t-${it.type}`} style={{ ["--b" as string]: c.primary }}>
                        <span>{blockMeta(it.type)?.icon}</span>
                        {blockMeta(it.type)?.label ?? it.type}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="tpl-body">
                  <h3>{t.name}</h3>
                  <p>{t.description}</p>
                  <p className="meta">v{t.version}</p>
                </div>
                <div className="tpl-actions">
                  <Link className="btn primary" href={`/edit/email/${t.id}`}>
                    Edit email
                  </Link>
                  <Link className="btn ghost" href={`/email/${t.id}/preview`}>
                    Preview
                  </Link>
                  <DuplicateEmailButton fromId={t.id} />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-head">
          <h2>Sites made from templates</h2>
        </div>
        {pages.length === 0 ? (
          <p className="empty-note">No sites yet. Click &quot;Use for a new site&quot; on a template above.</p>
        ) : (
          <div className="page-list">
            {pages.map((p) => (
              <div key={p.id} className="page-row">
                <div>
                  <strong>{p.name}</strong>
                  <span className="meta">
                    Edited {fmt(p.updatedAt)} · {p.published ? `Published ${fmt(p.publishedAt)}` : "Not published"}
                  </span>
                </div>
                <span className={`pill ${p.published ? "live" : "draft"}`}>{p.published ? "Live" : "Draft"}</span>
                <div className="page-actions">
                  <Link className="btn primary" href={`/edit/page/${p.id}`}>
                    Edit
                  </Link>
                  <a className="btn ghost" href={`/site/${p.id}?draft=1`} target="_blank" rel="noreferrer">
                    Preview draft
                  </a>
                  {p.published && (
                    <a className="btn ghost" href={`/site/${p.id}`} target="_blank" rel="noreferrer">
                      View live
                    </a>
                  )}
                  <Link className="btn ghost" href={`/site/${p.id}/submissions`}>
                    Form submissions ({subCounts[p.id] ?? 0})
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

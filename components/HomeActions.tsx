"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed.");
  return json as { id: string };
}

export function UseTemplateButton({ templateId }: { templateId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn primary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const { id } = await post("/api/pages", { templateId });
          router.push(`/edit/page/${id}`);
        } catch {
          setBusy(false);
        }
      }}
    >
      {busy ? "Creating…" : "Use for a new site"}
    </button>
  );
}

export function DuplicateTemplateButton({ templateId, name }: { templateId: string; name: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn ghost"
      onClick={async () => {
        const { id } = await post("/api/templates", { name: `${name} copy`, fromTemplateId: templateId });
        router.push(`/edit/template/${id}`);
      }}
    >
      Duplicate
    </button>
  );
}

export function NewTemplateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="new-tpl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const { id } = await post("/api/templates", { name: name || "Untitled template" });
          router.push(`/edit/template/${id}`);
        } catch {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="new-template-name">New template</label>
      <div className="new-tpl-row">
        <input id="new-template-name" placeholder="Template name, e.g. Podcast show notes" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Creating…" : "Create blank template"}
        </button>
      </div>
    </form>
  );
}

export function DuplicateEmailButton({ fromId }: { fromId: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn ghost"
      onClick={async () => {
        const { id } = await post("/api/email-templates", { fromId });
        router.push(`/edit/email/${id}`);
      }}
    >
      Duplicate
    </button>
  );
}

"use client";
// Shows the final email exactly as rendered on the server: the HTML subscribers receive.
import Link from "next/link";
import { useEffect, useState } from "react";

const GMAIL_CLIP_BYTES = 102 * 1024;

export function EmailPreview({ id, name }: { id: string; name: string }) {
  const [width, setWidth] = useState(760);
  const [audience, setAudience] = useState<"paid" | "free">("paid");
  const [view, setView] = useState<"email" | "text" | "html">("email");
  const [html, setHtml] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    setError("");
    Promise.all([
      fetch(`/email/${id}/html?audience=${audience}`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))),
      fetch(`/email/${id}/html?audience=${audience}&format=text`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))),
    ])
      .then(([h, t]) => {
        if (!alive) return;
        setHtml(h);
        setText(t);
      })
      .catch(() => alive && setError("The email couldn't be rendered. Check the editor for errors and try again."));
    return () => {
      alive = false;
    };
  }, [id, audience]);

  const bytes = new Blob([html]).size;
  const kb = (bytes / 1024).toFixed(1);
  const clipped = bytes > GMAIL_CLIP_BYTES;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="ep">
      <header className="ep-top">
        <Link href={`/edit/email/${id}`} className="ed-back" aria-label="Back to the email editor">
          ←
        </Link>
        <div className="ed-title">
          <span className="ed-kind email">Email preview</span>
          <strong>{name}</strong>
        </div>
        <div className="ed-group" role="group" aria-label="View">
          {(
            [
              ["email", "Email"],
              ["text", "Plain text"],
              ["html", "HTML source"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" className={`ed-seg ${view === k ? "on" : ""}`} onClick={() => setView(k)}>
              {l}
            </button>
          ))}
        </div>
        <div className="ed-group" role="group" aria-label="Screen size">
          {(
            [
              [375, "Phone"],
              [760, "Desktop"],
            ] as const
          ).map(([w, l]) => (
            <button key={w} type="button" className={`ed-seg ${width === w ? "on" : ""}`} onClick={() => setWidth(w)}>
              {l}
            </button>
          ))}
        </div>
        <div className="ed-group" role="group" aria-label="Subscriber type">
          {(
            [
              ["paid", "Paid subscriber"],
              ["free", "Free subscriber"],
            ] as const
          ).map(([a, l]) => (
            <button key={a} type="button" className={`ed-seg ${audience === a ? "on" : ""}`} onClick={() => setAudience(a)}>
              {l}
            </button>
          ))}
        </div>
        <span className={`ep-size ${clipped ? "bad" : ""}`} title="Gmail cuts off emails larger than about 102 KB">
          {html ? `${kb} KB${clipped ? " · Gmail will clip this" : " · under Gmail's 102 KB limit"}` : "…"}
        </span>
        <button type="button" className="ed-btn ghost" onClick={copy} disabled={!html}>
          {copied ? "Copied" : "Copy HTML"}
        </button>
      </header>
      <main className="ep-stage">
        {error ? (
          <p className="ep-error">{error}</p>
        ) : view === "email" ? (
          <iframe title="Email preview" className="ep-frame" style={{ width }} srcDoc={html} sandbox="allow-same-origin allow-popups" />
        ) : (
          <pre className="ep-code">{view === "text" ? text : html}</pre>
        )}
        <p className="ep-note">
          Sample article shown. Merge tags like <code>{"{{unsubscribe_url}}"}</code> are filled in per subscriber when sending. Images here are data URLs; in production they come from
          the CDN, because many email clients block data URLs.
        </p>
      </main>
    </div>
  );
}

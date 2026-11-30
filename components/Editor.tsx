"use client";
// Our own editor screen, composed from Puck's pieces:
// top bar + left panel (Add / Layers / Outline) + canvas + settings panel.
import "@puckeditor/core/puck.css";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Puck, createUsePuck, type Data, type Overrides } from "@puckeditor/core";
import { config } from "@/puck/config";
import { emailConfig } from "@/puck/email/config";
import { blockMeta } from "@/lib/block-lookup";
import type { EditorKind } from "@/lib/types";
import { LayersPanel } from "./LayersPanel";

const usePuck = createUsePuck();

type Status = { kind: "saved" | "dirty" | "saving" | "conflict" | "error"; message?: string };

type VP = { width: number; height: "auto"; label: string; icon: "Smartphone" | "Tablet" | "Monitor" };
const SITE_VIEWPORTS: VP[] = [
  { width: 390, height: "auto", label: "Phone", icon: "Smartphone" },
  { width: 820, height: "auto", label: "Tablet", icon: "Tablet" },
  { width: 1280, height: "auto", label: "Desktop", icon: "Monitor" },
];
// Email: a phone and a typical desktop reading pane.
const EMAIL_VIEWPORTS: VP[] = [
  { width: 375, height: "auto", label: "Phone", icon: "Smartphone" },
  { width: 760, height: "auto", label: "Desktop", icon: "Monitor" },
];

// Override: how each block looks in the "Add" list.
const overrides: Partial<Overrides> = {
  drawerItem: ({ name }) => {
    const meta = blockMeta(name);
    return (
      <div className="drawer-card">
        <span className="drawer-icon" aria-hidden>
          {meta?.icon ?? "□"}
        </span>
        <span className="drawer-text">
          <b>{meta?.label ?? name}</b>
          <small>{meta?.description}</small>
        </span>
        <span className="drawer-grip" aria-hidden>
          ⠿
        </span>
      </div>
    );
  },
};

export function Editor(props: {
  kind: EditorKind;
  id: string;
  name: string;
  initialData: Data;
  initialVersion: number;
  publishedAt: string | null;
}) {
  const { kind, id } = props;
  const [status, setStatus] = useState<Status>({ kind: "saved" });
  const [publishedAt, setPublishedAt] = useState(props.publishedAt);
  const version = useRef(props.initialVersion);
  const latest = useRef<Data>(props.initialData);
  const edits = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);

  const url = kind === "page" ? `/api/pages/${id}/draft` : kind === "email" ? `/api/email-templates/${id}` : `/api/templates/${id}`;
  const viewports = kind === "email" ? EMAIL_VIEWPORTS : SITE_VIEWPORTS;
  // Email blocks get the theme and "preview as" setting through Puck metadata (email blocks can't use CSS variables).
  const metaOf = (d: Data) => {
    const rp = ((d.root as { props?: Record<string, unknown> })?.props ?? {}) as Record<string, unknown>;
    return { theme: rp.theme, audience: rp.previewAs === "free" ? "free" : "paid" };
  };
  const [metadata, setMetadata] = useState(() => metaOf(props.initialData));

  const save = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    if (saving.current) await saving.current;
    const run = (async () => {
      const editsAtStart = edits.current;
      setStatus({ kind: "saving" });
      try {
        const res = await fetch(url, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ data: latest.current, version: version.current }),
        });
        const body = await res.json().catch(() => ({}));
        if (res.status === 409) {
          setStatus({ kind: "conflict", message: body.error });
          return false;
        }
        if (!res.ok) {
          setStatus({ kind: "error", message: (body.errors ?? [body.error ?? "Save failed."]).join(" ") });
          return false;
        }
        version.current = body.version;
        setStatus({ kind: edits.current === editsAtStart ? "saved" : "dirty" });
        return true;
      } catch {
        setStatus({ kind: "error", message: "Can't reach the server. Your changes are kept here; try Save again." });
        return false;
      }
    })();
    saving.current = run;
    const ok = await run;
    saving.current = null;
    return ok;
  }, [url]);

  const onChange = useCallback(
    (data: Data) => {
      if (JSON.stringify(data) === JSON.stringify(latest.current)) return;
      latest.current = data;
      edits.current += 1;
      if (kind === "email") {
        const m = metaOf(data);
        setMetadata((prev) => (JSON.stringify(prev) === JSON.stringify(m) ? prev : m));
      }
      setStatus({ kind: "dirty" });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), 1500);
    },
    [save, kind]
  );

  const publish = useCallback(async () => {
    if (!(await save())) return;
    const res = await fetch(`/api/pages/${id}/publish`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (res.ok) setPublishedAt(body.publishedAt);
    else setStatus({ kind: "error", message: body.error ?? "Publish failed." });
  }, [id, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (edits.current && status.kind !== "saved") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status.kind]);

  return (
    <Puck
      config={kind === "email" ? emailConfig : config}
      data={props.initialData}
      onChange={onChange}
      overrides={overrides}
      metadata={kind === "email" ? metadata : undefined}
      viewports={viewports}
      iframe={{ enabled: true, waitForStyles: true }}
      headerTitle={props.name}
    >
      <div className="ed">
        <TopBar kind={kind} id={id} name={props.name} status={status} publishedAt={publishedAt} onSave={save} onPublish={publish} viewports={viewports} />
        <div className="ed-body">
          <LeftPanel />
          <Canvas viewports={viewports} />
          <RightPanel />
        </div>
      </div>
    </Puck>
  );
}

function TopBar(props: {
  kind: EditorKind;
  id: string;
  name: string;
  status: Status;
  publishedAt: string | null;
  onSave: () => Promise<boolean>;
  onPublish: () => Promise<void>;
  viewports: VP[];
}) {
  const history = usePuck((s) => s.history);
  const dispatch = usePuck((s) => s.dispatch);
  const currentWidth = usePuck((s) => s.appState.ui.viewports.current.width);

  const setViewport = (width: number) =>
    dispatch({
      type: "setUi",
      ui: (prev) => ({ viewports: { ...prev.viewports, current: { width, height: "auto" } } }),
    });

  const statusText: Record<Status["kind"], string> = {
    saved: "All changes saved",
    dirty: "Unsaved changes",
    saving: "Saving…",
    conflict: "Changed in another tab. Reload to continue.",
    error: props.status.message ?? "Save failed",
  };

  return (
    <header className="ed-top">
      <Link href="/" className="ed-back" aria-label="Back to templates and pages">
        ←
      </Link>
      <div className="ed-title">
        <span className={`ed-kind ${props.kind}`}>{props.kind === "page" ? "Site page" : props.kind === "email" ? "Email template" : "Template"}</span>
        <strong>{props.name}</strong>
      </div>

      <div className="ed-group" role="group" aria-label="History">
        <button type="button" className="ed-icon" onClick={() => history.back()} disabled={!history.hasPast} title="Undo">
          ↶
        </button>
        <button type="button" className="ed-icon" onClick={() => history.forward()} disabled={!history.hasFuture} title="Redo">
          ↷
        </button>
      </div>

      <div className="ed-group" role="group" aria-label="Preview size">
        {props.viewports.map((v) => (
          <button
            key={v.label}
            type="button"
            className={`ed-seg ${currentWidth === v.width ? "on" : ""}`}
            onClick={() => setViewport(v.width)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <span className={`ed-status ${props.status.kind}`} role="status">
        {statusText[props.status.kind]}
        {props.status.kind === "conflict" && (
          <button type="button" className="ed-link" onClick={() => location.reload()}>
            Reload
          </button>
        )}
      </span>

      <div className="ed-actions">
        {props.kind === "page" && (
          <>
            <a className="ed-btn ghost" href={`/site/${props.id}?draft=1`} target="_blank" rel="noreferrer">
              Preview draft
            </a>
            {props.publishedAt && (
              <a className="ed-btn ghost" href={`/site/${props.id}`} target="_blank" rel="noreferrer">
                View live
              </a>
            )}
          </>
        )}
        <button type="button" className="ed-btn ghost" onClick={() => void props.onSave()}>
          Save
        </button>
        {props.kind === "email" && (
          <a
            className="ed-btn primary"
            href={`/email/${props.id}/preview`}
            target="_blank"
            rel="noreferrer"
            onClick={() => void props.onSave()}
            title="Saves, then opens the final email HTML"
          >
            Preview email
          </a>
        )}
        {props.kind === "page" ? (
          <button type="button" className="ed-btn primary" onClick={() => void props.onPublish()}>
            Publish
          </button>
        ) : props.kind === "email" ? null : (
          <span className="ed-note">Saved templates are copied into new sites.</span>
        )}
      </div>
    </header>
  );
}

/**
 * In a custom layout Puck.Preview fills its container, so we size it to the chosen device width
 * ourselves. Wider than the space available → the canvas scrolls sideways (no scaling, so Puck's
 * drag overlays stay accurate). On first load, pick the largest device that fits.
 */
function Canvas({ viewports }: { viewports: VP[] }) {
  const width = usePuck((s) => s.appState.ui.viewports.current.width);
  const dispatch = usePuck((s) => s.dispatch);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const avail = ref.current?.clientWidth ?? 1280;
    const fit = [...viewports].reverse().find((v) => v.width <= avail - 32) ?? viewports[0];
    dispatch({ type: "setUi", ui: (prev) => ({ viewports: { ...prev.viewports, current: { width: fit.width, height: "auto" } } }) });
  }, [dispatch, viewports]);
  return (
    <main className="ed-canvas" ref={ref}>
      <div className="ed-frame" style={{ width: width === "100%" ? "100%" : `${width}px` }}>
        <Puck.Preview />
      </div>
      <span className="ed-size">{width === "100%" ? "Full width" : `${width}px`}</span>
    </main>
  );
}

function LeftPanel() {
  const [tab, setTab] = useState<"add" | "layers" | "outline">("add");
  return (
    <aside className="ed-left" aria-label="Blocks and layers">
      <div className="ed-tabs" role="tablist">
        {(
          [
            ["add", "Add"],
            ["layers", "Layers"],
            ["outline", "Puck outline"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      <div className="ed-left-body">
        {tab === "add" && (
          <>
            <p className="panel-hint">Drag a block onto the page, or into a section.</p>
            <Puck.Components />
          </>
        )}
        {tab === "layers" && (
          <>
            <p className="panel-hint">Click to select. Hide keeps a block but removes it from the live site. Lock stops dragging and deleting.</p>
            <LayersPanel />
          </>
        )}
        {tab === "outline" && (
          <>
            <p className="panel-hint">Puck&apos;s built-in outline, for comparison with our Layers panel.</p>
            <Puck.Outline />
          </>
        )}
      </div>
    </aside>
  );
}

function RightPanel() {
  const selected = usePuck((s) => s.selectedItem);
  const dispatch = usePuck((s) => s.dispatch);
  const meta = selected ? blockMeta(selected.type) : null;
  return (
    <aside className="ed-right" aria-label="Settings">
      <div className="ed-right-head">
        <div>
          <span className="eyebrow">{selected ? "Block settings" : "Page settings"}</span>
          <strong>{selected ? meta?.label ?? selected.type : "Brand, font and corners"}</strong>
        </div>
        {selected && (
          <button type="button" className="ed-link" onClick={() => dispatch({ type: "setUi", ui: { itemSelector: null } })}>
            Page settings
          </button>
        )}
      </div>
      <div className="ed-right-body">
        <Puck.Fields />
      </div>
    </aside>
  );
}

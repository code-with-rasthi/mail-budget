"use client";
// Custom layers panel built on Puck's state API (createUsePuck + dispatch).
// Shows every block, including blocks nested in slots, with rename-aware labels,
// show/hide, lock, and move up/down.
import { useState } from "react";
import { createUsePuck, type ComponentData } from "@puckeditor/core";
import { blockMeta } from "@/lib/block-lookup";

const usePuck = createUsePuck();

/* eslint-disable @typescript-eslint/no-explicit-any */
type Item = ComponentData<Record<string, any>>;

function plain(v: unknown): string {
  if (typeof v !== "string") return "";
  return v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function summary(item: Item): string {
  const p = item.props as Record<string, any>;
  if (p.layerName) return p.layerName;
  const text = plain(p.text) || plain(p.label) || plain(p.title) || plain(p.heading) || plain(p.logoText) || plain(p.alt);
  const label = blockMeta(item.type)?.label ?? item.type;
  return text ? `${label}: ${text.length > 28 ? text.slice(0, 28) + "…" : text}` : label;
}

export function LayersPanel() {
  const content = usePuck((s) => s.appState.data.content) as Item[];
  const selectedId = usePuck((s) => (s.selectedItem?.props as any)?.id as string | undefined);
  const dispatch = usePuck((s) => s.dispatch);
  const getSelectorForId = usePuck((s) => s.getSelectorForId);
  const config = usePuck((s) => s.config);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const select = (id: string) => {
    const sel = getSelectorForId(id);
    if (sel) dispatch({ type: "setUi", ui: { itemSelector: sel } });
  };

  const toggle = (item: Item, key: "hidden" | "locked") => {
    const sel = getSelectorForId(item.props.id);
    if (!sel) return;
    dispatch({
      type: "replace",
      destinationIndex: sel.index,
      destinationZone: sel.zone,
      data: { ...item, props: { ...item.props, [key]: !item.props[key] } },
    });
  };

  const move = (item: Item, delta: -1 | 1, siblings: number) => {
    const sel = getSelectorForId(item.props.id);
    if (!sel || item.props.locked) return;
    const to = sel.index + delta;
    if (to < 0 || to >= siblings) return;
    dispatch({ type: "reorder", sourceIndex: sel.index, destinationIndex: to, destinationZone: sel.zone });
  };

  const renderList = (items: Item[], depth: number): React.ReactNode =>
    items.map((item) => {
      const id = item.props.id as string;
      const meta = blockMeta(item.type);
      const fields = (config.components[item.type]?.fields ?? {}) as Record<string, any>;
      const slots = Object.entries(fields).filter(([, f]) => f?.type === "slot");
      const hasChildren = slots.some(([k]) => Array.isArray(item.props[k]) && item.props[k].length);
      const isOpen = !collapsed[id];
      return (
        <li key={id}>
          <div
            className={`layer-row ${selectedId === id ? "on" : ""} ${item.props.hidden ? "dim" : ""}`}
            style={{ paddingLeft: 8 + depth * 14 }}
          >
            <button
              type="button"
              className="layer-caret"
              aria-label={isOpen ? "Collapse" : "Expand"}
              onClick={() => setCollapsed((c) => ({ ...c, [id]: isOpen }))}
              style={{ visibility: hasChildren ? "visible" : "hidden" }}
            >
              {isOpen ? "▾" : "▸"}
            </button>
            <span className="layer-icon" aria-hidden>
              {meta?.icon ?? "□"}
            </span>
            <button type="button" className="layer-name" onClick={() => select(id)} title={summary(item)}>
              {summary(item)}
            </button>
            <span className="layer-flags" aria-hidden>
              {item.props.hidden ? "◌" : ""}
              {item.props.locked ? "🔒" : ""}
            </span>
            <span className="layer-actions">
              <button type="button" title="Move up" onClick={() => move(item, -1, items.length)} disabled={!!item.props.locked}>
                ↑
              </button>
              <button type="button" title="Move down" onClick={() => move(item, 1, items.length)} disabled={!!item.props.locked}>
                ↓
              </button>
              <button
                type="button"
                title={item.props.hidden ? "Show on site" : "Hide on site"}
                className={item.props.hidden ? "active" : ""}
                onClick={() => toggle(item, "hidden")}
              >
                {item.props.hidden ? "◌" : "◉"}
              </button>
              <button
                type="button"
                title={item.props.locked ? "Unlock" : "Lock"}
                className={item.props.locked ? "active" : ""}
                onClick={() => toggle(item, "locked")}
              >
                {item.props.locked ? "🔒" : "🔓"}
              </button>
            </span>
          </div>
          {hasChildren && isOpen && (
            <ul>
              {slots.map(([slotName, f]) => {
                const children = (item.props[slotName] ?? []) as Item[];
                if (!children.length) return null;
                const showSlotLabel = slots.length > 1;
                return (
                  <li key={slotName}>
                    {showSlotLabel && (
                      <div className="layer-slot" style={{ paddingLeft: 26 + depth * 14 }}>
                        {f.label ?? slotName}
                      </div>
                    )}
                    <ul>{renderList(children, depth + 1)}</ul>
                  </li>
                );
              })}
            </ul>
          )}
        </li>
      );
    });

  if (!content.length) {
    return <p className="panel-empty">No blocks yet. Add one from the Add tab.</p>;
  }
  return (
    <ul className="layers" aria-label="Page layers">
      {renderList(content, 0)}
    </ul>
  );
}

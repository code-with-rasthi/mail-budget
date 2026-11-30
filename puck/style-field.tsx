"use client";
// Shared style controls (one custom Puck field used by every block) and the theme editor.
// Responsive values edit the breakpoint that matches the canvas size (Mobile / Tablet / Desktop).
import { useState, type ReactNode } from "react";
import { createUsePuck, type CustomField } from "@puckeditor/core";
import {
  BREAKPOINTS,
  COLUMN_PRESETS,
  bpForWidth,
  bpLabel,
  resolveR,
  type BP,
  type BlockStyle,
  type LayoutKey,
  type R,
  type Sides,
  type SpaceRef,
  type StyleGroup,
} from "@/lib/style";
import { COLOR_TOKENS, FONTS, RADIUS_PRESETS, SPACE_SCALE, THEME_PRESETS, sanitizeTheme, type Theme } from "@/lib/theme";
import { ImagePicker } from "./fields";

const usePuck = createUsePuck();

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

// ---------- helpers ----------
function setIn<T>(obj: T, path: string[], value: unknown): T {
  const [k, ...rest] = path;
  const src = (obj && typeof obj === "object" ? obj : {}) as Record<string, unknown>;
  const next = { ...src };
  const v = rest.length ? setIn(src[k], rest, value) : value;
  const empty = v === undefined || v === "" || (typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length === 0);
  if (empty) delete next[k];
  else next[k] = v;
  return next as T;
}

function useBreakpoint(): [BP, (bp: BP) => void] {
  const width = usePuck((s) => s.appState.ui.viewports.current.width);
  const dispatch = usePuck((s) => s.dispatch);
  const set = (bp: BP) => {
    const vp = BREAKPOINTS.find((b) => b.key === bp)!.viewport;
    dispatch({ type: "setUi", ui: (prev) => ({ viewports: { ...prev.viewports, current: { width: vp, height: "auto" } } }) });
  };
  return [bpForWidth(width), set];
}

function useTheme(): Theme {
  const raw = usePuck((s) => (s.appState.data.root as Any)?.props?.theme);
  return sanitizeTheme(raw);
}

// ---------- small controls ----------
function Seg<T extends string | number>({
  value,
  options,
  onChange,
  muted,
  allowClear = true,
}: {
  value: T | undefined;
  options: { label: ReactNode; value: T; title?: string }[];
  onChange: (v: T | undefined) => void;
  muted?: boolean;
  allowClear?: boolean;
}) {
  return (
    <div className={`se-seg ${muted ? "muted" : ""}`}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          className={value === o.value ? "on" : ""}
          onClick={() => onChange(allowClear && value === o.value && !muted ? undefined : o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SpaceSelect({ value, onChange, muted, label }: { value?: SpaceRef; onChange: (v?: SpaceRef) => void; muted?: boolean; label: string }) {
  return (
    <select aria-label={label} className={`se-select ${muted ? "muted" : ""}`} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as SpaceRef)}>
      <option value="">–</option>
      {SPACE_SCALE.map((s) => (
        <option key={s} value={s}>
          {s}px
        </option>
      ))}
    </select>
  );
}

function NumIn({
  value,
  onChange,
  unit,
  min,
  max,
  step = 1,
  muted,
  label,
  placeholder,
}: {
  value?: number;
  onChange: (v?: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  muted?: boolean;
  label: string;
  placeholder?: string;
}) {
  return (
    <span className={`se-num ${muted ? "muted" : ""}`}>
      <input
        type="number"
        aria-label={label}
        value={value ?? ""}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder ?? "–"}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      />
      {unit && <span>{unit}</span>}
    </span>
  );
}

function ColorPick({ value, onChange, label }: { value?: string; onChange: (v?: string) => void; label: string }) {
  const theme = useTheme();
  const tokens = COLOR_TOKENS.filter(([k]) => !["success", "error", "link"].includes(k));
  const isToken = value?.startsWith("$");
  const shown = isToken ? theme.colors[value!.slice(1) as keyof Theme["colors"]] : value;
  return (
    <div className="se-color" aria-label={label}>
      <div className="se-swatches">
        {tokens.map(([k, name]) => (
          <button
            key={k}
            type="button"
            title={`${name} (theme)`}
            className={value === `$${k}` ? "on" : ""}
            style={{ background: theme.colors[k] }}
            onClick={() => onChange(`$${k}`)}
          />
        ))}
      </div>
      <div className="se-color-row">
        <input type="color" aria-label={`${label}: custom color`} value={shown || "#ffffff"} onChange={(e) => onChange(e.target.value)} />
        <span className="se-color-name">{!value ? "Default" : isToken ? `Theme: ${value.slice(1)}` : value}</span>
        {value && (
          <button type="button" className="se-reset" title="Reset" onClick={() => onChange(undefined)}>
            ↺
          </button>
        )}
      </div>
    </div>
  );
}

/** One responsive property: shows the value at the current breakpoint and where it comes from. */
function RRow<T>({
  label,
  r,
  bp,
  onChange,
  children,
}: {
  label: string;
  r: R<T> | undefined;
  bp: BP;
  onChange: (r: R<T> | undefined) => void;
  children: (value: T | undefined, set: (v: T | undefined) => void, inherited: boolean) => ReactNode;
}) {
  const { value, from } = resolveR(r, bp);
  const own = r?.[bp] !== undefined;
  const set = (v: T | undefined) => {
    const next = { ...(r ?? {}) } as R<T>;
    if (v === undefined) delete next[bp];
    else next[bp] = v;
    onChange(Object.keys(next).length ? next : undefined);
  };
  return (
    <div className="se-row">
      <div className="se-label">
        <span>{label}</span>
        <span className={`se-tag ${own ? "own" : ""}`}>{own ? (bp === "base" ? "Set" : `${bpLabel(bp)} only`) : from ? `From ${bpLabel(from)}` : "Default"}</span>
        {own && (
          <button type="button" className="se-reset" title={`Reset ${bpLabel(bp)} value`} onClick={() => set(undefined)}>
            ↺
          </button>
        )}
      </div>
      {children(value, set, !own && value !== undefined)}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="se-row">
      <div className="se-label">
        <span>{label}</span>
      </div>
      {children}
    </div>
  );
}

function Group({ title, active, open, children }: { title: string; active: boolean; open?: boolean; children: ReactNode }) {
  return (
    <details className="se-group" open={open}>
      <summary>
        {title}
        {active && <span className="se-dot" title="Has custom values" />}
      </summary>
      <div className="se-group-body">{children}</div>
    </details>
  );
}

// ---------- padding (per side, responsive) ----------
function PaddingControl({ r, bp, onChange }: { r: R<Sides> | undefined; bp: BP; onChange: (r: R<Sides> | undefined) => void }) {
  const [mode, setMode] = useState<"all" | "vh" | "sides">("vh");
  const sideValue = (s: keyof Sides) => {
    for (let i = ["base", "tablet", "desktop"].indexOf(bp); i >= 0; i--) {
      const v = r?.[(["base", "tablet", "desktop"] as BP[])[i]]?.[s];
      if (v) return { v, own: i === ["base", "tablet", "desktop"].indexOf(bp) };
    }
    return { v: undefined, own: false };
  };
  const own = !!r?.[bp] && Object.keys(r[bp]!).length > 0;
  const setSides = (patch: Partial<Sides>) => {
    const cur = { ...(r?.[bp] ?? {}) } as Sides;
    for (const [k, v] of Object.entries(patch)) {
      if (v) cur[k as keyof Sides] = v as SpaceRef;
      else delete cur[k as keyof Sides];
    }
    const next = { ...(r ?? {}) } as R<Sides>;
    if (Object.keys(cur).length) next[bp] = cur;
    else delete next[bp];
    onChange(Object.keys(next).length ? next : undefined);
  };
  const sel = (label: string, s: keyof Sides, also?: (keyof Sides)[]) => {
    const { v, own: o } = sideValue(s);
    return (
      <label className="se-mini">
        <span>{label}</span>
        <SpaceSelect
          label={`Padding ${label}`}
          value={v}
          muted={!o}
          onChange={(nv) => setSides(Object.fromEntries([s, ...(also ?? [])].map((k) => [k, nv])))}
        />
      </label>
    );
  };
  return (
    <div className="se-row">
      <div className="se-label">
        <span>Padding</span>
        <span className={`se-tag ${own ? "own" : ""}`}>{own ? (bp === "base" ? "Set" : `${bpLabel(bp)} only`) : "Inherited"}</span>
        {own && (
          <button
            type="button"
            className="se-reset"
            title="Reset"
            onClick={() => {
              const next = { ...(r ?? {}) };
              delete next[bp];
              onChange(Object.keys(next).length ? next : undefined);
            }}
          >
            ↺
          </button>
        )}
      </div>
      <Seg
        value={mode}
        allowClear={false}
        onChange={(m) => m && setMode(m)}
        options={[
          { label: "All", value: "all", title: "Same on all sides" },
          { label: "V / H", value: "vh", title: "Vertical and horizontal" },
          { label: "Sides", value: "sides", title: "Each side separately" },
        ]}
      />
      <div className="se-grid">
        {mode === "all" && sel("All sides", "t", ["r", "b", "l"])}
        {mode === "vh" && (
          <>
            {sel("Vertical", "t", ["b"])}
            {sel("Horizontal", "l", ["r"])}
          </>
        )}
        {mode === "sides" && (
          <>
            {sel("Top", "t")}
            {sel("Right", "r")}
            {sel("Bottom", "b")}
            {sel("Left", "l")}
          </>
        )}
      </div>
    </div>
  );
}

// ---------- style editor ----------
function StyleEditor({
  title,
  value,
  onChange,
  groups,
  layoutKeys,
}: {
  title: string;
  value: BlockStyle | undefined;
  onChange: (v: BlockStyle) => void;
  groups: StyleGroup[];
  layoutKeys: LayoutKey[];
}) {
  const [bp, setBp] = useBreakpoint();
  const s = value ?? {};
  const up = (path: string[]) => (v: unknown) => onChange(setIn(s, path, v));
  const has = (g: keyof BlockStyle) => s[g] !== undefined;

  return (
    <div className="se">
      <div className="se-title">{title}</div>
      <div className="se-bp" role="group" aria-label="Breakpoint to edit">
        {BREAKPOINTS.map((b) => (
          <button key={b.key} type="button" className={bp === b.key ? "on" : ""} onClick={() => setBp(b.key)}>
            {b.label}
            <small>{b.min ? `≥${b.min}` : "base"}</small>
          </button>
        ))}
      </div>
      <p className="se-help">
        Editing <b>{bpLabel(bp)}</b>. Values set on Mobile apply to larger screens unless you override them there.
      </p>

      {groups.includes("layout") && (
        <Group title="Layout" active={has("layout")} open>
          {layoutKeys.includes("preset") && (
            <RRow label="Column layout" r={s.layout?.preset} bp={bp} onChange={up(["layout", "preset"])}>
              {(v, set, inh) => (
                <select className={`se-select ${inh ? "muted" : ""}`} value={v ?? ""} onChange={(e) => set(e.target.value || undefined)} aria-label="Column layout">
                  <option value="">–</option>
                  {Object.entries(COLUMN_PRESETS).map(([k, p]) => (
                    <option key={k} value={k}>
                      {p.label}
                    </option>
                  ))}
                </select>
              )}
            </RRow>
          )}
          {layoutKeys.includes("columns") && (
            <RRow label="Columns" r={s.layout?.columns} bp={bp} onChange={up(["layout", "columns"])}>
              {(v, set, inh) => <Seg muted={inh} value={v} onChange={set} options={[1, 2, 3, 4].map((n) => ({ label: n, value: n }))} />}
            </RRow>
          )}
          {layoutKeys.includes("direction") && (
            <RRow label="Direction" r={s.layout?.direction} bp={bp} onChange={up(["layout", "direction"])}>
              {(v, set, inh) => (
                <Seg
                  muted={inh}
                  value={v}
                  onChange={set}
                  options={[
                    { label: "Stacked", value: "column" },
                    { label: "Inline", value: "row" },
                  ]}
                />
              )}
            </RRow>
          )}
          {layoutKeys.includes("gap") && (
            <RRow label="Gap between items" r={s.layout?.gap} bp={bp} onChange={up(["layout", "gap"])}>
              {(v, set, inh) => <SpaceSelect label="Gap" value={v} muted={inh} onChange={set} />}
            </RRow>
          )}
          {layoutKeys.includes("alignItems") && (
            <RRow label="Align items" r={s.layout?.alignItems} bp={bp} onChange={up(["layout", "alignItems"])}>
              {(v, set, inh) => (
                <Seg
                  muted={inh}
                  value={v}
                  onChange={set}
                  options={[
                    { label: "Top", value: "start" },
                    { label: "Middle", value: "center" },
                    { label: "Bottom", value: "end" },
                    { label: "Stretch", value: "stretch" },
                  ]}
                />
              )}
            </RRow>
          )}
          {layoutKeys.includes("justify") && (
            <RRow label="Distribute items" r={s.layout?.justify} bp={bp} onChange={up(["layout", "justify"])}>
              {(v, set, inh) => (
                <Seg
                  muted={inh}
                  value={v}
                  onChange={set}
                  options={[
                    { label: "Start", value: "start" },
                    { label: "Center", value: "center" },
                    { label: "End", value: "end" },
                    { label: "Spread", value: "between" },
                  ]}
                />
              )}
            </RRow>
          )}
          {layoutKeys.includes("wrap") && (
            <RRow label="Wrap items" r={s.layout?.wrap} bp={bp} onChange={up(["layout", "wrap"])}>
              {(v, set, inh) => (
                <Seg
                  muted={inh}
                  value={v}
                  onChange={set}
                  options={[
                    { label: "Wrap", value: "wrap" },
                    { label: "One line", value: "nowrap" },
                  ]}
                />
              )}
            </RRow>
          )}
        </Group>
      )}

      {groups.includes("spacing") && (
        <Group title="Spacing" active={has("spacing")} open>
          <PaddingControl r={s.spacing?.padding} bp={bp} onChange={up(["spacing", "padding"])} />
          <div className="se-grid">
            <RRow label="Space above" r={s.spacing?.marginTop} bp={bp} onChange={up(["spacing", "marginTop"])}>
              {(v, set, inh) => <SpaceSelect label="Space above" value={v} muted={inh} onChange={set} />}
            </RRow>
            <RRow label="Space below" r={s.spacing?.marginBottom} bp={bp} onChange={up(["spacing", "marginBottom"])}>
              {(v, set, inh) => <SpaceSelect label="Space below" value={v} muted={inh} onChange={set} />}
            </RRow>
          </div>
        </Group>
      )}

      {groups.includes("size") && (
        <Group title="Size" active={has("size")} open={has("size")}>
          <RRow label="Width" r={s.size?.width} bp={bp} onChange={up(["size", "width"])}>
            {(v, set, inh) => (
              <div className="se-inline">
                <Seg
                  muted={inh}
                  value={typeof v === "number" ? undefined : v}
                  onChange={set}
                  options={[
                    { label: "Auto", value: "auto" },
                    { label: "Fill", value: "fill" },
                    { label: "Fit content", value: "content" },
                  ]}
                />
                <NumIn label="Custom width" unit="px" min={0} max={2000} value={typeof v === "number" ? v : undefined} onChange={set} muted={inh} />
              </div>
            )}
          </RRow>
          <RRow label="Max width" r={s.size?.maxWidth} bp={bp} onChange={up(["size", "maxWidth"])}>
            {(v, set, inh) => (
              <div className="se-inline">
                <select
                  className={`se-select ${inh ? "muted" : ""}`}
                  aria-label="Max width"
                  value={typeof v === "number" ? "custom" : v ?? ""}
                  onChange={(e) => set(e.target.value === "custom" ? 600 : ((e.target.value || undefined) as Any))}
                >
                  <option value="">–</option>
                  <option value="none">None</option>
                  <option value="site">Site width (theme)</option>
                  <option value="article">Reading width (theme)</option>
                  <option value="narrow">Narrow (theme)</option>
                  <option value="custom">Custom…</option>
                </select>
                {typeof v === "number" && <NumIn label="Custom max width" unit="px" min={0} max={2000} value={v} onChange={set} muted={inh} />}
              </div>
            )}
          </RRow>
          <RRow label="Minimum height" r={s.size?.minHeight} bp={bp} onChange={up(["size", "minHeight"])}>
            {(v, set, inh) => <NumIn label="Minimum height" unit="px" min={0} max={1200} step={8} value={v} onChange={set} muted={inh} />}
          </RRow>
          <RRow label="Height" r={s.size?.height} bp={bp} onChange={up(["size", "height"])}>
            {(v, set, inh) => (
              <div className="se-inline">
                <Seg muted={inh} value={v === "auto" ? "auto" : undefined} onChange={set} options={[{ label: "Auto", value: "auto" as const }]} />
                <NumIn label="Fixed height" unit="px" min={0} max={2000} step={8} value={typeof v === "number" ? v : undefined} onChange={set} muted={inh} />
              </div>
            )}
          </RRow>
          <RRow label="Max height" r={s.size?.maxHeight} bp={bp} onChange={up(["size", "maxHeight"])}>
            {(v, set, inh) => <NumIn label="Max height" unit="px" min={0} max={2000} step={8} value={v} onChange={set} muted={inh} />}
          </RRow>
          <Row label="Content that doesn't fit">
            <Seg
              value={s.size?.overflow}
              onChange={up(["size", "overflow"])}
              options={[
                { label: "Show", value: "visible" },
                { label: "Clip", value: "hidden" },
                { label: "Scroll", value: "auto" },
              ]}
            />
          </Row>
          <RRow label="Position (when narrower)" r={s.size?.align} bp={bp} onChange={up(["size", "align"])}>
            {(v, set, inh) => (
              <Seg
                muted={inh}
                value={v}
                onChange={set}
                options={[
                  { label: "Left", value: "left" },
                  { label: "Center", value: "center" },
                  { label: "Right", value: "right" },
                ]}
              />
            )}
          </RRow>
        </Group>
      )}

      {groups.includes("typography") && (
        <Group title="Typography" active={has("typography")} open={has("typography")}>
          <Row label="Text role">
            <Seg
              value={s.typography?.role}
              onChange={up(["typography", "role"])}
              options={[
                { label: "Heading", value: "heading" },
                { label: "Body", value: "body" },
                { label: "Small", value: "small" },
                { label: "Eyebrow", value: "eyebrow" },
              ]}
            />
          </Row>
          <RRow label="Font size" r={s.typography?.size} bp={bp} onChange={up(["typography", "size"])}>
            {(v, set, inh) => <NumIn label="Font size" unit="px" min={10} max={120} value={v} onChange={set} muted={inh} />}
          </RRow>
          <RRow label="Text alignment" r={s.typography?.align} bp={bp} onChange={up(["typography", "align"])}>
            {(v, set, inh) => (
              <Seg
                muted={inh}
                value={v}
                onChange={set}
                options={[
                  { label: "Left", value: "left" },
                  { label: "Center", value: "center" },
                  { label: "Right", value: "right" },
                ]}
              />
            )}
          </RRow>
          <div className="se-grid">
            <Row label="Weight">
              <select className="se-select" aria-label="Font weight" value={s.typography?.weight ?? ""} onChange={(e) => up(["typography", "weight"])(e.target.value ? Number(e.target.value) : undefined)}>
                <option value="">–</option>
                {[300, 400, 500, 600, 700, 800].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </Row>
            <Row label="Line height">
              <NumIn label="Line height" min={0.9} max={2.5} step={0.05} value={s.typography?.lineHeight} onChange={up(["typography", "lineHeight"])} />
            </Row>
            <Row label="Letter spacing">
              <NumIn label="Letter spacing" unit="%" min={-10} max={30} value={s.typography?.letterSpacing} onChange={up(["typography", "letterSpacing"])} />
            </Row>
            <Row label="Case">
              <Seg
                value={s.typography?.transform}
                onChange={up(["typography", "transform"])}
                options={[
                  { label: "Aa", value: "none", title: "Normal" },
                  { label: "AA", value: "uppercase", title: "Uppercase" },
                ]}
              />
            </Row>
          </div>
          <Row label="Text color">
            <ColorPick label="Text color" value={s.typography?.color} onChange={up(["typography", "color"])} />
          </Row>
        </Group>
      )}

      {groups.includes("background") && (
        <Group title="Background" active={has("background")} open={has("background")}>
          <Row label="Type">
            <Seg
              value={s.background?.type}
              onChange={up(["background", "type"])}
              options={[
                { label: "None", value: "none" },
                { label: "Color", value: "color" },
                { label: "Gradient", value: "gradient" },
                { label: "Image", value: "image" },
              ]}
            />
          </Row>
          {(s.background?.type === "color" || s.background?.type === "gradient" || s.background?.type === "image") && (
            <Row label={s.background.type === "gradient" ? "From color" : s.background.type === "image" ? "Color behind image" : "Color"}>
              <ColorPick label="Background color" value={s.background?.color} onChange={up(["background", "color"])} />
            </Row>
          )}
          {s.background?.type === "gradient" && (
            <>
              <Row label="To color">
                <ColorPick label="Gradient end color" value={s.background?.color2} onChange={up(["background", "color2"])} />
              </Row>
              <Row label="Angle">
                <NumIn label="Gradient angle" unit="°" min={0} max={360} step={15} value={s.background?.angle} onChange={up(["background", "angle"])} />
              </Row>
            </>
          )}
          {s.background?.type === "image" && (
            <>
              <ImagePicker id="se-bg-image" label="Image" value={s.background?.image ?? ""} onChange={(v) => up(["background", "image"])(v || undefined)} />
              <div className="se-grid">
                <Row label="Fit">
                  <Seg
                    value={s.background?.fit}
                    onChange={up(["background", "fit"])}
                    options={[
                      { label: "Cover", value: "cover" },
                      { label: "Contain", value: "contain" },
                    ]}
                  />
                </Row>
                <Row label="Focus">
                  <Seg
                    value={s.background?.position}
                    onChange={up(["background", "position"])}
                    options={[
                      { label: "Top", value: "top" },
                      { label: "Center", value: "center" },
                      { label: "Bottom", value: "bottom" },
                    ]}
                  />
                </Row>
              </div>
              <Row label="Darken image">
                <NumIn label="Image overlay" unit="%" min={0} max={90} step={5} value={s.background?.overlay} onChange={up(["background", "overlay"])} />
              </Row>
            </>
          )}
        </Group>
      )}

      {groups.includes("border") && (
        <Group title="Border and corners" active={has("border")} open={has("border")}>
          <div className="se-grid">
            <Row label="Thickness">
              <NumIn label="Border thickness" unit="px" min={0} max={12} value={s.border?.width} onChange={up(["border", "width"])} />
            </Row>
            <Row label="Line">
              <Seg
                value={s.border?.style}
                onChange={up(["border", "style"])}
                options={[
                  { label: "—", value: "solid", title: "Solid" },
                  { label: "- -", value: "dashed", title: "Dashed" },
                  { label: "···", value: "dotted", title: "Dotted" },
                ]}
              />
            </Row>
          </div>
          <Row label="Sides">
            <Seg
              value={s.border?.sides}
              onChange={up(["border", "sides"])}
              options={[
                { label: "All", value: "all" },
                { label: "Top", value: "top" },
                { label: "Bottom", value: "bottom" },
                { label: "Top + bottom", value: "y" },
              ]}
            />
          </Row>
          <Row label="Border color">
            <ColorPick label="Border color" value={s.border?.color} onChange={up(["border", "color"])} />
          </Row>
          <Row label="Corners">
            <Seg
              value={s.border?.radius}
              onChange={up(["border", "radius"])}
              options={[
                { label: "Theme", value: "theme" as const },
                ...RADIUS_PRESETS.map((r) => ({ label: r[0].toUpperCase() + r.slice(1), value: r })),
                { label: "Custom", value: "custom" as const },
              ]}
            />
            {s.border?.radius === "custom" && (
              <NumIn label="Corner radius" unit="px" min={0} max={200} value={s.border?.radiusPx} onChange={up(["border", "radiusPx"])} />
            )}
          </Row>
        </Group>
      )}

      {groups.includes("shadow") && (
        <Group title="Shadow" active={has("shadow")} open={has("shadow")}>
          <Seg
            value={s.shadow}
            onChange={up(["shadow"])}
            options={[
              { label: "None", value: "none" },
              { label: "Subtle", value: "subtle" },
              { label: "Raised", value: "raised" },
            ]}
          />
        </Group>
      )}

      {groups.includes("effects") && (
        <Group title="Effects and hover" active={s.effects !== undefined} open={s.effects !== undefined}>
          <div className="se-grid">
            <Row label="Opacity">
              <NumIn label="Opacity" unit="%" min={0} max={100} step={5} value={s.effects?.opacity} onChange={up(["effects", "opacity"])} placeholder="100" />
            </Row>
            <Row label="Layer order">
              <NumIn label="Layer order (z-index)" min={0} max={100} value={s.effects?.zIndex} onChange={up(["effects", "zIndex"])} placeholder="auto" />
            </Row>
          </div>
          <Row label="Position">
            <div className="se-inline">
              <Seg
                value={s.effects?.position}
                onChange={up(["effects", "position"])}
                options={[
                  { label: "Normal", value: "static" },
                  { label: "Relative", value: "relative" },
                  { label: "Stick when scrolling", value: "sticky" },
                ]}
              />
              {s.effects?.position === "sticky" && (
                <NumIn label="Distance from top" unit="px" min={0} max={400} value={s.effects?.top} onChange={up(["effects", "top"])} placeholder="0" />
              )}
            </div>
          </Row>
          <div className="se-sub">On hover</div>
          <Row label="Background">
            <ColorPick label="Hover background" value={s.effects?.hover?.background} onChange={up(["effects", "hover", "background"])} />
          </Row>
          <Row label="Text color">
            <ColorPick label="Hover text color" value={s.effects?.hover?.text} onChange={up(["effects", "hover", "text"])} />
          </Row>
          <Row label="Border color">
            <ColorPick label="Hover border color" value={s.effects?.hover?.border} onChange={up(["effects", "hover", "border"])} />
          </Row>
          <div className="se-grid">
            <Row label="Shadow">
              <Seg
                value={s.effects?.hover?.shadow}
                onChange={up(["effects", "hover", "shadow"])}
                options={[
                  { label: "None", value: "none" },
                  { label: "Subtle", value: "subtle" },
                  { label: "Raised", value: "raised" },
                ]}
              />
            </Row>
            <Row label="Lift up">
              <Seg value={s.effects?.hover?.lift ? "yes" : undefined} onChange={(v) => up(["effects", "hover", "lift"])(v === "yes" || undefined)} options={[{ label: "Lift", value: "yes" }]} />
            </Row>
          </div>
        </Group>
      )}

      {groups.includes("advanced") && (
        <Group title="Advanced" active={has("advanced")} open={has("advanced")}>
          <Row label="Anchor ID (for links like #about)">
            <input
              className="se-text"
              aria-label="Anchor ID"
              placeholder="about"
              value={s.advanced?.anchor ?? ""}
              onChange={(e) => up(["advanced", "anchor"])(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40) || undefined)}
            />
          </Row>
          <Row label="Hide on">
            <div className="se-checks">
              {BREAKPOINTS.map((b) => (
                <label key={b.key}>
                  <input
                    type="checkbox"
                    checked={!!s.advanced?.hideOn?.[b.key]}
                    onChange={(e) => up(["advanced", "hideOn", b.key])(e.target.checked || undefined)}
                  />
                  {b.label}
                </label>
              ))}
            </div>
          </Row>
        </Group>
      )}
    </div>
  );
}

export function styleField(groups: StyleGroup[], layoutKeys: LayoutKey[] = [], label = "Style"): CustomField<BlockStyle> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange }) => <StyleEditor title={label} value={value} onChange={onChange} groups={groups} layoutKeys={layoutKeys} />,
  };
}

// ---------- theme editor (page settings) ----------
function ThemeEditor({ value, onChange }: { value: Theme | undefined; onChange: (t: Theme) => void }) {
  const t = sanitizeTheme(value);
  const up = (path: string[]) => (v: unknown) => onChange(setIn(t, path, v) as Theme);
  return (
    <div className="se theme">
      <p className="se-help">Blocks use these values unless you override them. Changing them updates the whole site.</p>
      <Group title="Start from a preset" active={false} open>
        <div className="se-presets">
          {(Object.keys(THEME_PRESETS) as (keyof typeof THEME_PRESETS)[]).map((k) => {
            const p = THEME_PRESETS[k];
            return (
              <button key={k} type="button" onClick={() => onChange(JSON.parse(JSON.stringify(p)))}>
                <span className="se-preset-sw">
                  <i style={{ background: p.colors.primary }} />
                  <i style={{ background: p.colors.background }} />
                  <i style={{ background: p.colors.heading }} />
                </span>
                <b style={{ fontFamily: FONTS[p.fonts.heading] }}>{k[0].toUpperCase() + k.slice(1)}</b>
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Colors" active={false} open>
        <div className="se-colors">
          {COLOR_TOKENS.map(([k, name]) => (
            <label key={k} className="se-color-token">
              <input type="color" value={t.colors[k]} onChange={(e) => up(["colors", k])(e.target.value)} aria-label={name} />
              <span>{name}</span>
              <code>{t.colors[k]}</code>
            </label>
          ))}
        </div>
      </Group>
      <Group title="Typography" active={false}>
        <div className="se-grid">
          <Row label="Heading font">
            <select className="se-select" value={t.fonts.heading} onChange={(e) => up(["fonts", "heading"])(e.target.value)} aria-label="Heading font">
              {Object.keys(FONTS).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Row>
          <Row label="Body font">
            <select className="se-select" value={t.fonts.body} onChange={(e) => up(["fonts", "body"])(e.target.value)} aria-label="Body font">
              {Object.keys(FONTS).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Row>
          <Row label="Body size">
            <NumIn label="Body size" unit="px" min={14} max={22} value={t.type.baseSize} onChange={(v) => up(["type", "baseSize"])(v ?? 16)} />
          </Row>
          <Row label="Line height">
            <NumIn label="Line height" min={1.1} max={2.2} step={0.05} value={t.type.lineHeight} onChange={(v) => up(["type", "lineHeight"])(v ?? 1.6)} />
          </Row>
          <Row label="Heading weight">
            <select className="se-select" value={t.type.headingWeight} onChange={(e) => up(["type", "headingWeight"])(Number(e.target.value))} aria-label="Heading weight">
              {[500, 600, 700, 800].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </Row>
          <Row label="Heading spacing">
            <NumIn label="Heading letter spacing" unit="%" min={-6} max={10} value={t.type.headingTracking} onChange={(v) => up(["type", "headingTracking"])(v ?? 0)} />
          </Row>
        </div>
      </Group>
      <Group title="Corners" active={false}>
        <Row label="Default corner style (buttons, cards, images)">
          <Seg
            allowClear={false}
            value={t.radius.default}
            onChange={(v) => v && up(["radius", "default"])(v)}
            options={RADIUS_PRESETS.map((r) => ({ label: r[0].toUpperCase() + r.slice(1), value: r }))}
          />
        </Row>
        <div className="se-grid three">
          <Row label="Small">
            <NumIn label="Small radius" unit="px" min={0} max={40} value={t.radius.small} onChange={(v) => up(["radius", "small"])(v ?? 0)} />
          </Row>
          <Row label="Medium">
            <NumIn label="Medium radius" unit="px" min={0} max={60} value={t.radius.medium} onChange={(v) => up(["radius", "medium"])(v ?? 0)} />
          </Row>
          <Row label="Large">
            <NumIn label="Large radius" unit="px" min={0} max={80} value={t.radius.large} onChange={(v) => up(["radius", "large"])(v ?? 0)} />
          </Row>
        </div>
      </Group>
      <Group title="Content widths" active={false}>
        <div className="se-grid">
          {(
            [
              ["site", "Site"],
              ["article", "Reading"],
              ["narrow", "Narrow"],
              ["email", "Email"],
            ] as const
          ).map(([k, label]) => (
            <Row key={k} label={label}>
              <NumIn label={`${label} width`} unit="px" step={10} value={t.widths[k]} onChange={(v) => v && up(["widths", k])(v)} />
            </Row>
          ))}
        </div>
      </Group>
    </div>
  );
}

export const themeField: CustomField<Theme> = {
  type: "custom",
  label: "Theme",
  render: ({ value, onChange }) => <ThemeEditor value={value} onChange={onChange} />,
};

/** A color field limited to theme tokens or a custom hex, for blocks without the full Style panel (email). */
export function colorRefField(label: string): CustomField<string> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange }) => (
      <div className="se se-standalone">
        <div className="se-label">
          <span>{label}</span>
        </div>
        <ColorPick label={label} value={value || undefined} onChange={(v) => onChange(v ?? "")} />
      </div>
    ),
  };
}

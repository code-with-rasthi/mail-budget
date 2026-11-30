// Shared style model for every block: responsive values, CSS generation and validation.
// Pure TypeScript (no React), used by the editor, the live site and the API.
import { RADIUS_PRESETS, SPACE_SCALE, type RadiusPreset } from "./theme";

// ---------- breakpoints (mobile first) ----------
export const BREAKPOINTS = [
  { key: "base", label: "Mobile", min: 0, viewport: 390 },
  { key: "tablet", label: "Tablet", min: 768, viewport: 820 },
  { key: "desktop", label: "Desktop", min: 1024, viewport: 1280 },
] as const;
export type BP = (typeof BREAKPOINTS)[number]["key"];
export const BP_KEYS: BP[] = ["base", "tablet", "desktop"];
export const bpLabel = (bp: BP) => BREAKPOINTS.find((b) => b.key === bp)!.label;
export const bpForWidth = (w: number | "100%"): BP => (w === "100%" || w >= 1024 ? "desktop" : w >= 768 ? "tablet" : "base");

/** A value that can differ per breakpoint. Missing breakpoints inherit from the next smaller one. */
export type R<T> = Partial<Record<BP, T>>;

export function resolveR<T>(r: R<T> | undefined, bp: BP): { value: T | undefined; from: BP | null } {
  if (!r) return { value: undefined, from: null };
  for (let i = BP_KEYS.indexOf(bp); i >= 0; i--) {
    const k = BP_KEYS[i];
    if (r[k] !== undefined) return { value: r[k], from: k };
  }
  return { value: undefined, from: null };
}

// ---------- model ----------
export type SpaceRef = (typeof SPACE_SCALE)[number];
export type Sides = { t?: SpaceRef; r?: SpaceRef; b?: SpaceRef; l?: SpaceRef };
/** "$primary" = theme token, "#1d5f86" = custom color. */
export type ColorRef = string;

export const COLUMN_PRESETS: Record<string, { label: string; tracks: string }> = {
  stack: { label: "Stacked", tracks: "minmax(0,1fr)" },
  equal: { label: "Equal (1:1)", tracks: "repeat(2,minmax(0,1fr))" },
  "wide-left": { label: "Wide left (2:1)", tracks: "minmax(0,2fr) minmax(0,1fr)" },
  "wide-right": { label: "Wide right (1:2)", tracks: "minmax(0,1fr) minmax(0,2fr)" },
  three: { label: "Three equal", tracks: "repeat(3,minmax(0,1fr))" },
  sidebar: { label: "Main + sidebar", tracks: "minmax(0,1fr) 300px" },
};

export type BlockStyle = {
  spacing?: { padding?: R<Sides>; marginTop?: R<SpaceRef>; marginBottom?: R<SpaceRef> };
  size?: {
    width?: R<"auto" | "fill" | "content" | number>;
    maxWidth?: R<"none" | "site" | "article" | "narrow" | number>;
    minHeight?: R<number>;
    height?: R<"auto" | number>;
    maxHeight?: R<number>;
    align?: R<"left" | "center" | "right">;
    overflow?: "visible" | "hidden" | "auto";
  };
  background?: {
    type?: "none" | "color" | "gradient" | "image";
    color?: ColorRef;
    color2?: ColorRef;
    angle?: number;
    image?: string;
    fit?: "cover" | "contain";
    position?: "center" | "top" | "bottom";
    overlay?: number;
  };
  border?: { width?: number; style?: "solid" | "dashed" | "dotted"; color?: ColorRef; sides?: "all" | "top" | "bottom" | "y"; radius?: RadiusPreset | "theme" | "custom"; radiusPx?: number };
  shadow?: "none" | "subtle" | "raised";
  typography?: {
    role?: "inherit" | "heading" | "body" | "small" | "eyebrow";
    size?: R<number>;
    weight?: number;
    lineHeight?: number;
    letterSpacing?: number;
    align?: R<"left" | "center" | "right">;
    color?: ColorRef;
    transform?: "none" | "uppercase";
  };
  layout?: {
    columns?: R<number>;
    preset?: R<string>;
    gap?: R<SpaceRef>;
    direction?: R<"row" | "column">;
    alignItems?: R<"start" | "center" | "end" | "stretch">;
    justify?: R<"start" | "center" | "end" | "between">;
    wrap?: R<"wrap" | "nowrap">;
  };
  effects?: {
    opacity?: number;
    position?: "static" | "relative" | "sticky";
    top?: number;
    zIndex?: number;
    hover?: { background?: ColorRef; text?: ColorRef; border?: ColorRef; shadow?: "none" | "subtle" | "raised"; lift?: boolean };
  };
  advanced?: { anchor?: string; hideOn?: Partial<Record<BP, boolean>> };
};

export type StyleGroup = "spacing" | "size" | "background" | "border" | "shadow" | "typography" | "layout" | "effects" | "advanced";
export type LayoutKey = "columns" | "preset" | "gap" | "direction" | "alignItems" | "justify" | "wrap";

// ---------- CSS generation ----------
const space = (s: SpaceRef) => `var(--s-${s})`;
export const colorCss = (c: ColorRef) => (c.startsWith("$") ? `var(--c-${c.slice(1)})` : c);
const lengthCss = (v: string | number, named: Record<string, string>) => (typeof v === "number" ? `${v}px` : named[v] ?? v);

const WIDTH: Record<string, string> = { auto: "auto", fill: "100%", content: "fit-content" };
const MAXW: Record<string, string> = { none: "none", site: "var(--w-site)", article: "var(--w-article)", narrow: "var(--w-narrow)" };
const ALIGN_BOX: Record<string, string> = {
  left: "margin-left:0;margin-right:auto",
  center: "margin-left:auto;margin-right:auto",
  right: "margin-left:auto;margin-right:0",
};
const ITEMS: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
const JUSTIFY: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", between: "space-between" };
const RANGE: Record<BP, string> = {
  base: "(max-width:767.98px)",
  tablet: "(min-width:768px) and (max-width:1023.98px)",
  desktop: "(min-width:1024px)",
};

/** Class name for a block's generated styles. */
export const blockClass = (id: string) => `pb-${String(id).replace(/[^a-zA-Z0-9_-]/g, "")}`;

/**
 * Builds the CSS for one block. Order of resolution:
 * block CSS + theme tokens → these local values → breakpoint overrides (mobile first).
 * The block marks the element its layout settings apply to with the class `<cls>-lt`
 * (the block root itself, or an inner grid / form).
 */
export function buildBlockCss(cls: string, style: BlockStyle | undefined, opts: { editing?: boolean } = {}): string {
  if (!style) return "";
  const sel = `.site .${cls}`;
  const lt = `.site .${cls}-lt`;
  const out: string[] = [];

  BP_KEYS.forEach((bp) => {
    const root: string[] = [];
    const lay: string[] = [];
    const pad = style.spacing?.padding?.[bp];
    if (pad) {
      if (pad.t) root.push(`padding-top:${space(pad.t)}`);
      if (pad.r) root.push(`padding-right:${space(pad.r)}`);
      if (pad.b) root.push(`padding-bottom:${space(pad.b)}`);
      if (pad.l) root.push(`padding-left:${space(pad.l)}`);
    }
    const mt = style.spacing?.marginTop?.[bp];
    if (mt) root.push(`margin-top:${space(mt)}`);
    const mb = style.spacing?.marginBottom?.[bp];
    if (mb) root.push(`margin-bottom:${space(mb)}`);

    const w = style.size?.width?.[bp];
    if (w !== undefined) root.push(`width:${lengthCss(w, WIDTH)}`);
    const mw = style.size?.maxWidth?.[bp];
    if (mw !== undefined) root.push(`max-width:${lengthCss(mw, MAXW)}`);
    const mh = style.size?.minHeight?.[bp];
    if (mh !== undefined) root.push(`min-height:${mh}px`);
    const h = style.size?.height?.[bp];
    if (h !== undefined) root.push(`height:${h === "auto" ? "auto" : `${h}px`}`);
    const xh = style.size?.maxHeight?.[bp];
    if (xh !== undefined) root.push(`max-height:${xh}px`);
    const al = style.size?.align?.[bp];
    if (al) root.push(ALIGN_BOX[al]);

    const fs = style.typography?.size?.[bp];
    if (fs !== undefined) root.push(`font-size:${fs}px`);
    const ta = style.typography?.align?.[bp];
    if (ta) root.push(`text-align:${ta}`);

    const L = style.layout;
    const cols = L?.columns?.[bp];
    if (cols) lay.push(`display:grid`, `grid-template-columns:repeat(${cols},minmax(0,1fr))`);
    const preset = L?.preset?.[bp];
    if (preset && COLUMN_PRESETS[preset]) lay.push(`display:grid`, `grid-template-columns:${COLUMN_PRESETS[preset].tracks}`);
    const gap = L?.gap?.[bp];
    if (gap) lay.push(`gap:${space(gap)}`);
    const dir = L?.direction?.[bp];
    if (dir) lay.push(`display:flex`, `flex-direction:${dir}`, dir === "row" ? `flex-wrap:wrap` : `flex-wrap:nowrap`);
    const ai = L?.alignItems?.[bp];
    if (ai) lay.push(`align-items:${ITEMS[ai]}`);
    const jc = L?.justify?.[bp];
    if (jc) lay.push(`justify-content:${JUSTIFY[jc]}`);
    const wr = L?.wrap?.[bp];
    if (wr) lay.push(`flex-wrap:${wr}`);

    if (bp === "base") root.push(...baseOnly(style));

    const rules: string[] = [];
    if (root.length) rules.push(`${sel}{${root.join(";")}}`);
    if (lay.length) rules.push(`${lt}{${lay.join(";")}}`);
    if (!rules.length) return;
    const min = BREAKPOINTS.find((b) => b.key === bp)!.min;
    out.push(min ? `@media (min-width:${min}px){${rules.join("")}}` : rules.join(""));
  });

  const hv = style.effects?.hover;
  if (hv && (hv.background || hv.text || hv.border || hv.shadow || hv.lift)) {
    const d: string[] = [];
    if (hv.background) d.push(`background:${colorCss(hv.background)}`);
    if (hv.text) d.push(`color:${colorCss(hv.text)}`);
    if (hv.border) d.push(`border-color:${colorCss(hv.border)}`);
    if (hv.shadow) d.push(`box-shadow:var(--sh-${hv.shadow})`);
    if (hv.lift) d.push(`transform:translateY(-3px)`);
    out.push(`${sel}{transition:background-color .2s,color .2s,border-color .2s,box-shadow .2s,transform .2s}${sel}:hover{${d.join(";")}}`);
  }

  for (const bp of BP_KEYS) {
    if (!style.advanced?.hideOn?.[bp]) continue;
    const rule = opts.editing
      ? `${sel}{opacity:.35;outline:2px dashed #a16207;outline-offset:-2px}`
      : `${sel}{display:none!important}`;
    out.push(`@media ${RANGE[bp]}{${rule}}`);
  }
  return out.join("\n");
}

function baseOnly(s: BlockStyle): string[] {
  const d: string[] = [];
  const bg = s.background;
  if (bg?.type === "color" && bg.color) d.push(`background:${colorCss(bg.color)}`);
  if (bg?.type === "gradient" && bg.color && bg.color2) {
    d.push(`background:linear-gradient(${bg.angle ?? 180}deg,${colorCss(bg.color)},${colorCss(bg.color2)})`);
  }
  if (bg?.type === "image" && bg.image) {
    const o = (bg.overlay ?? 0) / 100;
    const layers = [o > 0 ? `linear-gradient(rgba(0,0,0,${o}),rgba(0,0,0,${o}))` : "", `url("${bg.image.replace(/"/g, "%22")}")`].filter(Boolean);
    d.push(`background-image:${layers.join(",")}`, `background-size:${bg.fit ?? "cover"}`, `background-position:${bg.position ?? "center"}`, `background-repeat:no-repeat`);
    if (bg.color) d.push(`background-color:${colorCss(bg.color)}`);
  }
  if (bg?.type === "none") d.push(`background:transparent`);

  const b = s.border;
  if (b?.width) {
    const val = `${b.width}px ${b.style ?? "solid"} ${colorCss(b.color ?? "$border")}`;
    const sides = b.sides ?? "all";
    if (sides === "all") d.push(`border:${val}`);
    if (sides === "top" || sides === "y") d.push(`border-top:${val}`);
    if (sides === "bottom" || sides === "y") d.push(`border-bottom:${val}`);
  }
  if (b?.radius === "custom") d.push(`border-radius:${b.radiusPx ?? 0}px`);
  else if (b?.radius) d.push(`border-radius:${b.radius === "theme" ? "var(--r-default)" : `var(--r-${b.radius})`}`);
  if (s.size?.overflow) d.push(`overflow:${s.size.overflow}`);
  const fx = s.effects;
  if (fx?.opacity !== undefined) d.push(`opacity:${fx.opacity / 100}`);
  if (fx?.position) d.push(`position:${fx.position}`);
  if (fx?.position === "sticky") d.push(`top:${fx.top ?? 0}px`);
  if (fx?.zIndex !== undefined) d.push(`z-index:${fx.zIndex}`);
  if (s.shadow) d.push(`box-shadow:var(--sh-${s.shadow})`);

  const t = s.typography;
  if (t?.role === "heading") d.push(`font-family:var(--font-heading)`, `font-weight:var(--fw-heading)`, `letter-spacing:var(--ls-heading)`);
  if (t?.role === "body") d.push(`font-family:var(--font-body)`);
  if (t?.role === "small") d.push(`font-size:.875em`);
  if (t?.role === "eyebrow") d.push(`font-size:.78em`, `text-transform:uppercase`, `letter-spacing:.08em`, `font-weight:600`);
  if (t?.weight) d.push(`font-weight:${t.weight}`);
  if (t?.lineHeight) d.push(`line-height:${t.lineHeight}`);
  if (t?.letterSpacing !== undefined) d.push(`letter-spacing:${t.letterSpacing / 100}em`);
  if (t?.color) d.push(`color:${colorCss(t.color)}`);
  if (t?.transform) d.push(`text-transform:${t.transform}`);
  return d;
}

// ---------- validation (used by the API before saving) ----------
const HEX = /^#[0-9a-f]{3,8}$/i;
const TOKEN = /^\$(primary|accent|background|surface|heading|body|muted|border|link|success|error)$/;
const isColor = (v: unknown): v is string => typeof v === "string" && (HEX.test(v) || TOKEN.test(v));
const isSpace = (v: unknown): v is SpaceRef => typeof v === "string" && (SPACE_SCALE as readonly string[]).includes(v);
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === "string" && (list as readonly string[]).includes(v);
const num = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return v !== null && v !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
};
const isImageUrl = (v: unknown): v is string => typeof v === "string" && /^(https?:\/\/|data:image\/)/.test(v) && v.length < 2_000_000;

function rmap<T>(raw: unknown, fn: (v: unknown) => T | undefined): R<T> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: R<T> = {};
  for (const bp of BP_KEYS) {
    const v = fn((raw as Record<string, unknown>)[bp]);
    if (v !== undefined) out[bp] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

function prune<T extends Record<string, unknown>>(o: T): T | undefined {
  const out = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
  return Object.keys(out).length ? out : undefined;
}

/** Keeps only known keys with valid values, clamping numbers to allowed ranges. */
export function sanitizeStyle(raw: unknown): BlockStyle | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const s = raw as Record<string, Record<string, unknown> | string | undefined>;
  const sp = (s.spacing ?? {}) as Record<string, unknown>;
  const sz = (s.size ?? {}) as Record<string, unknown>;
  const bg = (s.background ?? {}) as Record<string, unknown>;
  const bd = (s.border ?? {}) as Record<string, unknown>;
  const ty = (s.typography ?? {}) as Record<string, unknown>;
  const ly = (s.layout ?? {}) as Record<string, unknown>;
  const ad = (s.advanced ?? {}) as Record<string, unknown>;

  const sides = (v: unknown) => {
    if (!v || typeof v !== "object") return undefined;
    const o = v as Record<string, unknown>;
    return prune({ t: isSpace(o.t) ? o.t : undefined, r: isSpace(o.r) ? o.r : undefined, b: isSpace(o.b) ? o.b : undefined, l: isSpace(o.l) ? o.l : undefined });
  };
  const sizeVal = <K extends string>(names: readonly K[], max: number) => (v: unknown) =>
    oneOf(v, names) ? v : num(v, 0, max);

  const style: BlockStyle = {
    spacing: prune({
      padding: rmap(sp.padding, sides),
      marginTop: rmap(sp.marginTop, (v) => (isSpace(v) ? v : undefined)),
      marginBottom: rmap(sp.marginBottom, (v) => (isSpace(v) ? v : undefined)),
    }),
    size: prune({
      width: rmap(sz.width, sizeVal(["auto", "fill", "content"] as const, 2000)),
      maxWidth: rmap(sz.maxWidth, sizeVal(["none", "site", "article", "narrow"] as const, 2000)),
      minHeight: rmap(sz.minHeight, (v) => num(v, 0, 1200)),
      height: rmap(sz.height, (v) => (v === "auto" ? "auto" : num(v, 0, 2000))),
      maxHeight: rmap(sz.maxHeight, (v) => num(v, 0, 2000)),
      overflow: oneOf(sz.overflow, ["visible", "hidden", "auto"] as const) ? sz.overflow : undefined,
      align: rmap(sz.align, (v) => (oneOf(v, ["left", "center", "right"] as const) ? v : undefined)),
    }),
    background: prune({
      type: oneOf(bg.type, ["none", "color", "gradient", "image"] as const) ? bg.type : undefined,
      color: isColor(bg.color) ? bg.color : undefined,
      color2: isColor(bg.color2) ? bg.color2 : undefined,
      angle: num(bg.angle, 0, 360),
      image: isImageUrl(bg.image) ? bg.image : undefined,
      fit: oneOf(bg.fit, ["cover", "contain"] as const) ? bg.fit : undefined,
      position: oneOf(bg.position, ["center", "top", "bottom"] as const) ? bg.position : undefined,
      overlay: num(bg.overlay, 0, 90),
    }),
    border: prune({
      width: num(bd.width, 0, 12),
      style: oneOf(bd.style, ["solid", "dashed", "dotted"] as const) ? bd.style : undefined,
      color: isColor(bd.color) ? bd.color : undefined,
      sides: oneOf(bd.sides, ["all", "top", "bottom", "y"] as const) ? bd.sides : undefined,
      radius: oneOf(bd.radius, [...RADIUS_PRESETS, "theme", "custom"] as const) ? bd.radius : undefined,
      radiusPx: num(bd.radiusPx, 0, 200),
    }),
    shadow: oneOf(s.shadow, ["none", "subtle", "raised"] as const) ? s.shadow : undefined,
    typography: prune({
      role: oneOf(ty.role, ["inherit", "heading", "body", "small", "eyebrow"] as const) ? ty.role : undefined,
      size: rmap(ty.size, (v) => num(v, 10, 120)),
      weight: [300, 400, 500, 600, 700, 800].includes(Number(ty.weight)) ? Number(ty.weight) : undefined,
      lineHeight: num(ty.lineHeight, 0.9, 2.5),
      letterSpacing: num(ty.letterSpacing, -10, 30),
      align: rmap(ty.align, (v) => (oneOf(v, ["left", "center", "right"] as const) ? v : undefined)),
      color: isColor(ty.color) ? ty.color : undefined,
      transform: oneOf(ty.transform, ["none", "uppercase"] as const) ? ty.transform : undefined,
    }),
    layout: prune({
      columns: rmap(ly.columns, (v) => num(v, 1, 6)),
      preset: rmap(ly.preset, (v) => (typeof v === "string" && COLUMN_PRESETS[v] ? v : undefined)),
      gap: rmap(ly.gap, (v) => (isSpace(v) ? v : undefined)),
      direction: rmap(ly.direction, (v) => (oneOf(v, ["row", "column"] as const) ? v : undefined)),
      alignItems: rmap(ly.alignItems, (v) => (oneOf(v, ["start", "center", "end", "stretch"] as const) ? v : undefined)),
      justify: rmap(ly.justify, (v) => (oneOf(v, ["start", "center", "end", "between"] as const) ? v : undefined)),
      wrap: rmap(ly.wrap, (v) => (oneOf(v, ["wrap", "nowrap"] as const) ? v : undefined)),
    }),
    effects: (() => {
      const fx = (s.effects ?? {}) as Record<string, unknown>;
      const hv = (fx.hover ?? {}) as Record<string, unknown>;
      return prune({
        opacity: num(fx.opacity, 0, 100),
        position: oneOf(fx.position, ["static", "relative", "sticky"] as const) ? fx.position : undefined,
        top: num(fx.top, 0, 400),
        zIndex: num(fx.zIndex, 0, 100),
        hover: prune({
          background: isColor(hv.background) ? hv.background : undefined,
          text: isColor(hv.text) ? hv.text : undefined,
          border: isColor(hv.border) ? hv.border : undefined,
          shadow: oneOf(hv.shadow, ["none", "subtle", "raised"] as const) ? hv.shadow : undefined,
          lift: hv.lift === true ? true : undefined,
        }),
      });
    })(),
    advanced: prune({
      anchor: typeof ad.anchor === "string" && /^[a-z][a-z0-9-]{0,40}$/.test(ad.anchor) ? ad.anchor : undefined,
      hideOn: rmap(ad.hideOn, (v) => (v === true ? true : undefined)),
    }),
  };
  return prune(style as Record<string, unknown>) as BlockStyle | undefined;
}

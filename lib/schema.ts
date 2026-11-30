// Schema versions for saved editor JSON. Every document stores root.props.schemaVersion.
// v1: per-block ad-hoc fields (background, padding, align...) and root brandColor/font/radius.
// v2: publication theme tokens in root.props.theme + shared `style` object on every block.
import type { Data } from "@puckeditor/core";
import { BLOCKS, type BlockName } from "./blocks-meta";
import { defaultStyle } from "./block-defaults";
import type { BlockStyle, Sides, SpaceRef } from "./style";
import { FONTS, THEME_PRESETS, type Theme } from "./theme";

export const SCHEMA_VERSION = 2;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Item = { type: string; props: Record<string, any> };

export function needsMigration(data: Data | null | undefined) {
  return !!data && (data.root as any)?.props?.schemaVersion !== SCHEMA_VERSION;
}

export function migrateData(data: Data): Data {
  if (!needsMigration(data)) return data;
  const rootProps = { ...((data.root as any)?.props ?? {}) };
  rootProps.theme = rootProps.theme ?? themeFromV1(rootProps);
  delete rootProps.brandColor;
  delete rootProps.font;
  delete rootProps.radius;
  rootProps.schemaVersion = SCHEMA_VERSION;
  return { ...data, root: { ...(data.root as any), props: rootProps }, content: (data.content as Item[]).map(migrateItem) } as Data;
}

function themeFromV1(p: Record<string, any>): Theme {
  const editorial = p.font === "Merriweather";
  const t: Theme = JSON.parse(JSON.stringify(editorial ? THEME_PRESETS.editorial : THEME_PRESETS.modern));
  if (typeof p.brandColor === "string" && /^#[0-9a-f]{3,8}$/i.test(p.brandColor)) {
    t.colors.primary = p.brandColor;
    t.colors.link = p.brandColor;
  }
  if (typeof p.font === "string" && FONTS[p.font]) t.fonts.heading = p.font;
  t.radius.default = p.radius === "2" ? "small" : p.radius === "16" ? "large" : "medium";
  return t;
}

const pad = (v: SpaceRef, h: SpaceRef): Sides => ({ t: v, b: v, l: h, r: h });

function migrateItem(item: Item): Item {
  const p: Record<string, any> = { ...item.props };
  const legacyStyleString = typeof p.style === "string" ? (p.style as string) : undefined;
  const style: BlockStyle = p.style && typeof p.style === "object" ? p.style : defaultStyle(item.type);

  switch (item.type) {
    case "Hero": {
      if (p.image) style.background = { type: "image", image: p.image, overlay: p.overlay ?? 0, color: p.background || undefined };
      else if (p.background) style.background = { type: "color", color: p.background };
      const desk: SpaceRef = p.height === "small" ? "48" : p.height === "large" ? "96" : "64";
      style.spacing = { padding: { ...(style.spacing?.padding ?? {}), desktop: pad(desk, "48") } };
      for (const k of ["background", "image", "overlay", "height"]) delete p[k];
      break;
    }
    case "Section": {
      if (p.background) style.background = { type: "color", color: p.background };
      if (p.padding) {
        const v: SpaceRef = p.padding === "small" ? "24" : p.padding === "large" ? "64" : "48";
        style.spacing = { padding: { base: pad(v === "64" ? "48" : v, "16"), desktop: pad(v, "48") } };
      }
      p.width = p.width === "narrow" ? "narrow" : "site";
      delete p.background;
      delete p.padding;
      break;
    }
    case "Columns":
      if (p.gap === "small") style.layout = { ...style.layout, gap: { base: "16", desktop: "24" } };
      delete p.gap;
      break;
    case "Heading":
    case "Text":
      if (p.align === "left" || p.align === "center") style.typography = { ...style.typography, align: { base: p.align } };
      if (item.type === "Heading" && p.level === "h1") style.typography = { ...style.typography, role: "heading", size: { base: 36, tablet: 48, desktop: 64 } };
      delete p.align;
      break;
    case "Button":
      p.size = p.size ?? "md";
      break;
    case "Image":
      if (p.width === "small" || p.width === "medium") style.size = { ...style.size, maxWidth: { base: p.width === "small" ? 240 : 480 } };
      if (p.rounded === "no") style.border = { ...style.border, radius: "none" };
      p.ratio = p.ratio ?? "auto";
      p.fit = p.fit ?? "cover";
      p.caption = p.caption ?? "";
      delete p.width;
      delete p.rounded;
      break;
    case "Spacer":
      if (p.size) style.size = { minHeight: { base: Number(p.size) || 32 } };
      delete p.size;
      break;
    case "PostList":
      p.card = p.layout === "list" ? "compact" : "card";
      if (p.layout === "list") style.layout = { ...style.layout, columns: { base: 1 } };
      delete p.layout;
      break;
    case "SubscribeForm":
      p.variant = legacyStyleString === "inline" ? "plain" : "card";
      break;
  }
  p.style = style;

  for (const slotName of Object.keys(BLOCKS[item.type as BlockName]?.slots ?? {})) {
    if (Array.isArray(p[slotName])) p[slotName] = p[slotName].map(migrateItem);
  }
  return { ...item, props: p };
}

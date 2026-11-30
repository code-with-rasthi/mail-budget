// Server-side checks for email template JSON before saving.
import sanitizeHtml from "sanitize-html";
import type { Data } from "@puckeditor/core";
import { EMAIL_BLOCKS, EMAIL_ROOT_BLOCKS, EMAIL_SCHEMA_VERSION, type EmailBlockName } from "./email-meta";
import { sanitizeTheme } from "./theme";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Item = { type: string; props: Record<string, any> };

const EMAIL_HTML: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "span"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto"],
};

const HEX = /^#[0-9a-f]{3,8}$/i;
const TOKEN = /^\$(primary|accent|background|surface|heading|body|muted|border|link|success|error)$/;
const COLOR_KEYS = new Set(["background", "textColor", "color", "borderColor", "pageBackground", "contentBackground"]);
const URL_KEYS = new Set(["url", "link"]);
const IMAGE_KEYS = new Set(["logoImage", "src", "avatar"]);
const NUMBER_LIMITS: Record<string, [number, number]> = {
  logoWidth: [20, 400],
  paddingY: [0, 120],
  paddingX: [0, 120],
  radius: [0, 999],
  gap: [0, 64],
  size: [10, 72],
  lineHeight: [1, 2.4],
  marginBottom: [0, 64],
  width: [0, 640],
  thickness: [0, 8],
  widthPct: [10, 100],
  spacing: [0, 64],
  height: [0, 160],
  titleSize: [16, 64],
};

const okUrl = (v: string) => /^(https?:\/\/|mailto:|#|\{\{[a-z_]+\}\})/.test(v);
const okImage = (v: string) => /^(https?:\/\/|data:image\/)/.test(v) && v.length < 2_000_000;

export type EmailValidation = { ok: true; data: Data } | { ok: false; errors: string[] };

export function validateEmailData(input: unknown): EmailValidation {
  const data = input as Data;
  if (!data || typeof data !== "object" || !Array.isArray(data.content)) return { ok: false, errors: ["Email data must have a content array."] };
  const rootProps = ((data.root as any)?.props ?? {}) as Record<string, any>;
  if (rootProps.schemaVersion !== EMAIL_SCHEMA_VERSION) return { ok: false, errors: ["This email was saved by an older editor. Reload to upgrade it."] };

  const errors: string[] = [];
  const counts: Record<string, number> = {};
  const seen = new Set<string>();

  const walk = (items: unknown, allowed: EmailBlockName[], where: string): Item[] => {
    if (!Array.isArray(items)) return [];
    return items.map((raw, i) => {
      const item = raw as Item;
      const at = `${where}[${i}]`;
      const meta = EMAIL_BLOCKS[item?.type as EmailBlockName];
      if (!meta) {
        errors.push(`${at}: unknown email block "${item?.type}".`);
        return item;
      }
      if (!allowed.includes(item.type as EmailBlockName)) errors.push(`${at}: "${meta.label}" can't go here.`);
      const id = item.props?.id;
      if (typeof id !== "string" || !id || seen.has(id)) errors.push(`${at}: missing or duplicate block id.`);
      else seen.add(id);
      if (!item.props?.hidden) counts[item.type] = (counts[item.type] ?? 0) + 1;

      const props: Record<string, any> = { ...item.props };
      for (const [k, v] of Object.entries(props)) {
        if (COLOR_KEYS.has(k)) props[k] = typeof v === "string" && (HEX.test(v) || TOKEN.test(v)) ? v : "";
        else if (URL_KEYS.has(k)) props[k] = typeof v === "string" && okUrl(v.trim()) ? v.trim().slice(0, 1000) : "";
        else if (IMAGE_KEYS.has(k)) props[k] = typeof v === "string" && okImage(v) ? v : "";
        else if (NUMBER_LIMITS[k] && !(k === "radius" && v === "theme") && !(k === "size" && typeof v === "string")) {
          const [min, max] = NUMBER_LIMITS[k];
          const x = Number(v);
          props[k] = Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : min;
        } else if (typeof v === "string" && !["text"].includes(k)) props[k] = v.slice(0, 2000);
      }
      for (const f of meta.htmlFields ?? []) {
        if (typeof props[f] === "string") props[f] = sanitizeHtml(props[f], EMAIL_HTML);
      }
      if (item.type === "ESocial") {
        props.links = (Array.isArray(props.links) ? props.links : [])
          .slice(0, 12)
          .map((l: any) => ({ label: String(l?.label ?? "").slice(0, 40), url: typeof l?.url === "string" && okUrl(l.url) ? l.url : "#" }));
      }
      for (const [slot, slotAllowed] of Object.entries(meta.slots ?? {})) props[slot] = walk(props[slot] ?? [], slotAllowed, `${at}.${slot}`);
      return { ...item, props };
    });
  };

  const content = walk(data.content, EMAIL_ROOT_BLOCKS, "content");
  if ((counts.EPost ?? 0) !== 1) errors.push("An email template needs exactly one Article content block (where the post goes).");
  if ((counts.EFooter ?? 0) !== 1) errors.push("An email template needs exactly one Footer (it holds the unsubscribe link).");
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };

  const color = (v: unknown, d: string) => (typeof v === "string" && (HEX.test(v) || TOKEN.test(v)) ? v : d);
  const root = {
    ...(data.root as object),
    props: {
      title: String(rootProps.title ?? "").slice(0, 120),
      preheader: String(rootProps.preheader ?? "").slice(0, 200),
      previewAs: rootProps.previewAs === "free" ? "free" : "paid",
      pageBackground: color(rootProps.pageBackground, "#f3f4f6"),
      contentBackground: color(rootProps.contentBackground, "#ffffff"),
      theme: sanitizeTheme(rootProps.theme),
      schemaVersion: EMAIL_SCHEMA_VERSION,
    },
  };
  return { ok: true, data: { ...data, root, content } as Data };
}

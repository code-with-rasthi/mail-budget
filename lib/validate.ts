// Server-side validation of editor JSON, using the same block registry as the editor.
// In the real project this runs in the NestJS API before every save.
import sanitizeHtml from "sanitize-html";
import type { Data } from "@puckeditor/core";
import { BLOCKS, FIELD_KINDS, ROOT_BLOCKS, slugify, type BlockName } from "./blocks-meta";
import { sanitizeStyle } from "./style";
import { sanitizeTheme } from "./theme";
import { SCHEMA_VERSION } from "./schema";

const MAX_BLOCKS = 300;

type Item = { type: string; props: Record<string, unknown> & { id?: string } };

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "span", "figure", "figcaption", "section", "style"]),
  allowedAttributes: {
    "*": ["class", "style", "id", "title", "aria-label"],
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height", "loading"],
  },
  allowedSchemes: ["http", "https", "mailto", "data"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowVulnerableTags: true, // allows <style>; scripts, iframes and on* handlers are still removed
};

export function sanitizeCustomHtml(html: string) {
  return sanitizeHtml(html, SANITIZE);
}

export type ValidationResult = { ok: true; data: Data } | { ok: false; errors: string[] };

export function validateData(input: unknown): ValidationResult {
  const errors: string[] = [];
  const data = input as Data;
  if (!data || typeof data !== "object" || !Array.isArray((data as Data).content)) {
    return { ok: false, errors: ["Page data must have a content array."] };
  }
  const rootProps = ((data.root as { props?: Record<string, unknown> })?.props ?? {}) as Record<string, unknown>;
  if (rootProps.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, errors: [`This page was made with an older editor (schema ${String(rootProps.schemaVersion ?? 1)}). Reload the editor to upgrade it.`] };
  }
  let count = 0;
  const seen = new Set<string>();

  const walk = (items: unknown, allowed: BlockName[], where: string): Item[] => {
    if (!Array.isArray(items)) {
      errors.push(`${where} must be a list of blocks.`);
      return [];
    }
    return items.map((raw, i) => {
      const item = raw as Item;
      const at = `${where}[${i}]`;
      count++;
      if (!item || typeof item.type !== "string" || typeof item.props !== "object") {
        errors.push(`${at} is not a valid block.`);
        return item;
      }
      const meta = BLOCKS[item.type as BlockName];
      if (!meta) {
        errors.push(`${at}: unknown block type "${item.type}".`);
        return item;
      }
      if (!allowed.includes(item.type as BlockName)) {
        errors.push(`${at}: "${meta.label}" can't be placed here.`);
      }
      const bid = item.props.id;
      if (typeof bid !== "string" || !bid) errors.push(`${at}: block is missing its id.`);
      else if (seen.has(bid)) errors.push(`${at}: duplicate block id "${bid}".`);
      else seen.add(bid);

      const props: Record<string, unknown> = { ...item.props };
      for (const key of meta.styleProps ?? ["style"]) {
        const style = sanitizeStyle(props[key]);
        if (style) props[key] = style;
        else delete props[key];
      }
      if (item.type === "PostList") {
        const parts = ["image", "date", "author", "excerpt", "badge", "readMore"];
        props.show = Array.isArray(props.show) ? (props.show as unknown[]).filter((v) => typeof v === "string" && parts.includes(v)) : undefined;
        if (!["card", "image", "compact", "featured"].includes(String(props.variant))) props.variant = "card";
        if (!["16/9", "3/2", "4/3", "1/1"].includes(String(props.imageRatio))) props.imageRatio = "16/9";
        props.readMoreLabel = String(props.readMoreLabel ?? "").slice(0, 40);
        delete props.card; // replaced by `variant`
        if (!["latest", "free", "paid", "selected"].includes(String(props.source))) props.source = "latest";
        props.selected = Array.isArray(props.selected) ? (props.selected as unknown[]).filter((v) => typeof v === "string" && /^\d{1,3}$/.test(v)).slice(0, 50) : [];
      }
      const pick = (key: string, allowed: string[], fallback: string) => {
        if (!allowed.includes(String(props[key]))) props[key] = fallback;
      };
      const text = (key: string, max: number) => {
        props[key] = String(props[key] ?? "").slice(0, max);
      };
      if (item.type === "Navbar") {
        pick("variant", ["classic", "centered", "split", "minimal"], "classic");
        pick("sticky", ["no", "yes"], "no");
        if (props.logoImage && !/^(https?:\/\/|data:image\/)/.test(String(props.logoImage))) props.logoImage = "";
      }
      if (item.type === "Box") {
        pick("mode", ["stack", "row", "grid"], "stack");
        pick("look", ["plain", "card", "outlined", "tinted"], "plain");
        pick("tag", ["div", "section", "article", "aside", "header", "footer", "nav"], "div");
        const link = String(props.link ?? "").trim();
        props.link = /^(https?:\/\/|\/|#|mailto:)/.test(link) ? link.slice(0, 500) : "";
        props.linkNewTab = props.linkNewTab === true;
        props.className = String(props.className ?? "").replace(/[^a-zA-Z0-9_ -]/g, "").slice(0, 80);
        text("ariaLabel", 120);
      }
      if (item.type === "Form") {
        text("submitLabel", 60);
        text("successMessage", 500);
        pick("buttonVariant", ["primary", "secondary", "outline"], "primary");
        pick("buttonWidth", ["auto", "full"], "auto");
      }
      if (item.type === "FormField") {
        pick("kind", FIELD_KINDS.map(([k]) => k), "text");
        pick("width", ["half", "full"], "full");
        text("label", 200);
        text("placeholder", 200);
        text("help", 300);
        text("options", 4000);
        props.required = props.required === true;
        const name = String(props.name ?? "");
        props.name = name && /^[a-z0-9_]{1,40}$/.test(name) ? name : slugify(String(props.label ?? ""));
      }
      for (const f of meta.htmlFields ?? []) {
        if (typeof props[f] === "string") props[f] = sanitizeCustomHtml(props[f] as string);
      }
      for (const [slot, slotAllowed] of Object.entries(meta.slots ?? {})) {
        props[slot] = walk(props[slot] ?? [], slotAllowed, `${at}.${slot}`);
      }
      return { ...item, props };
    });
  };

  const content = walk(data.content, ROOT_BLOCKS, "content");
  if (count > MAX_BLOCKS) errors.push(`A page can have at most ${MAX_BLOCKS} blocks (this one has ${count}).`);
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  const root = {
    ...(data.root as object),
    props: { title: String(rootProps.title ?? "").slice(0, 200), theme: sanitizeTheme(rootProps.theme), schemaVersion: SCHEMA_VERSION },
  };
  return { ok: true, data: { ...data, root, content } as Data };
}

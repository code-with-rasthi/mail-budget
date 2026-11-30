// Default style for each block type. Used by the editor (new blocks) and by the
// schema migration (old blocks that had no style yet).
import type { BlockName } from "./blocks-meta";
import type { BlockStyle } from "./style";

const sectionPadding = {
  base: { t: "32", b: "32", l: "16", r: "16" },
  tablet: { t: "48", b: "48", l: "32", r: "32" },
  desktop: { t: "64", b: "64", l: "48", r: "48" },
} as const;

export const DEFAULT_STYLES: Record<BlockName, BlockStyle> = {
  Navbar: {
    spacing: { padding: { base: { t: "16", b: "16", l: "16", r: "16" }, tablet: { l: "48", r: "48" } } },
    border: { width: 1, sides: "bottom", color: "$border" },
  },
  Hero: {
    spacing: {
      padding: {
        base: { t: "48", b: "48", l: "16", r: "16" },
        tablet: { t: "64", b: "64", l: "32", r: "32" },
        desktop: { t: "96", b: "96", l: "48", r: "48" },
      },
    },
    background: { type: "color", color: "$primary" },
  },
  Section: { spacing: { padding: { ...sectionPadding } } },
  Columns: {
    layout: { preset: { base: "stack", tablet: "equal" }, gap: { base: "24", desktop: "48" }, alignItems: { base: "center" } },
  },
  Heading: { typography: { role: "heading" }, spacing: { marginBottom: { base: "12" } } },
  Text: { spacing: { marginBottom: { base: "12" } } },
  Button: { spacing: { marginTop: { base: "8" }, marginBottom: { base: "8" } }, border: { radius: "theme" } },
  Image: { size: { width: { base: "fill" } }, border: { radius: "theme" } },
  Spacer: { size: { minHeight: { base: 32, tablet: 48 } } },
  PostList: {
    spacing: { padding: { ...sectionPadding } },
    layout: { columns: { base: 1, tablet: 2, desktop: 3 }, gap: { base: "16", tablet: "24" } },
  },
  SubscribeForm: {
    spacing: { padding: { base: { t: "32", b: "32", l: "16", r: "16" }, tablet: { t: "48", b: "48", l: "32", r: "32" } } },
    layout: { direction: { base: "column", tablet: "row" }, gap: { base: "8" } },
  },
  Testimonials: {
    spacing: { padding: { ...sectionPadding } },
    layout: { columns: { base: 1, tablet: 2 }, gap: { base: "24" } },
  },
  Footer: {
    spacing: { padding: { base: { t: "24", b: "24", l: "16", r: "16" }, tablet: { l: "48", r: "48" } } },
    border: { width: 1, sides: "top", color: "$border" },
    typography: { role: "small", color: "$muted" },
  },
  CustomHtml: {},
  Box: { layout: { gap: { base: "16" } } },
  Form: {
    layout: { columns: { base: 1, tablet: 2 }, gap: { base: "16" } },
    size: { maxWidth: { base: "article" }, align: { base: "center" } },
  },
  FormField: {},
};

export const defaultStyle = (type: string): BlockStyle =>
  JSON.parse(JSON.stringify(DEFAULT_STYLES[type as BlockName] ?? {}));

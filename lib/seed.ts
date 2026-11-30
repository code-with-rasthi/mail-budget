import type { Data } from "@puckeditor/core";
import type { TemplateDoc } from "./types";
import { defaultStyle } from "./block-defaults";
import type { BlockStyle } from "./style";
import { SCHEMA_VERSION } from "./schema";
import { THEME_PRESETS, type Theme } from "./theme";

let counter = 0;
const uid = (type: string) => `${type}-${(++counter).toString(36)}${Math.random().toString(36).slice(2, 7)}`;

type Item = { type: string; props: Record<string, unknown> };
/** Block with default style merged with overrides (shallow per style group). */
const b = (type: string, props: Record<string, unknown> = {}, style: BlockStyle = {}): Item => ({
  type,
  props: { id: uid(type), layerName: "", hidden: false, locked: false, ...props, style: { ...defaultStyle(type), ...style } },
});

const doc = (title: string, theme: Theme, content: Item[]): Data =>
  ({ root: { props: { title, theme, schemaVersion: SCHEMA_VERSION } }, content }) as unknown as Data;

const heroTitle: BlockStyle = { typography: { role: "heading", size: { base: 36, tablet: 48, desktop: 64 } } };

const portrait =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9d8c4"/><stop offset="1" stop-color="#b9876a"/></linearGradient></defs><rect width="600" height="420" fill="url(#g)"/><circle cx="300" cy="170" r="70" fill="#fff" fill-opacity=".55"/><rect x="180" y="260" width="240" height="120" rx="60" fill="#fff" fill-opacity=".55"/></svg>`
  );

export function seedTemplates(): TemplateDoc[] {
  const now = new Date().toISOString();

  const morning = doc("The Morning Brief", { ...THEME_PRESETS.modern }, [
    b("Navbar", { logoText: "The Morning Brief", links: [{ label: "Archive", href: "#posts" }, { label: "About", href: "#about" }], ctaLabel: "Subscribe" }),
    b(
      "Hero",
      {
        align: "center",
        tone: "light",
        content: [
          b("Text", { text: "<p>Weekday mornings · 5 minutes</p>" }, { typography: { role: "eyebrow", color: "$accent" } }),
          b("Heading", { text: "Smart news in five minutes", level: "h1" }, heroTitle),
          b("Text", { text: "<p>Every weekday at 7am: the three stories that matter, explained without the noise.</p>" }, { size: { maxWidth: { base: "narrow" }, align: { base: "center" } } }),
          b("Button", { label: "Subscribe free", href: "#subscribe", variant: "secondary", size: "lg" }),
        ],
      },
      { background: { type: "gradient", color: "#0f2a3d", color2: "$primary", angle: 160 } }
    ),
    b("PostList", { title: "Latest issues", count: 6, variant: "featured", show: ["image", "date", "excerpt", "badge"], imageRatio: "16/9", titleSize: "m", excerptLines: "2", readMoreLabel: "Read more →", cardStyle: {} }),
    b(
      "SubscribeForm",
      { heading: "Join 42,000 readers", text: "Free, every weekday. Unsubscribe anytime.", buttonText: "Subscribe", variant: "card" },
      { spacing: { padding: { base: { t: "32", b: "48", l: "16", r: "16" } } } }
    ),
    b("Footer", { text: "© 2026 The Morning Brief", links: [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }] }),
  ]);

  const essays = doc("Field Notes", { ...THEME_PRESETS.editorial }, [
    b("Navbar", { logoText: "Field Notes", links: [{ label: "Essays", href: "#posts" }], ctaLabel: "Get the letter" }, { border: { width: 0 } }),
    b(
      "Hero",
      {
        align: "left",
        tone: "dark",
        content: [
          b("Heading", { text: "Long letters about slow living", level: "h1" }, { typography: { role: "heading", size: { base: 34, tablet: 44, desktop: 56 } }, size: { maxWidth: { base: 720 } } }),
          b("Text", { text: "<p>One essay a month on craft, cities and paying attention.</p>" }),
          b("Button", { label: "Read the latest", href: "#posts", variant: "outline", size: "md" }),
        ],
      },
      { background: { type: "color", color: "$surface" } }
    ),
    b(
      "Section",
      {
        width: "site",
        content: [
          b(
            "Columns",
            {
              columns: "2",
              left: [b("Image", { src: portrait, alt: "Portrait of the writer", ratio: "4/3", fit: "cover", caption: "" })],
              middle: [],
              right: [
                b("Heading", { text: "About the writer", level: "h2" }),
                b("Text", { text: "<p>I write from a small flat above a bakery. Readers get one essay a month, and paid members get the audio version and the notebook.</p>" }),
                b("Button", { label: "Become a member", href: "#subscribe", variant: "primary", size: "md" }),
              ],
            },
            { layout: { preset: { base: "stack", tablet: "wide-right" }, gap: { base: "24", desktop: "48" }, alignItems: { base: "center" } } }
          ),
        ],
      },
      { advanced: { anchor: "about" } }
    ),
    b("PostList", { title: "Recent essays", count: 4, variant: "compact", show: ["date", "excerpt", "readMore"], imageRatio: "16/9", titleSize: "m", excerptLines: "2", readMoreLabel: "Read more →", cardStyle: {} }, { layout: { columns: { base: 1 }, gap: { base: "0" } }, size: { maxWidth: { base: "article" }, align: { base: "center" } } }),
    b("Testimonials", {
      title: "What readers say",
      items: [
        { quote: "The only email I read slowly.", name: "Priya, Bristol" },
        { quote: "Feels like a letter from a friend.", name: "Tomás, Lisbon" },
      ],
    }),
    b("SubscribeForm", { heading: "Get the next letter", text: "Monthly. No spam.", buttonText: "Subscribe", variant: "plain" }, { border: { width: 1, sides: "y", color: "$border" } }),
    b("Footer", { text: "© 2026 Field Notes", links: [{ label: "RSS", href: "#" }] }),
  ]);

  const bold = doc("Loud & Clear", { ...THEME_PRESETS.bold }, [
    b("Navbar", { logoText: "LOUD & CLEAR", links: [{ label: "Stories", href: "#posts" }], ctaLabel: "Join" }, { background: { type: "color", color: "$accent" }, typography: { color: "#ffffff" } }),
    b(
      "Hero",
      {
        align: "left",
        tone: "light",
        content: [
          b("Heading", { text: "Culture, said plainly.", level: "h1" }, { typography: { role: "heading", size: { base: 44, tablet: 64, desktop: 88 }, lineHeight: 1 } }),
          b("Text", { text: "<p>Three sharp takes every Friday. No hedging.</p>" }, { typography: { size: { base: 18, desktop: 22 } } }),
          b("Button", { label: "Get Friday's issue", href: "#subscribe", variant: "secondary", size: "lg" }),
        ],
      },
      { background: { type: "color", color: "$primary" } }
    ),
    b("PostList", { title: "This week", count: 3, variant: "image", show: ["image", "author", "excerpt", "badge"], imageRatio: "4/3", titleSize: "l", excerptLines: "2", readMoreLabel: "Read more →", cardStyle: {} }, { layout: { columns: { base: 1, tablet: 3 }, gap: { base: "24" } } }),
    b("SubscribeForm", { heading: "Don't miss Friday", text: "Join 18,000 readers.", buttonText: "I'm in", variant: "card" }, { background: { type: "color", color: "$surface" } }),
    b("Footer", { text: "© 2026 Loud & Clear", links: [] }),
  ]);

  const blank = doc("My publication", { ...THEME_PRESETS.modern }, []);

  return [
    { id: "tpl_morning", name: "Morning Brief", description: "Modern. Gradient hero, post grid, signup card.", content: morning, version: 1, updatedAt: now },
    { id: "tpl_essays", name: "Indie Essays", description: "Editorial. Serif type, about section, reading-width list.", content: essays, version: 1, updatedAt: now },
    { id: "tpl_bold", name: "Loud & Clear", description: "Bold. Big type, strong brand color, three-column posts.", content: bold, version: 1, updatedAt: now },
    { id: "tpl_blank", name: "Blank", description: "Start from an empty page.", content: blank, version: 1, updatedAt: now },
  ];
}

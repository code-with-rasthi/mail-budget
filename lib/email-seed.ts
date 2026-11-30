// Starter email templates: Minimal, Editorial and Branded (from the spec).
// Each wraps one Article content block, so switching templates keeps the article.
import type { Data } from "@puckeditor/core";
import type { TemplateDoc } from "./types";
import { EMAIL_SCHEMA_VERSION } from "./email-meta";
import { THEME_PRESETS, type Theme } from "./theme";

let c = 0;
const b = (type: string, props: Record<string, unknown> = {}) => ({
  type,
  props: { id: `${type}-${(++c).toString(36)}${Math.random().toString(36).slice(2, 6)}`, layerName: "", hidden: false, locked: false, ...props },
});

const post = (over: Record<string, unknown> = {}) =>
  b("EPost", {
    showCover: "yes",
    showTitle: "yes",
    showSubtitle: "yes",
    showMeta: "yes",
    titleSize: 32,
    readOnlineLabel: "Read online",
    upgradeTitle: "Keep reading",
    upgradeText: "The rest of this post is for paid subscribers.",
    upgradeLabel: "Upgrade to paid",
    ...over,
  });

const footer = (over: Record<string, unknown> = {}) =>
  b("EFooter", {
    note: "You're receiving this because you subscribed.",
    senderName: "My publication",
    address: "12 Main Street, London",
    showPreferences: "yes",
    align: "center",
    background: "",
    textColor: "",
    ...over,
  });

const doc = (title: string, preheader: string, theme: Theme, pageBackground: string, contentBackground: string, content: unknown[]): Data =>
  ({ root: { props: { title, preheader, previewAs: "paid", pageBackground, contentBackground, theme, schemaVersion: EMAIL_SCHEMA_VERSION } }, content }) as unknown as Data;

const avatar =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#d9c2ad"/><circle cx="60" cy="48" r="24" fill="#fff" fill-opacity=".7"/><rect x="24" y="80" width="72" height="50" rx="36" fill="#fff" fill-opacity=".7"/></svg>`
  );
const podcast =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e2462b"/><circle cx="200" cy="150" r="80" fill="#fff" fill-opacity=".2"/><rect x="180" y="95" width="40" height="80" rx="20" fill="#fff"/><path d="M155 150a45 45 0 0 0 90 0" stroke="#fff" stroke-width="8" fill="none"/><rect x="196" y="195" width="8" height="25" fill="#fff"/></svg>`
  );

export function seedEmailTemplates(): TemplateDoc[] {
  const now = new Date().toISOString();

  const minimal = doc("Minimal", "Three stories that matter today, in five minutes.", { ...THEME_PRESETS.modern }, "#f3f5f8", "#ffffff", [
    b("EHeader", { logoText: "The Morning Brief", logoImage: "", logoWidth: 140, kicker: "Issue #142 · 5 min read", align: "center", background: "", textColor: "", paddingY: 32 }),
    b("ESection", { background: "", paddingY: 8, paddingX: 32, align: "left", radius: 0, borderColor: "", content: [post()] }),
    b("ESection", {
      background: "",
      paddingY: 8,
      paddingX: 32,
      align: "center",
      radius: 0,
      borderColor: "",
      content: [
        b("EDivider", { color: "", thickness: 1, widthPct: 100, spacing: 24 }),
        b("EText", { text: '<p>Forwarded this email? <a href="https://">Subscribe here</a> for more.</p>', size: 14, lineHeight: 1.6, align: "center", color: "$muted" }),
      ],
    }),
    footer({ senderName: "The Morning Brief" }),
  ]);

  const editorial = doc("Editorial", "A long letter about slow living.", { ...THEME_PRESETS.editorial }, "#efe7dd", "$background", [
    b("EHeader", { logoText: "Field Notes", logoImage: "", logoWidth: 140, kicker: "A monthly letter · No. 18", align: "left", background: "", textColor: "", paddingY: 36 }),
    b("ESection", { background: "", paddingY: 0, paddingX: 40, align: "left", radius: 0, borderColor: "", content: [b("EDivider", { color: "$heading", thickness: 2, widthPct: 100, spacing: 0 })] }),
    b("ESection", { background: "", paddingY: 28, paddingX: 40, align: "left", radius: 0, borderColor: "", content: [post({ showCover: "no", titleSize: 34, readOnlineLabel: "Read on the web" })] }),
    b("ESection", {
      background: "",
      paddingY: 8,
      paddingX: 40,
      align: "left",
      radius: 0,
      borderColor: "",
      content: [
        b("EAuthor", { avatar, name: "Mara Ellis", bio: "Writes Field Notes from a small flat above a bakery. Reply to this email; I read every one.", background: "$surface" }),
        b("ESocial", { links: [{ label: "Website", url: "https://" }, { label: "Instagram", url: "https://" }, { label: "Bluesky", url: "https://" }], look: "pills", align: "left" }),
      ],
    }),
    footer({ senderName: "Field Notes", align: "left" }),
  ]);

  const branded = doc("Branded", "This week's sharpest takes, plus a new episode.", { ...THEME_PRESETS.bold }, "#1b1b1b", "#ffffff", [
    b("EHeader", { logoText: "LOUD & CLEAR", logoImage: "", logoWidth: 140, kicker: "Friday edition", align: "center", background: "$primary", textColor: "#ffffff", paddingY: 36 }),
    b("ESection", { background: "", paddingY: 32, paddingX: 32, align: "left", radius: 0, borderColor: "", content: [post({ titleSize: 36 })] }),
    b("EColumns", {
      split: "1:2",
      stack: "yes",
      valign: "middle",
      gap: 24,
      background: "$surface",
      paddingY: 24,
      paddingX: 32,
      left: [b("EImage", { src: podcast, alt: "Podcast cover", width: 0, align: "center", link: "https://", caption: "", radius: 12 })],
      right: [
        b("EHeading", { text: "New on the podcast", level: "h3", size: 20, align: "left", color: "", marginBottom: 8 }),
        b("EText", { text: "<p>Why every app is becoming a bank, with fintech reporter Dana Wu.</p>", size: 15, lineHeight: 1.5, align: "left", color: "" }),
        b("EButton", { label: "Listen now", url: "https://", align: "left", size: "sm", fullWidth: "no", background: "$accent", textColor: "#ffffff", radius: 999, paddingY: 4 }),
      ],
    }),
    b("ESection", {
      background: "$primary",
      paddingY: 32,
      paddingX: 32,
      align: "center",
      radius: 0,
      borderColor: "",
      content: [
        b("EHeading", { text: "Know someone who'd like this?", level: "h2", size: 24, align: "center", color: "#ffffff", marginBottom: 16 }),
        b("EButton", { label: "Share Loud & Clear", url: "https://", align: "center", size: "md", fullWidth: "no", background: "#ffffff", textColor: "$primary", radius: 999, paddingY: 4 }),
      ],
    }),
    b("ESocial", { links: [{ label: "TikTok", url: "https://" }, { label: "Instagram", url: "https://" }, { label: "YouTube", url: "https://" }], look: "text", align: "center" }),
    footer({ senderName: "Loud & Clear", background: "$accent", textColor: "#bbbbbb" }),
  ]);

  return [
    { id: "etpl_minimal", name: "Minimal", description: "Clean and fast. Logo, article, footer.", content: minimal, version: 1, updatedAt: now },
    { id: "etpl_editorial", name: "Editorial", description: "Letter style. Serif type, author card, no cover image.", content: editorial, version: 1, updatedAt: now },
    { id: "etpl_branded", name: "Branded", description: "Brand-color header, podcast promo, share section.", content: branded, version: 1, updatedAt: now },
  ];
}

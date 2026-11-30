"use client";
// Puck config for the email editor. Blocks come from ./blocks (React Email);
// this file only adds the editable fields and passes the editor context in.
import { Container } from "@react-email/components";
import type { ComponentConfig, Config } from "@puckeditor/core";
import { EMAIL_BLOCKS, EMAIL_INNER, EMAIL_SCHEMA_VERSION, type EmailBlockName } from "@/lib/email-meta";
import { DEFAULT_THEME, sanitizeTheme } from "@/lib/theme";
import { SAMPLE_POST } from "@/lib/sample-post";
import { imageField } from "../fields";
import { colorRefField, themeField } from "../style-field";
import { EMAIL_COMPONENTS, col, emailHeadCss, type EmailCtx } from "./blocks";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyProps = Record<string, any>;

const ctxFrom = (puck: any): EmailCtx => ({
  t: sanitizeTheme(puck?.metadata?.theme),
  editing: !!puck?.isEditing,
  post: SAMPLE_POST,
  audience: puck?.metadata?.audience === "free" ? "free" : "paid",
});

const align3 = { type: "radio" as const, label: "Alignment", options: [{ label: "Left", value: "left" }, { label: "Center", value: "center" }, { label: "Right", value: "right" }] };
const align2 = { type: "radio" as const, label: "Alignment", options: [{ label: "Left", value: "left" }, { label: "Center", value: "center" }] };
const yesNo = (label: string) => ({ type: "radio" as const, label, options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] });
const px = (label: string, max = 120) => ({ type: "number" as const, label, min: 0, max });
const slot = (name: EmailBlockName, key = "content", label = "Content") => ({ type: "slot" as const, label, allow: EMAIL_BLOCKS[name].slots![key] });

function block(name: EmailBlockName, cfg: Omit<ComponentConfig<AnyProps>, "render">): ComponentConfig<AnyProps> {
  const C = EMAIL_COMPONENTS[name] as (p: any) => React.ReactElement;
  const required = EMAIL_BLOCKS[name].required;
  return {
    ...cfg,
    label: EMAIL_BLOCKS[name].label,
    fields: {
      ...cfg.fields,
      layerName: { type: "text", label: "Layer name (only you see this)" },
      hidden: { type: "radio", label: "Include in email", options: [{ label: "Include", value: false }, { label: "Leave out", value: true }] },
      locked: { type: "radio", label: "Lock position", options: [{ label: "Unlocked", value: false }, { label: "Locked", value: true }] },
    },
    defaultProps: { layerName: "", hidden: false, locked: false, ...cfg.defaultProps },
    // The article and the footer can't be removed: every email needs them.
    permissions: required ? { delete: false, duplicate: false } : undefined,
    resolvePermissions: (data) =>
      data.props?.locked ? { drag: false, delete: false, duplicate: false } : required ? { delete: false, duplicate: false } : { drag: true, delete: true, duplicate: true },
    render: (props: any) => {
      const ctx = ctxFrom(props.puck);
      if (props.hidden && !ctx.editing) return <></>;
      const out = <C {...props} ctx={ctx} />;
      return props.hidden ? <div className="is-hidden-layer">{out}</div> : out;
    },
  };
}

const components: Record<EmailBlockName, ComponentConfig<AnyProps>> = {
  EHeader: block("EHeader", {
    fields: {
      logoText: { type: "text", label: "Name / logo text" },
      logoImage: imageField("Logo image (optional)"),
      logoWidth: px("Logo width (px)", 400),
      kicker: { type: "text", label: "Line under the name (e.g. issue number)" },
      align: align2,
      background: colorRefField("Background"),
      textColor: colorRefField("Text color"),
      paddingY: px("Top and bottom padding (px)"),
    },
    defaultProps: { logoText: "My publication", logoImage: "", logoWidth: 140, kicker: "", align: "center", background: "", textColor: "", paddingY: 28 },
  }),
  ESection: block("ESection", {
    fields: {
      content: slot("ESection"),
      background: colorRefField("Background"),
      paddingY: px("Top and bottom padding (px)"),
      paddingX: px("Side padding (px)"),
      align: align2,
      radius: px("Corner radius (px; not shown in Outlook)", 40),
      borderColor: colorRefField("Border color"),
    },
    defaultProps: { content: [], background: "", paddingY: 24, paddingX: 32, align: "left", radius: 0, borderColor: "" },
  }),
  EColumns: block("EColumns", {
    fields: {
      split: {
        type: "select",
        label: "Column widths",
        options: [
          { label: "Equal", value: "1:1" },
          { label: "Wide left", value: "2:1" },
          { label: "Wide right", value: "1:2" },
        ],
      },
      stack: { type: "radio", label: "On phones", options: [{ label: "Stack", value: "yes" }, { label: "Keep side by side", value: "no" }] },
      valign: { type: "radio", label: "Vertical alignment", options: [{ label: "Top", value: "top" }, { label: "Middle", value: "middle" }] },
      gap: px("Gap (px)", 64),
      background: colorRefField("Background"),
      paddingY: px("Top and bottom padding (px)"),
      paddingX: px("Side padding (px)"),
      left: slot("EColumns", "left", "Left column"),
      right: slot("EColumns", "right", "Right column"),
    },
    defaultProps: { split: "1:1", stack: "yes", valign: "top", gap: 24, background: "", paddingY: 16, paddingX: 32, left: [], right: [] },
  }),
  EHeading: block("EHeading", {
    fields: {
      text: { type: "text", label: "Text", contentEditable: true },
      level: { type: "select", label: "Level", options: ["h1", "h2", "h3"].map((h) => ({ label: h.toUpperCase(), value: h })) },
      size: px("Font size (px)", 72),
      align: align3,
      color: colorRefField("Color"),
      marginBottom: px("Space below (px)", 64),
    },
    defaultProps: { text: "Heading", level: "h2", size: 24, align: "left", color: "", marginBottom: 12 },
  }),
  EText: block("EText", {
    fields: {
      text: {
        type: "richtext",
        label: "Text",
        contentEditable: true,
        options: { heading: false, codeBlock: false, code: false, textAlign: false, horizontalRule: false },
      } as any,
      size: px("Font size (px)", 32),
      lineHeight: { type: "number", label: "Line height", min: 1, max: 2.4, step: 0.05 },
      align: align2,
      color: colorRefField("Color"),
    },
    defaultProps: { text: "<p>Write something for your readers.</p>", size: 16, lineHeight: 1.6, align: "left", color: "" },
  }),
  EButton: block("EButton", {
    fields: {
      label: { type: "text", label: "Label", contentEditable: true },
      url: { type: "text", label: "Link" },
      align: align3,
      size: { type: "radio", label: "Size", options: [{ label: "S", value: "sm" }, { label: "M", value: "md" }, { label: "L", value: "lg" }] },
      fullWidth: { type: "radio", label: "Width", options: [{ label: "Fit text", value: "no" }, { label: "Full width", value: "yes" }] },
      background: colorRefField("Button color"),
      textColor: colorRefField("Text color"),
      radius: {
        type: "select",
        label: "Corners",
        options: [
          { label: "Theme", value: "theme" },
          { label: "Square", value: 0 },
          { label: "Slight (4px)", value: 4 },
          { label: "Soft (8px)", value: 8 },
          { label: "Round (16px)", value: 16 },
          { label: "Pill", value: 999 },
        ],
      },
      paddingY: px("Space above and below (px)", 64),
    },
    defaultProps: { label: "Read more", url: "https://", align: "center", size: "md", fullWidth: "no", background: "", textColor: "", radius: "theme", paddingY: 8 },
  }),
  EImage: block("EImage", {
    fields: {
      src: imageField("Image"),
      alt: { type: "text", label: "Description (shown if images are blocked)" },
      width: px("Width in px (0 = full width)", 640),
      align: align3,
      link: { type: "text", label: "Link (optional)" },
      caption: { type: "text", label: "Caption" },
      radius: px("Corner radius (px)", 40),
    },
    defaultProps: { src: "", alt: "", width: 0, align: "center", link: "", caption: "", radius: 0 },
  }),
  EDivider: block("EDivider", {
    fields: {
      color: colorRefField("Color"),
      thickness: px("Thickness (px)", 8),
      widthPct: { type: "number", label: "Width (%)", min: 10, max: 100, step: 5 },
      spacing: px("Space above and below (px)", 64),
    },
    defaultProps: { color: "", thickness: 1, widthPct: 100, spacing: 20 },
  }),
  ESpacer: block("ESpacer", {
    fields: { height: px("Height (px)", 160) },
    defaultProps: { height: 24 },
  }),
  EPost: block("EPost", {
    fields: {
      showCover: yesNo("Cover image"),
      showTitle: yesNo("Title"),
      showSubtitle: yesNo("Subtitle"),
      showMeta: yesNo("Author and date"),
      titleSize: px("Title size (px)", 64),
      readOnlineLabel: { type: "text", label: "\"Read online\" link text (empty = hide)" },
      upgradeTitle: { type: "text", label: "Paywall box title (free subscribers)" },
      upgradeText: { type: "text", label: "Paywall box text" },
      upgradeLabel: { type: "text", label: "Paywall button label" },
    },
    defaultProps: {
      showCover: "yes",
      showTitle: "yes",
      showSubtitle: "yes",
      showMeta: "yes",
      titleSize: 32,
      readOnlineLabel: "Read online",
      upgradeTitle: "Keep reading",
      upgradeText: "The rest of this post is for paid subscribers.",
      upgradeLabel: "Upgrade to paid",
    },
  }),
  EAuthor: block("EAuthor", {
    fields: {
      avatar: imageField("Photo"),
      name: { type: "text", label: "Name" },
      bio: { type: "textarea", label: "Short bio" },
      background: colorRefField("Background"),
    },
    defaultProps: { avatar: "", name: "Your name", bio: "One or two sentences about you.", background: "$surface" },
  }),
  ESocial: block("ESocial", {
    fields: {
      links: {
        type: "array",
        label: "Links",
        arrayFields: { label: { type: "text" }, url: { type: "text" } },
        defaultItemProps: { label: "Website", url: "https://" },
        getItemSummary: (i: AnyProps) => i.label || "Link",
      },
      look: { type: "radio", label: "Look", options: [{ label: "Text links", value: "text" }, { label: "Pills", value: "pills" }] },
      align: align2,
    },
    defaultProps: { links: [{ label: "Website", url: "https://" }, { label: "Instagram", url: "https://" }], look: "text", align: "center" },
  }),
  EFooter: block("EFooter", {
    fields: {
      note: { type: "textarea", label: "Note (e.g. why they get this email)" },
      senderName: { type: "text", label: "Sender name" },
      address: { type: "text", label: "Postal address (required by law in many countries)" },
      showPreferences: { type: "radio", label: "\"Email preferences\" link", options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] },
      align: align2,
      background: colorRefField("Background"),
      textColor: colorRefField("Text color"),
    },
    defaultProps: {
      note: "You're receiving this because you subscribed.",
      senderName: "My publication",
      address: "12 Main Street, London",
      showPreferences: "yes",
      align: "center",
      background: "",
      textColor: "",
    },
  }),
};

export const emailConfig: Config = {
  categories: {
    structure: { title: "Structure", components: ["EHeader", "ESection", "EColumns", "EFooter"] },
    content: { title: "Content", components: ["EHeading", "EText", "EButton", "EImage", "EDivider", "ESpacer"] },
    newsletter: { title: "Newsletter", components: ["EPost", "EAuthor", "ESocial"] },
  },
  root: {
    fields: {
      title: { type: "text", label: "Template name" },
      preheader: { type: "text", label: "Inbox preview text (shown after the subject)" },
      previewAs: {
        type: "radio",
        label: "Preview as",
        options: [
          { label: "Paid subscriber", value: "paid" },
          { label: "Free subscriber", value: "free" },
        ],
      },
      pageBackground: colorRefField("Outer background"),
      contentBackground: colorRefField("Email background"),
      theme: themeField,
    },
    defaultProps: { title: "Email template", preheader: "", previewAs: "paid", pageBackground: "#f3f4f6", contentBackground: "#ffffff", theme: DEFAULT_THEME, schemaVersion: EMAIL_SCHEMA_VERSION },
    render: ({ children, theme, pageBackground, contentBackground }: AnyProps) => {
      const t = sanitizeTheme(theme);
      return (
        <div className="email-canvas" style={{ background: col(pageBackground, t, "#f3f4f6"), padding: "32px 12px", minHeight: "100%" }}>
          <style>{emailHeadCss(t)}</style>
          <Container style={{ maxWidth: t.widths.email, width: "100%", background: col(contentBackground, t, "#ffffff"), margin: "0 auto" }}>{children}</Container>
        </div>
      );
    },
  },
  components,
};

export { EMAIL_INNER };

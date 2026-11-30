"use client";
// The Puck config: one entry per block, built from the shared block registry.
// Every block gets the shared Style field; its values become generated, responsive CSS
// that the editor canvas and the live site both use.
import type { ReactNode } from "react";
import type { ComponentConfig, Config } from "@puckeditor/core";
import { BLOCKS, FIELD_KINDS, slugify, parseOptions, type BlockName } from "@/lib/blocks-meta";
import { MOCK_POSTS } from "@/lib/mock-posts";
import { defaultStyle } from "@/lib/block-defaults";
import { blockClass, buildBlockCss, type LayoutKey, type StyleGroup } from "@/lib/style";
import { DEFAULT_THEME, themeCss } from "@/lib/theme";
import { SCHEMA_VERSION } from "@/lib/schema";
import { codeField, imageField, togglesField } from "./fields";

const CARD_PARTS = [
  { label: "Cover image", value: "image" },
  { label: "Date", value: "date" },
  { label: "Author", value: "author" },
  { label: "Excerpt", value: "excerpt" },
  { label: "Paid badge", value: "badge" },
  { label: "Read more link", value: "readMore" },
];
const DEFAULT_CARD_PARTS = ["image", "date", "excerpt", "badge"];
import { styleField, themeField } from "./style-field";
import { FormView } from "./form-view";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyProps = Record<string, any>;
/** Attributes every block puts on its root element: generated style class and optional anchor id. */
type Sx = { className: string; id?: string };
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

const slot = (name: BlockName, key = "content", label = "Content") => ({
  type: "slot" as const,
  label,
  allow: BLOCKS[name].slots![key],
});

/**
 * Wraps a block config with what every block shares:
 * the Style field, generated CSS, layer props (name, hidden, locked) and lock permissions.
 */
function withBlock(
  name: BlockName,
  cfg: ComponentConfig<AnyProps>,
  groups: StyleGroup[],
  layoutKeys: LayoutKey[] = []
): ComponentConfig<AnyProps> {
  const render = cfg.render;
  return {
    ...cfg,
    label: BLOCKS[name].label,
    fields: {
      ...cfg.fields,
      style: styleField([...groups, "advanced"], layoutKeys),
      layerName: { type: "text", label: "Layer name (only you see this)" },
      hidden: { type: "radio", label: "Show on site", options: [{ label: "Show", value: false }, { label: "Hide", value: true }] },
      locked: { type: "radio", label: "Lock position", options: [{ label: "Unlocked", value: false }, { label: "Locked", value: true }] },
    },
    defaultProps: { layerName: "", hidden: false, locked: false, style: defaultStyle(name), ...cfg.defaultProps },
    resolvePermissions: (data) =>
      data.props?.locked ? { drag: false, delete: false, duplicate: false } : { drag: true, delete: true, duplicate: true },
    render: (props: any) => {
      const editing = !!props.puck?.isEditing;
      if (props.hidden && !editing) return <></>;
      const cls = blockClass(props.id);
      const css = buildBlockCss(cls, props.style, { editing });
      const sx: Sx = { className: cls, id: props.style?.advanced?.anchor };
      const out = (
        <>
          {css && <style>{css}</style>}
          {render({ ...props, sx, lt: `${cls}-lt` })}
        </>
      );
      return props.hidden ? <div className="is-hidden-layer">{out}</div> : out;
    },
  };
}

type BoxMode = "stack" | "row" | "grid";
const BOX_GROUPS: StyleGroup[] = ["layout", "spacing", "size", "background", "border", "shadow", "typography", "effects"];
const BOX_LAYOUT: Record<BoxMode, LayoutKey[]> = {
  stack: ["gap", "alignItems", "justify"],
  row: ["direction", "gap", "alignItems", "justify", "wrap"],
  grid: ["columns", "preset", "gap", "alignItems"],
};
const BOX_STYLE_FIELDS: Record<BoxMode, ReturnType<typeof styleField>> = {
  stack: styleField([...BOX_GROUPS, "advanced"], BOX_LAYOUT.stack),
  row: styleField([...BOX_GROUPS, "advanced"], BOX_LAYOUT.row),
  grid: styleField([...BOX_GROUPS, "advanced"], BOX_LAYOUT.grid),
};

const components: Record<BlockName, ComponentConfig<AnyProps>> = {
  Navbar: withBlock(
    "Navbar",
    {
      fields: {
        variant: {
          type: "select",
          label: "Menu layout",
          options: [
            { label: "Classic: logo left, menu right", value: "classic" },
            { label: "Centered: logo on top, menu below", value: "centered" },
            { label: "Split: menu left, logo center, button right", value: "split" },
            { label: "Minimal: logo and menu button only", value: "minimal" },
          ],
        },
        logoText: { type: "text", label: "Logo text", contentEditable: true },
        logoImage: imageField("Logo image (optional)"),
        links: {
          type: "array",
          label: "Menu links",
          arrayFields: { label: { type: "text" }, href: { type: "text" } },
          defaultItemProps: { label: "Link", href: "#" },
          getItemSummary: (item: AnyProps) => item.label || "Link",
        },
        ctaLabel: { type: "text", label: "Button label (empty = no button)" },
        ctaHref: { type: "text", label: "Button link" },
        sticky: { type: "radio", label: "Stick to top when scrolling", options: [{ label: "No", value: "no" }, { label: "Yes", value: "yes" }] },
      },
      defaultProps: {
        variant: "classic",
        logoText: "My publication",
        logoImage: "",
        links: [
          { label: "Home", href: "#" },
          { label: "Archive", href: "#posts" },
          { label: "About", href: "#about" },
        ],
        ctaLabel: "Subscribe",
        ctaHref: "#subscribe",
        sticky: "no",
      },
      render: ({ sx, variant, logoText, logoImage, links, ctaLabel, ctaHref, sticky, puck }) => {
        const v = variant ?? "classic";
        const href = (h: string) => (puck?.isEditing ? undefined : h);
        const items = (links ?? []).map((l: AnyProps, i: number) => (
          <a key={i} href={href(l.href)}>
            {l.label}
          </a>
        ));
        const cta = ctaLabel ? (
          <a className="blk-btn primary sm" href={href(ctaHref || "#subscribe")}>
            {ctaLabel}
          </a>
        ) : null;
        const logo = (
          <span className="blk-nav-logo">
            {logoImage ? <img src={logoImage} alt={typeof logoText === "string" ? logoText : ""} /> : null}
            {logoText}
          </span>
        );
        return (
          <nav {...sx} className={cx("blk-nav", `v-${v}`, sticky === "yes" && "is-sticky", sx.className)}>
            {v === "split" && <span className="nav-links nav-left">{items}</span>}
            {logo}
            {(v === "classic" || v === "centered") && (
              <span className="nav-links">
                {items}
                {cta && <span className="nav-cta-inline">{cta}</span>}
              </span>
            )}
            {(v === "split" || v === "minimal") && cta && <span className="nav-cta">{cta}</span>}
            <details className="nav-mobile">
              <summary aria-label="Open menu">
                <span aria-hidden>☰</span>
              </summary>
              <div className="nav-mobile-panel">
                {items}
                {cta}
              </div>
            </details>
          </nav>
        );
      },
    },
    ["spacing", "background", "border", "shadow", "typography"]
  ),

  Hero: withBlock(
    "Hero",
    {
      fields: {
        content: slot("Hero"),
        align: { type: "radio", label: "Alignment", options: [{ label: "Left", value: "left" }, { label: "Center", value: "center" }] },
        tone: {
          type: "radio",
          label: "Text color",
          options: [
            { label: "Light (on dark background)", value: "light" },
            { label: "Dark", value: "dark" },
          ],
        },
      },
      defaultProps: {
        align: "center",
        tone: "light",
        content: [
          { type: "Heading", props: { text: "Your headline here", level: "h1", style: { ...defaultStyle("Heading"), typography: { role: "heading", size: { base: 36, tablet: 48, desktop: 64 } } } } },
          { type: "Text", props: { text: "<p>One sentence about what readers get.</p>" } },
          { type: "Button", props: { label: "Subscribe", href: "#subscribe", variant: "primary", size: "md" } },
        ],
      },
      render: ({ sx, content: Content, tone, align }) => (
        <section {...sx} className={cx("blk-hero", `tone-${tone}`, `align-${align}`, sx.className)}>
          <Content className="blk-hero-inner" />
        </section>
      ),
    },
    ["spacing", "size", "background", "border", "typography"]
  ),

  Section: withBlock(
    "Section",
    {
      fields: {
        content: slot("Section"),
        width: {
          type: "radio",
          label: "Content width",
          options: [
            { label: "Narrow", value: "narrow" },
            { label: "Reading", value: "article" },
            { label: "Site", value: "site" },
            { label: "Full", value: "full" },
          ],
        },
      },
      defaultProps: { width: "site", content: [] },
      render: ({ sx, content: Content, width }) => (
        <section {...sx} className={cx("blk-section", sx.className)}>
          <Content className={`blk-section-inner w-${width}`} />
        </section>
      ),
    },
    ["spacing", "size", "background", "border", "shadow", "effects"]
  ),

  Box: withBlock(
    "Box",
    {
      fields: {
        content: slot("Box"),
        mode: {
          type: "radio",
          label: "Arrange children",
          options: [
            { label: "Stack", value: "stack" },
            { label: "Row", value: "row" },
            { label: "Grid", value: "grid" },
          ],
        },
        look: {
          type: "select",
          label: "Look",
          options: [
            { label: "Plain (no styling)", value: "plain" },
            { label: "Card", value: "card" },
            { label: "Outlined", value: "outlined" },
            { label: "Tinted", value: "tinted" },
          ],
        },
        tag: {
          type: "select",
          label: "HTML element",
          options: ["div", "section", "article", "aside", "header", "footer", "nav"].map((t) => ({ label: `<${t}>`, value: t })),
        },
        link: { type: "text", label: "Link (makes the whole box clickable)" },
        linkNewTab: { type: "radio", label: "Open link in", options: [{ label: "Same tab", value: false }, { label: "New tab", value: true }] },
        className: { type: "text", label: "CSS class (for custom styling)" },
        ariaLabel: { type: "text", label: "Accessible name (read by screen readers)" },
      },
      // Layout controls change with the arrangement: rows can wrap and spread, grids get columns.
      resolveFields: (data, { fields }) => ({ ...fields, style: BOX_STYLE_FIELDS[(data.props.mode as BoxMode) ?? "stack"] ?? fields.style }),
      defaultProps: { mode: "stack", look: "plain", tag: "div", link: "", linkNewTab: false, className: "", ariaLabel: "", content: [] },
      render: ({ sx, lt, content: Content, mode, look, tag, link, linkNewTab, className, ariaLabel, puck }) => {
        // A linked box renders as <a>. In the editor the link is inactive so clicks still select blocks.
        const linked = typeof link === "string" && link.trim() !== "";
        const linkProps = linked
          ? { href: puck?.isEditing ? undefined : link, target: linkNewTab ? "_blank" : undefined, rel: linkNewTab ? "noopener noreferrer" : undefined }
          : {};
        return (
          <Content
            as={linked ? "a" : tag || "div"}
            {...linkProps}
            aria-label={ariaLabel || undefined}
            className={cx("blk-box", `m-${mode ?? "stack"}`, `look-${look ?? "plain"}`, linked && "is-link", lt, sx.className, className)}
          />
        );
      },
    },
    BOX_GROUPS,
    BOX_LAYOUT.stack
  ),

  Form: withBlock(
    "Form",
    {
      fields: {
        fields: slot("Form", "fields", "Form fields"),
        submitLabel: { type: "text", label: "Submit button text" },
        buttonVariant: {
          type: "select",
          label: "Button style",
          options: [
            { label: "Primary", value: "primary" },
            { label: "Secondary", value: "secondary" },
            { label: "Outline", value: "outline" },
          ],
        },
        buttonWidth: { type: "radio", label: "Button width", options: [{ label: "Auto", value: "auto" }, { label: "Full", value: "full" }] },
        successMessage: { type: "textarea", label: "Message after sending" },
      },
      defaultProps: {
        submitLabel: "Send",
        buttonVariant: "primary",
        buttonWidth: "auto",
        successMessage: "Thanks! We got your message.",
        fields: [
          { type: "FormField", props: { kind: "text", label: "Name", name: "name", placeholder: "Your name", required: true, options: "", help: "", width: "half" } },
          { type: "FormField", props: { kind: "email", label: "Email", name: "email", placeholder: "you@example.com", required: true, options: "", help: "", width: "half" } },
          { type: "FormField", props: { kind: "textarea", label: "Message", name: "message", placeholder: "", required: false, options: "", help: "", width: "full" } },
        ],
      },
      render: ({ id, sx, lt, fields: Fields, submitLabel, buttonVariant, buttonWidth, successMessage, puck }) => (
        <FormView
          formId={id}
          pageId={puck?.metadata?.pageId}
          editing={!!puck?.isEditing}
          className={cx("blk-form", sx.className)}
          anchor={sx.id}
          fieldsClassName={cx("blk-form-fields", lt)}
          Fields={Fields}
          submitLabel={submitLabel || "Send"}
          buttonClassName={cx("blk-btn", buttonVariant ?? "primary", "md")}
          buttonWidth={buttonWidth ?? "auto"}
          successMessage={successMessage || "Thanks!"}
        />
      ),
    },
    ["layout", "spacing", "size", "background", "border", "shadow"],
    ["columns", "gap"]
  ),

  FormField: withBlock(
    "FormField",
    {
      fields: {
        kind: { type: "select", label: "Field type", options: FIELD_KINDS.map(([value, label]) => ({ label, value })) },
        label: { type: "text", label: "Label" },
        name: { type: "text", label: "Field name in submissions (letters, numbers, _)" },
        placeholder: { type: "text", label: "Placeholder" },
        options: { type: "textarea", label: "Choices (one per line)" },
        required: { type: "radio", label: "Required", options: [{ label: "Optional", value: false }, { label: "Required", value: true }] },
        help: { type: "text", label: "Help text" },
        width: { type: "radio", label: "Width in the form", options: [{ label: "Half", value: "half" }, { label: "Full", value: "full" }] },
      },
      resolveFields: (data, { fields }) => {
        const k = data.props.kind as string;
        const choice = k === "select" || k === "radio" || k === "checkboxes";
        const noPlaceholder = choice && k !== "select" ? true : k === "consent" || k === "date";
        return {
          ...fields,
          options: { ...fields.options, visible: choice },
          placeholder: { ...fields.placeholder, visible: !noPlaceholder },
        };
      },
      defaultProps: { kind: "text", label: "New field", name: "", placeholder: "", options: "Option 1\nOption 2", required: false, help: "", width: "full" },
      render: ({ id, sx, kind, label, name, placeholder, options, required, help, width, puck }) => {
        const fieldName = (name && String(name)) || slugify(String(label ?? ""));
        const inputId = `${id}-input`;
        const req = !!required;
        const choices = parseOptions(options);
        const ro = !!puck?.isEditing;
        const control = (() => {
          switch (kind) {
            case "textarea":
              return <textarea id={inputId} name={fieldName} placeholder={placeholder} required={req} rows={4} readOnly={ro} />;
            case "select":
              return (
                <select id={inputId} name={fieldName} required={req} defaultValue="">
                  <option value="" disabled>
                    {placeholder || "Choose…"}
                  </option>
                  {choices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              );
            case "radio":
            case "checkboxes":
              return (
                <div className="blk-field-choices" role={kind === "radio" ? "radiogroup" : "group"} aria-labelledby={`${id}-label`}>
                  {choices.map((c) => (
                    <label key={c}>
                      <input type={kind === "radio" ? "radio" : "checkbox"} name={fieldName} value={c} required={req && kind === "radio"} data-multi={kind === "checkboxes" ? "1" : undefined} />
                      {c}
                    </label>
                  ))}
                </div>
              );
            case "consent":
              return null;
            default:
              return <input id={inputId} type={kind || "text"} name={fieldName} placeholder={placeholder} required={req} readOnly={ro} />;
          }
        })();
        return (
          <div className={cx("blk-field", `w-${width ?? "full"}`, `k-${kind}`, sx.className)}>
            {kind === "consent" ? (
              <label className="blk-field-consent">
                <input type="checkbox" name={fieldName} value="yes" required={req} />
                <span>
                  {label}
                  {req && <span className="blk-req"> *</span>}
                </span>
              </label>
            ) : (
              <>
                <label id={`${id}-label`} htmlFor={kind === "radio" || kind === "checkboxes" ? undefined : inputId}>
                  {label}
                  {req && <span className="blk-req"> *</span>}
                </label>
                {control}
              </>
            )}
            {help && <small className="blk-field-help">{help}</small>}
          </div>
        );
      },
    },
    ["spacing", "typography"]
  ),

  Columns: withBlock(
    "Columns",
    {
      fields: {
        columns: { type: "radio", label: "Number of columns", options: [{ label: "2", value: "2" }, { label: "3", value: "3" }] },
        left: slot("Columns", "left", "Left column"),
        middle: slot("Columns", "middle", "Middle column"),
        right: slot("Columns", "right", "Right column"),
      },
      resolveFields: (data, { fields }) => ({ ...fields, middle: { ...fields.middle, visible: data.props.columns === "3" } }),
      defaultProps: { columns: "2", left: [], middle: [], right: [] },
      render: ({ sx, lt, columns, left: Left, middle: Middle, right: Right }) => (
        <div {...sx} className={cx("blk-columns", lt, sx.className)}>
          <Left className="blk-col" />
          {columns === "3" && <Middle className="blk-col" />}
          <Right className="blk-col" />
        </div>
      ),
    },
    ["layout", "spacing", "size", "background", "border", "effects"],
    ["preset", "gap", "alignItems"]
  ),

  Heading: withBlock(
    "Heading",
    {
      fields: {
        text: { type: "text", label: "Text", contentEditable: true },
        level: {
          type: "select",
          label: "Heading level (for search engines and screen readers)",
          options: ["h1", "h2", "h3", "h4", "h5", "h6"].map((h) => ({ label: h.toUpperCase(), value: h })),
        },
      },
      defaultProps: { text: "Heading", level: "h2" },
      render: ({ sx, text, level }) => {
        const Tag = (["h1", "h2", "h3", "h4", "h5", "h6"].includes(level) ? level : "h2") as "h2";
        return (
          <Tag {...sx} className={cx("blk-heading", `lvl-${level}`, sx.className)}>
            {text}
          </Tag>
        );
      },
    },
    ["typography", "spacing", "size"]
  ),

  Text: withBlock(
    "Text",
    {
      fields: { text: { type: "richtext", label: "Text", contentEditable: true } },
      defaultProps: { text: "<p>Write something your readers will enjoy.</p>" },
      render: ({ sx, text }) => (
        <div {...sx} className={cx("blk-text", sx.className)}>
          {text as ReactNode}
        </div>
      ),
    },
    ["typography", "spacing", "size"]
  ),

  Button: withBlock(
    "Button",
    {
      fields: {
        label: { type: "text", label: "Label", contentEditable: true },
        href: { type: "text", label: "Link" },
        variant: {
          type: "select",
          label: "Variant",
          options: [
            { label: "Primary", value: "primary" },
            { label: "Secondary", value: "secondary" },
            { label: "Outline", value: "outline" },
            { label: "Text", value: "text" },
          ],
        },
        size: { type: "radio", label: "Size", options: [{ label: "S", value: "sm" }, { label: "M", value: "md" }, { label: "L", value: "lg" }] },
      },
      defaultProps: { label: "Button", href: "#", variant: "primary", size: "md" },
      render: ({ sx, label, href, variant, size, puck }) => (
        <a {...sx} className={cx("blk-btn", variant, size, sx.className)} href={puck?.isEditing ? undefined : href}>
          {label}
        </a>
      ),
    },
    ["spacing", "size", "border", "shadow", "typography", "effects"]
  ),

  Image: withBlock(
    "Image",
    {
      fields: {
        src: imageField("Image"),
        alt: { type: "text", label: "Description (for screen readers)" },
        ratio: {
          type: "select",
          label: "Aspect ratio",
          options: [
            { label: "Original", value: "auto" },
            { label: "16:9", value: "16/9" },
            { label: "4:3", value: "4/3" },
            { label: "1:1", value: "1/1" },
            { label: "3:4", value: "3/4" },
          ],
        },
        fit: { type: "radio", label: "Fit", options: [{ label: "Fill (crop)", value: "cover" }, { label: "Fit inside", value: "contain" }] },
        caption: { type: "text", label: "Caption" },
      },
      defaultProps: { src: "", alt: "", ratio: "auto", fit: "cover", caption: "" },
      render: ({ sx, src, alt, ratio, fit, caption }) => (
        <figure {...sx} className={cx("blk-figure", sx.className)}>
          {src ? (
            <img className="blk-image" src={src} alt={alt} style={{ aspectRatio: ratio === "auto" ? undefined : ratio, objectFit: fit }} />
          ) : (
            <div className="blk-image empty">Add an image in the settings panel</div>
          )}
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      ),
    },
    ["spacing", "size", "border", "shadow", "effects"]
  ),

  Spacer: withBlock(
    "Spacer",
    {
      fields: {},
      defaultProps: {},
      render: ({ sx, puck }) => <div {...sx} className={cx("blk-spacer", puck?.isEditing && "editing", sx.className)} />,
    },
    ["size"]
  ),

  PostList: withBlock(
    "PostList",
    {
      fields: {
        title: { type: "text", label: "Title", contentEditable: true },
        source: {
          type: "select",
          label: "Which posts",
          options: [
            { label: "Latest posts", value: "latest" },
            { label: "Free posts only", value: "free" },
            { label: "Paid posts only", value: "paid" },
            { label: "Hand-picked posts", value: "selected" },
          ],
        },
        selected: togglesField(
          "Pick posts",
          MOCK_POSTS.map((p, i) => ({ label: p.title, value: String(i) }))
        ),
        count: { type: "number", label: "Number of posts", min: 1, max: 8 },
        variant: {
          type: "select",
          label: "Card design",
          options: [
            { label: "Card", value: "card" },
            { label: "Image card", value: "image" },
            { label: "Compact list", value: "compact" },
            { label: "Featured first post", value: "featured" },
          ],
        },
        show: togglesField("Show on each card", CARD_PARTS),
        imageRatio: {
          type: "select",
          label: "Image shape",
          options: [
            { label: "Wide (16:9)", value: "16/9" },
            { label: "Landscape (3:2)", value: "3/2" },
            { label: "Classic (4:3)", value: "4/3" },
            { label: "Square (1:1)", value: "1/1" },
          ],
        },
        titleSize: { type: "radio", label: "Title size", options: [{ label: "S", value: "s" }, { label: "M", value: "m" }, { label: "L", value: "l" }] },
        excerptLines: {
          type: "select",
          label: "Excerpt length",
          options: [
            { label: "1 line", value: "1" },
            { label: "2 lines", value: "2" },
            { label: "3 lines", value: "3" },
            { label: "Full", value: "all" },
          ],
        },
        readMoreLabel: { type: "text", label: "Read more text" },
        cardStyle: styleField(["spacing", "background", "border", "shadow", "typography"], [], "Card style (applies to every card)"),
      },
      defaultProps: {
        title: "Latest posts",
        source: "latest",
        selected: [],
        count: 6,
        variant: "card",
        show: DEFAULT_CARD_PARTS,
        imageRatio: "16/9",
        titleSize: "m",
        excerptLines: "2",
        readMoreLabel: "Read more →",
        cardStyle: {},
      },
      resolveFields: (data, { fields }) => ({
        ...fields,
        selected: { ...fields.selected, visible: data.props.source === "selected" },
        count: { ...fields.count, visible: data.props.source !== "selected" },
      }),
      // Pages saved before card design existed only had `card`. Fill in the new settings on load.
      resolveData: (data) => {
        const p = data.props as AnyProps;
        if (p.variant) return data;
        const { card, ...rest } = p;
        return {
          ...data,
          props: {
            ...rest,
            variant: card === "compact" ? "compact" : "card",
            show: card === "compact" ? ["date", "excerpt", "badge"] : DEFAULT_CARD_PARTS,
            imageRatio: "16/9",
            titleSize: "m",
            excerptLines: "2",
            readMoreLabel: "Read more →",
            cardStyle: {},
          },
        };
      },
      render: ({ sx, lt, puck, title, source, selected, count, variant, show, imageRatio, titleSize, excerptLines, readMoreLabel, cardStyle }) => {
        const v = variant ?? "card";
        const parts = new Set<string>(Array.isArray(show) ? show : DEFAULT_CARD_PARTS);
        const cardCls = `${sx.className}-card`;
        const cardCss = buildBlockCss(cardCls, cardStyle, { editing: !!puck?.isEditing });
        const n = Math.max(1, Math.min(8, Number(count) || 6));
        const pool =
          source === "selected"
            ? MOCK_POSTS.filter((_, i) => (Array.isArray(selected) ? selected : []).includes(String(i)))
            : MOCK_POSTS.filter((p) => (source === "free" ? !p.paid : source === "paid" ? p.paid : true));
        const posts = source === "selected" ? pool : pool.slice(0, n);
        return (
          <section {...sx} className={cx("blk-posts", sx.className)}>
            {cardCss && <style>{cardCss}</style>}
            {title && <h2 className="blk-posts-title">{title}</h2>}
            <div
              className={cx("blk-posts-grid", `v-${v}`, `ts-${titleSize ?? "m"}`, `clamp-${excerptLines ?? "2"}`, lt)}
              style={{ ["--ratio" as string]: imageRatio ?? "16/9" }}
            >
              {posts.length === 0 && <p className="blk-posts-empty">{source === "selected" ? "Pick posts in the settings panel." : "No posts yet."}</p>}
              {posts.map((p, i) => (
                <a key={i} className={cx("blk-post", cardCls, parts.has("image") && "has-image")} href={puck?.isEditing ? undefined : "#"}>
                  {parts.has("image") && <img className="blk-post-img" src={p.image} alt="" />}
                  <div className="blk-post-body">
                    {(parts.has("date") || parts.has("author") || (parts.has("badge") && p.paid)) && (
                      <div className="blk-post-meta">
                        {parts.has("date") && <span>{p.date}</span>}
                        {parts.has("author") && <span>{p.author}</span>}
                        {parts.has("badge") && p.paid && <span className="blk-badge">Paid</span>}
                      </div>
                    )}
                    <h3>{p.title}</h3>
                    {parts.has("excerpt") && <p className="blk-post-excerpt">{p.excerpt}</p>}
                    {parts.has("readMore") && <span className="blk-post-more">{readMoreLabel || "Read more"}</span>}
                  </div>
                </a>
              ))}
            </div>
          </section>
        );
      },
    },
    ["layout", "spacing", "background"],
    ["columns", "gap"]
  ),

  SubscribeForm: withBlock(
    "SubscribeForm",
    {
      fields: {
        heading: { type: "text", label: "Heading", contentEditable: true },
        text: { type: "textarea", label: "Text", contentEditable: true },
        buttonText: { type: "text", label: "Button label" },
        variant: { type: "radio", label: "Variant", options: [{ label: "Card", value: "card" }, { label: "Plain", value: "plain" }] },
      },
      defaultProps: { heading: "Subscribe", text: "Get new posts by email.", buttonText: "Subscribe", variant: "card" },
      render: ({ sx, lt, heading, text, buttonText, variant }) => (
        <section {...sx} id={sx.id ?? "subscribe"} className={cx("blk-subscribe", variant, sx.className)}>
          <div className="blk-subscribe-box">
            <h2>{heading}</h2>
            <p>{text}</p>
            <form className={cx("blk-subscribe-form", lt)} onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="you@example.com" aria-label="Email address" />
              <button type="submit" className="blk-btn primary md">
                {buttonText}
              </button>
            </form>
          </div>
        </section>
      ),
    },
    ["layout", "spacing", "background", "border", "shadow"],
    ["direction", "gap"]
  ),

  Testimonials: withBlock(
    "Testimonials",
    {
      fields: {
        title: { type: "text", label: "Title", contentEditable: true },
        items: {
          type: "array",
          label: "Quotes",
          arrayFields: { quote: { type: "textarea" }, name: { type: "text" } },
          defaultItemProps: { quote: "A great read every week.", name: "Reader name" },
          getItemSummary: (item: AnyProps) => item.name || "Quote",
        },
      },
      defaultProps: { title: "What readers say", items: [{ quote: "A great read every week.", name: "Reader name" }] },
      render: ({ sx, lt, title, items }) => (
        <section {...sx} className={cx("blk-quotes", sx.className)}>
          <h2>{title}</h2>
          <div className={cx("blk-quotes-grid", lt)}>
            {(items ?? []).map((q: AnyProps, i: number) => (
              <figure key={i}>
                <blockquote>“{q.quote}”</blockquote>
                <figcaption>{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ),
    },
    ["layout", "spacing", "background"],
    ["columns", "gap"]
  ),

  Footer: withBlock(
    "Footer",
    {
      fields: {
        text: { type: "text", label: "Text", contentEditable: true },
        links: {
          type: "array",
          label: "Links",
          arrayFields: { label: { type: "text" }, href: { type: "text" } },
          defaultItemProps: { label: "Link", href: "#" },
          getItemSummary: (item: AnyProps) => item.label || "Link",
        },
      },
      defaultProps: { text: "© 2026 My publication", links: [] },
      render: ({ sx, text, links }) => (
        <footer {...sx} className={cx("blk-footer", sx.className)}>
          <span>{text}</span>
          <span className="blk-footer-links">
            {(links ?? []).map((l: AnyProps, i: number) => (
              <a key={i} href={l.href}>
                {l.label}
              </a>
            ))}
            <a href="#">Unsubscribe</a>
          </span>
        </footer>
      ),
    },
    ["spacing", "background", "border", "typography"]
  ),

  CustomHtml: withBlock(
    "CustomHtml",
    {
      fields: {
        html: codeField("HTML"),
        height: { type: "number", label: "Preview height in editor (px)", min: 60, max: 1200, step: 20 },
      },
      defaultProps: {
        html: '<div style="padding:24px;text-align:center;border:2px dashed #999;border-radius:8px">\n  <strong>Custom HTML</strong>\n  <p>Edit me in the settings panel.</p>\n</div>',
        height: 180,
      },
      // Editor: sandboxed iframe (no scripts, no access to the dashboard).
      // Live site: HTML that the server sanitized on save.
      render: ({ sx, html, height, puck }) =>
        puck?.isEditing ? (
          <div {...sx} className={sx.className}>
            <iframe
              className="blk-html-frame"
              title="Custom HTML preview"
              sandbox=""
              srcDoc={`<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:system-ui,sans-serif}</style>${html ?? ""}`}
              style={{ height: Number(height) || 180 }}
            />
          </div>
        ) : (
          <div {...sx} className={cx("blk-html", sx.className)} dangerouslySetInnerHTML={{ __html: html ?? "" }} />
        ),
    },
    ["spacing", "size"]
  ),
};

export const config: Config = {
  categories: {
    newsletter: { title: "Newsletter sections", components: ["Navbar", "Hero", "PostList", "Testimonials", "Footer"] },
    layout: { title: "Layout", components: ["Section", "Box", "Columns", "Spacer"] },
    content: { title: "Content", components: ["Heading", "Text", "Button", "Image"] },
    forms: { title: "Forms", components: ["Form", "FormField", "SubscribeForm"] },
    advanced: { title: "Advanced", components: ["CustomHtml"], defaultExpanded: false },
  },
  root: {
    fields: {
      title: { type: "text", label: "Page title" },
      theme: themeField,
    },
    defaultProps: { title: "My publication", theme: DEFAULT_THEME, schemaVersion: SCHEMA_VERSION },
    render: ({ children, theme }: AnyProps) => (
      <div className="site">
        <style>{themeCss(theme ?? DEFAULT_THEME)}</style>
        {children}
      </div>
    ),
  },
  components,
};

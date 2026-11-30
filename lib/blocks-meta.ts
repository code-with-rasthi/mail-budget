// Block registry metadata with no React imports, so the API can validate
// saved JSON with the same rules the editor uses.

export type BlockName =
  | "Navbar"
  | "Hero"
  | "Section"
  | "Box"
  | "Columns"
  | "Heading"
  | "Text"
  | "Button"
  | "Image"
  | "Spacer"
  | "PostList"
  | "SubscribeForm"
  | "Form"
  | "FormField"
  | "Testimonials"
  | "Footer"
  | "CustomHtml";

/** Small content blocks. */
export const CONTENT_BLOCKS: BlockName[] = ["Heading", "Text", "Button", "Image", "Spacer", "CustomHtml"];

/** What can go inside any container (Section, Box, Columns): content plus layout and widgets. */
export const CONTAINER_BLOCKS: BlockName[] = [...CONTENT_BLOCKS, "Box", "Columns", "PostList", "SubscribeForm", "Form", "Testimonials"];

/** What can go inside a form. Boxes let people arrange fields in rows or groups. */
export const FORM_BLOCKS: BlockName[] = ["FormField", "Heading", "Text", "Spacer", "Box"];

/** Kept for older imports. */
export const INNER_BLOCKS = CONTENT_BLOCKS;

type BlockMeta = {
  label: string;
  description: string;
  icon: string; // short glyph shown in the sidebar and layers panel
  /** Slot fields this block has, with the block types each slot accepts. */
  slots?: Record<string, BlockName[]>;
  /** Fields whose value is raw HTML that must be sanitized on save. */
  htmlFields?: string[];
  /** Props holding a shared style object (sanitized on save). Defaults to ["style"]. */
  styleProps?: string[];
  /** Not allowed directly on the page. */
  nestedOnly?: boolean;
};

export const BLOCKS: Record<BlockName, BlockMeta> = {
  Navbar: { label: "Navigation bar", description: "Logo, menu and button. Four layouts", icon: "☰" },
  Hero: {
    label: "Hero",
    description: "Big opening section; add headings, text and buttons inside",
    icon: "▣",
    slots: { content: [...CONTENT_BLOCKS, "Box", "SubscribeForm", "Form"] },
  },
  Section: {
    label: "Section",
    description: "Full-width region with background and spacing",
    icon: "▭",
    slots: { content: CONTAINER_BLOCKS },
  },
  Box: {
    label: "Box (div)",
    description: "Container for any blocks. Stack, row or grid. Boxes can nest",
    icon: "▢",
    // Box allows itself, so boxes nest to any depth. Form fields are allowed so a Box can lay out fields inside a form.
    slots: { content: [...CONTAINER_BLOCKS, "FormField"] },
  },
  Columns: {
    label: "Columns",
    description: "Two or three columns, each takes blocks",
    icon: "▥",
    slots: { left: CONTAINER_BLOCKS, middle: CONTAINER_BLOCKS, right: CONTAINER_BLOCKS },
  },
  Heading: { label: "Heading", description: "Title text, edit it on the canvas", icon: "H" },
  Text: { label: "Text", description: "Paragraphs with bold, italic and links", icon: "¶" },
  Button: { label: "Button", description: "Link styled as a button", icon: "⏵" },
  Image: { label: "Image", description: "Upload or paste an image URL", icon: "◩" },
  Spacer: { label: "Spacer", description: "Vertical space", icon: "↕" },
  PostList: {
    label: "Post list",
    description: "Posts as cards, image cards, list or featured. Works in any section",
    icon: "≣",
    styleProps: ["style", "cardStyle"],
  },
  SubscribeForm: { label: "Subscribe form", description: "Email signup box", icon: "✉" },
  Form: {
    label: "Form",
    description: "Build your own form from field blocks",
    icon: "⌸",
    slots: { fields: FORM_BLOCKS },
  },
  FormField: {
    label: "Form field",
    description: "Text, email, dropdown, checkboxes… (inside a Form)",
    icon: "▤",
    nestedOnly: true,
  },
  Testimonials: { label: "Testimonials", description: "Quotes from readers", icon: "❝" },
  Footer: { label: "Footer", description: "Copyright and links", icon: "▁" },
  CustomHtml: {
    label: "Custom HTML",
    description: "Write your own HTML (sanitized)",
    icon: "</>",
    htmlFields: ["html"],
  },
};

/** Blocks allowed directly on the page (top level). */
export const ROOT_BLOCKS = (Object.keys(BLOCKS) as BlockName[]).filter((b) => !BLOCKS[b].nestedOnly);

/** Props every block gets for the layers panel. */
export const LAYER_PROPS = ["layerName", "hidden", "locked"] as const;

// ---------- form fields ----------
export const FIELD_KINDS = [
  ["text", "Short text"],
  ["email", "Email"],
  ["tel", "Phone"],
  ["number", "Number"],
  ["date", "Date"],
  ["textarea", "Long text"],
  ["select", "Dropdown"],
  ["radio", "Single choice"],
  ["checkboxes", "Multiple choice"],
  ["consent", "Consent checkbox"],
] as const;
export type FieldKind = (typeof FIELD_KINDS)[number][0];

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "field";

export const parseOptions = (raw: unknown) =>
  String(raw ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 50);

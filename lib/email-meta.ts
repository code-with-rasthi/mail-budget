// Email block registry (no React). Email has its own blocks because email clients
// don't support flexbox, grid or most modern CSS: everything renders as tables with inline styles.

export type EmailBlockName =
  | "EHeader"
  | "ESection"
  | "EColumns"
  | "EHeading"
  | "EText"
  | "EButton"
  | "EImage"
  | "EDivider"
  | "ESpacer"
  | "EPost"
  | "EAuthor"
  | "ESocial"
  | "EFooter";

export const EMAIL_INNER: EmailBlockName[] = ["EHeading", "EText", "EButton", "EImage", "EDivider", "ESpacer", "ESocial", "EAuthor"];

type Meta = {
  label: string;
  description: string;
  icon: string;
  slots?: Record<string, EmailBlockName[]>;
  /** Can't be deleted or duplicated; exactly one per email. */
  required?: boolean;
  /** Fields holding HTML that must be sanitized on save. */
  htmlFields?: string[];
};

export const EMAIL_BLOCKS: Record<EmailBlockName, Meta> = {
  EHeader: { label: "Email header", description: "Logo or name, optional issue line", icon: "▔" },
  ESection: {
    label: "Section",
    description: "Colored area with padding; holds other blocks",
    icon: "▭",
    slots: { content: [...EMAIL_INNER, "EColumns", "EPost"] },
  },
  EColumns: {
    label: "Columns",
    description: "Two columns that stack on phones",
    icon: "▥",
    slots: { left: EMAIL_INNER, right: EMAIL_INNER },
  },
  EHeading: { label: "Heading", description: "Title text", icon: "H" },
  EText: { label: "Text", description: "Paragraphs with bold, italic and links", icon: "¶", htmlFields: ["text"] },
  EButton: { label: "Button", description: "Call to action link", icon: "⏵" },
  EImage: { label: "Image", description: "Image with optional link and caption", icon: "◩" },
  EDivider: { label: "Divider", description: "Horizontal line", icon: "—" },
  ESpacer: { label: "Spacer", description: "Vertical space", icon: "↕" },
  EPost: {
    label: "Article content",
    description: "The post being sent. Required, one per email",
    icon: "✎",
    required: true,
  },
  EAuthor: { label: "Author", description: "Avatar, name and short bio", icon: "☺" },
  ESocial: { label: "Social links", description: "Links to your profiles", icon: "@" },
  EFooter: {
    label: "Footer",
    description: "Sender details and unsubscribe. Required",
    icon: "▁",
    required: true,
  },
};

export const EMAIL_ROOT_BLOCKS = Object.keys(EMAIL_BLOCKS) as EmailBlockName[];
export const EMAIL_SCHEMA_VERSION = 1;

/** Placeholders the sending system replaces per recipient. */
export const MERGE_TAGS = {
  unsubscribe: "{{unsubscribe_url}}",
  preferences: "{{preferences_url}}",
  readOnline: "{{post_url}}",
  upgrade: "{{upgrade_url}}",
};

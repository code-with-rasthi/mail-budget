// Publication theme: the shared tokens every block refers to.
// Pure TypeScript (no React) so the API can validate it too.

export const COLOR_TOKENS = [
  ["primary", "Primary"],
  ["accent", "Accent"],
  ["background", "Page background"],
  ["surface", "Surface"],
  ["heading", "Heading text"],
  ["body", "Body text"],
  ["muted", "Muted text"],
  ["border", "Borders"],
  ["link", "Links"],
  ["success", "Success"],
  ["error", "Error"],
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number][0];

export const FONTS: Record<string, string> = {
  Inter: '"Inter", system-ui, sans-serif',
  "DM Sans": '"DM Sans", system-ui, sans-serif',
  "Space Grotesk": '"Space Grotesk", system-ui, sans-serif',
  Merriweather: '"Merriweather", Georgia, serif',
  Lora: '"Lora", Georgia, serif',
  "Playfair Display": '"Playfair Display", Georgia, serif',
};

export const RADIUS_PRESETS = ["none", "small", "medium", "large", "pill"] as const;
export type RadiusPreset = (typeof RADIUS_PRESETS)[number];

export type Theme = {
  colors: Record<ColorToken, string>;
  fonts: { heading: string; body: string };
  type: { baseSize: number; lineHeight: number; headingWeight: number; headingTracking: number };
  radius: { small: number; medium: number; large: number; default: RadiusPreset };
  widths: { site: number; article: number; narrow: number; email: number };
};

export const SPACE_SCALE = ["0", "4", "8", "12", "16", "24", "32", "48", "64", "96"] as const;

const base: Theme = {
  colors: {
    primary: "#1d5f86",
    accent: "#e0a526",
    background: "#ffffff",
    surface: "#f3f6f9",
    heading: "#0f1c28",
    body: "#24323f",
    muted: "#5d6976",
    border: "#e2e7ec",
    link: "#1d5f86",
    success: "#1e6b47",
    error: "#b42318",
  },
  fonts: { heading: "Inter", body: "Inter" },
  type: { baseSize: 16, lineHeight: 1.6, headingWeight: 700, headingTracking: -1 },
  radius: { small: 4, medium: 8, large: 16, default: "medium" },
  widths: { site: 1200, article: 700, narrow: 480, email: 640 },
};

export const THEME_PRESETS: Record<"modern" | "editorial" | "bold", Theme> = {
  modern: base,
  editorial: {
    ...base,
    colors: {
      ...base.colors,
      primary: "#8a3b25",
      accent: "#b8860b",
      background: "#fbf8f4",
      surface: "#f2ebe3",
      heading: "#231a15",
      body: "#3a2f28",
      muted: "#7a6b60",
      border: "#e6dcd1",
      link: "#8a3b25",
    },
    fonts: { heading: "Merriweather", body: "Lora" },
    type: { baseSize: 18, lineHeight: 1.7, headingWeight: 700, headingTracking: 0 },
    radius: { small: 2, medium: 4, large: 8, default: "small" },
  },
  bold: {
    ...base,
    colors: {
      ...base.colors,
      primary: "#e2462b",
      accent: "#1b1b1b",
      background: "#ffffff",
      surface: "#fff1ec",
      heading: "#111111",
      body: "#222222",
      muted: "#666666",
      border: "#e9e1de",
      link: "#c2351c",
    },
    fonts: { heading: "Space Grotesk", body: "DM Sans" },
    type: { baseSize: 17, lineHeight: 1.55, headingWeight: 700, headingTracking: -2 },
    radius: { small: 6, medium: 14, large: 24, default: "pill" },
  },
};

export const DEFAULT_THEME = THEME_PRESETS.modern;

const SHADOWS = {
  none: "none",
  subtle: "0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.08)",
  raised: "0 10px 24px -6px rgba(16,24,40,.18), 0 4px 8px -4px rgba(16,24,40,.08)",
};

/** CSS custom properties + base element styles for a theme, scoped to the site wrapper. */
export function themeCss(theme: Theme, scope = ".site"): string {
  const t = sanitizeTheme(theme);
  const v: string[] = [];
  for (const [k] of COLOR_TOKENS) v.push(`--c-${k}:${t.colors[k]}`);
  v.push(`--font-heading:${FONTS[t.fonts.heading]}`, `--font-body:${FONTS[t.fonts.body]}`);
  v.push(`--fs-base:${t.type.baseSize}px`, `--lh:${t.type.lineHeight}`, `--fw-heading:${t.type.headingWeight}`);
  v.push(`--ls-heading:${t.type.headingTracking / 100}em`);
  v.push(`--r-none:0px`, `--r-small:${t.radius.small}px`, `--r-medium:${t.radius.medium}px`, `--r-large:${t.radius.large}px`, `--r-pill:999px`);
  v.push(`--r-default:var(--r-${t.radius.default})`);
  v.push(`--w-site:${t.widths.site}px`, `--w-article:${t.widths.article}px`, `--w-narrow:${t.widths.narrow}px`, `--w-email:${t.widths.email}px`);
  for (const s of SPACE_SCALE) v.push(`--s-${s}:${s}px`);
  for (const [k, val] of Object.entries(SHADOWS)) v.push(`--sh-${k}:${val}`);
  return [
    `${scope}{${v.join(";")}}`,
    `${scope}{background:var(--c-background);color:var(--c-body);font-family:var(--font-body);font-size:var(--fs-base);line-height:var(--lh)}`,
    `${scope} :where(h1,h2,h3,h4,h5,h6){font-family:var(--font-heading);font-weight:var(--fw-heading);letter-spacing:var(--ls-heading);color:var(--c-heading)}`,
    `${scope} a{color:var(--c-link)}`,
  ].join("\n");
}

// ---------- validation ----------
const HEX = /^#[0-9a-f]{3,8}$/i;
const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const x = Number(n);
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fallback;
};

export function sanitizeTheme(raw: unknown): Theme {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Theme>;
  const d = DEFAULT_THEME;
  const colors = { ...d.colors };
  for (const [k] of COLOR_TOKENS) {
    const c = r.colors?.[k];
    if (typeof c === "string" && HEX.test(c)) colors[k] = c;
  }
  const font = (f: unknown, fb: string) => (typeof f === "string" && FONTS[f] ? f : fb);
  return {
    colors,
    fonts: { heading: font(r.fonts?.heading, d.fonts.heading), body: font(r.fonts?.body, d.fonts.body) },
    type: {
      baseSize: clamp(r.type?.baseSize, 14, 22, d.type.baseSize),
      lineHeight: clamp(r.type?.lineHeight, 1.1, 2.2, d.type.lineHeight),
      headingWeight: [500, 600, 700, 800].includes(Number(r.type?.headingWeight)) ? Number(r.type?.headingWeight) : d.type.headingWeight,
      headingTracking: clamp(r.type?.headingTracking, -6, 10, d.type.headingTracking),
    },
    radius: {
      small: clamp(r.radius?.small, 0, 40, d.radius.small),
      medium: clamp(r.radius?.medium, 0, 60, d.radius.medium),
      large: clamp(r.radius?.large, 0, 80, d.radius.large),
      default: RADIUS_PRESETS.includes(r.radius?.default as RadiusPreset) ? (r.radius!.default as RadiusPreset) : d.radius.default,
    },
    widths: {
      site: clamp(r.widths?.site, 640, 1600, d.widths.site),
      article: clamp(r.widths?.article, 480, 960, d.widths.article),
      narrow: clamp(r.widths?.narrow, 320, 720, d.widths.narrow),
      email: clamp(r.widths?.email, 480, 760, d.widths.email),
    },
  };
}

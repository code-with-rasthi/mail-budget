# Puck Playground

A small Next.js app for testing a customized Puck editor before adopting it in the newsletter platform.
It uses Puck `@puckeditor/core@0.24.0`. The package moved from `@measured/puck` to `@puckeditor/core`.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3100.

Data is saved to `.data/db.json`. Delete that file to reset to the three starter templates.

## What's customized

| Area | Where | What it shows |
|---|---|---|
| Editor layout | `components/Editor.tsx` | Our own screen built from Puck's pieces: a top bar (undo/redo, device sizes, save status, Save, Publish), left tabs (Add / Layers / Puck outline), the canvas, and a settings panel |
| Block list cards | `overrides.drawerItem` in `Editor.tsx` | Puck's list items replaced with icon + label + description cards |
| Layers panel | `components/LayersPanel.tsx` | A tree of all blocks, including nested ones, built with `createUsePuck`. Each row has select, move up/down, hide and lock |
| Blocks | `puck/config.tsx` | 14 blocks. Hero, Section and Columns have **slots**, so you can drop Heading, Text, Button and Image blocks inside them |
| Custom fields | `puck/fields.tsx` | Brand color swatches, image upload/URL, and an HTML code editor |
| Inline editing | `contentEditable` fields | Headings, button labels and rich text can be edited directly on the canvas |
| Layer props | `withLayer()` in `config.tsx` | Every block gets a layer name, hidden and locked. Locked blocks can't be dragged, duplicated or deleted (`resolvePermissions`) |
| Custom HTML | `CustomHtml` block | Sandboxed iframe in the editor. On the live site, HTML the server sanitized on save |
| Validation | `lib/validate.ts` + `lib/blocks-meta.ts` | The API rejects unknown blocks and blocks in slots that don't allow them, and sanitizes HTML. Uses the same registry as the editor |
| Draft / publish | `lib/store.ts` | Using a template copies its JSON. Save goes to `draft` and Publish copies it to `published`. Saving with an old version returns 409 |

## Theme and style system (spec step 1)

| Part | Where | What it does |
|---|---|---|
| Theme tokens | `lib/theme.ts` | 11 colors, heading and body fonts, type scale, corner presets, content widths, spacing scale, shadows. Three presets: Modern, Editorial, Bold. Edit them under **Page settings → Theme** |
| Theme CSS | `themeCss()` | Turns the theme into CSS variables (`--c-primary`, `--s-24`, `--r-default`, `--w-site` …) on `.site` |
| Block style model | `lib/style.ts` | One `style` object per block: spacing, size, background, border, shadow, typography, layout and advanced. Responsive values are stored as `{ base, tablet, desktop }`, mobile first |
| Style controls | `puck/style-field.tsx` | One custom field shared by every block. It shows only the groups that block needs, and which breakpoint each value comes from ("From Mobile", "Tablet only"), with ↺ to reset |
| CSS generation | `buildBlockCss()` | Turns each block's style into scoped CSS with `@media (min-width:768px / 1024px)`. The editor canvas and the live site use the same CSS |
| Defaults | `lib/block-defaults.ts` | Default style per block. For example, Section padding is 32/48/64, and Post list columns are 1/2/3 |
| Schema v2 | `lib/schema.ts` | Every document stores `schemaVersion`. v1 documents are migrated automatically when the store loads them. The API rejects saves from an older editor |
| Post card design | Post list block | Cards are generated from posts, so you design them once: Card, Image card, Compact list or Featured first post. You also choose what each card shows (image, date, author, excerpt, paid badge, read more), the image shape, title size and excerpt length, plus a **Card style** (padding, background, border, shadow, text) that applies to every card |
| Validation | `sanitizeStyle()`, `sanitizeTheme()` | The server keeps only known keys and valid tokens and colors, and clamps numbers to their allowed range |

The editor's Phone, Tablet and Desktop buttons set the canvas to 390, 820 or 1280 px. The Style panel always edits the breakpoint that matches the canvas.

## Layout, menus and forms

| Feature | Where | What it does |
|---|---|---|
| Box (div) | `Box` block | A container that takes any blocks, including other Boxes, so boxes nest to any depth. You choose Stack, Row or Grid (the Layout controls change to match), a look (Plain, Card, Outlined, Tinted) and the HTML element (`div`, `section`, `article`…) |
| Navigation bar layouts | `Navbar` block | Classic, Centered, Split or Minimal, plus an optional logo image and stick-to-top. Under 768 px the menu collapses into a menu button |
| Post lists anywhere | `PostList` block | Allowed inside Section, Box, Columns and Hero. **Which posts** can be Latest, Free only, Paid only or Hand-picked |
| Form builder | `Form` + `Form field` blocks | Build a form from field blocks: short text, email, phone, number, date, long text, dropdown, single choice, multiple choice and consent. Each field can be required or optional, half or full width, and have help text. Use Boxes to group fields |
| Submissions | `POST /api/forms`, `/site/<id>/submissions` | The server checks values against the *published* form (required fields, email format, allowed choices) and stores them. See them under **Form submissions** on the home page |

## Email templates and email editor

| Part | Where | What it does |
|---|---|---|
| Email blocks | `puck/email/blocks.tsx` | Header, Section, Columns, Heading, Text, Button, Image, Divider, Spacer, **Article content**, Author, Social links, **Footer**. Built with React Email (tables and inline styles, no flexbox or grid). The editor and the HTML renderer use the same components |
| Templates | `lib/email-seed.ts` | Minimal, Editorial and Branded. Each wraps one Article content block, so switching templates keeps the article |
| Required blocks | `lib/email-validate.ts` | Exactly one Article content and one Footer. Both can't be deleted in the editor, and the API rejects saves without them. The footer always shows an unsubscribe link |
| Theme | Page settings | The same theme tokens as the website. In the email they become literal colors, because email clients don't support CSS variables. Fonts use fallback stacks |
| Paid vs free | "Preview as" setting | For free subscribers, paid posts stop at the paywall marker and show an upgrade box |
| Phones | `emailHeadCss()` | Under 600 px, columns stack and side padding shrinks (media query in `<head>`) |
| Renderer | `lib/email-render.tsx`, `GET /email/<id>/html` | Saved JSON + post → final HTML and plain text. Merge tags (`{{unsubscribe_url}}` …) are left for the sending system to fill in |
| Preview | `/email/<id>/preview` | Phone/desktop, paid/free, plain text, HTML source, Copy HTML, and a size check against Gmail's ~102 KB clipping limit |

## Things to try

1. On the home page, click **Use for a new site** on "Morning Brief".
2. Click the hero heading on the canvas and type to change it. Or change it in the right panel.
3. Drag **Button** or **Image** from the Add tab into the Hero, or into a column of the "Indie Essays" template.
4. Open **Layers**. Hide the hero text, lock the navigation bar, and move blocks up and down.
5. Click nothing (or **Page settings**) to change the brand color, font and corner style for the whole page.
6. Add **Custom HTML** (under Advanced), paste HTML with a `<script>`, then **Publish** and **View live**. The script is gone.
7. Open the same page in two tabs, edit both, and see the conflict message.
8. Click **Edit template** on a template, change it, then make a new site from it. Sites made earlier don't change.

## Not covered here (production work)

- NestJS API, Prisma and PostgreSQL (here: Next.js route handlers and a JSON file)
- Image upload to S3 (here: images are stored as data URLs in the JSON)
- Auth, multiple publications, real posts
- Email templates (the email block set and rendering with React Email)

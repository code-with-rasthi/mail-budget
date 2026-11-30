// Tiny JSON-file store standing in for PostgreSQL + Prisma in this playground.
// Shapes match the planned tables: Template.content, SitePage.draft / published.
import fs from "node:fs";
import path from "node:path";
import type { Data } from "@puckeditor/core";
import type { PageDoc, Submission, TemplateDoc } from "./types";
import { seedTemplates } from "./seed";
import { seedEmailTemplates } from "./email-seed";
import { migrateData, needsMigration, SCHEMA_VERSION } from "./schema";
import { DEFAULT_THEME } from "./theme";

type DB = { templates: TemplateDoc[]; pages: PageDoc[]; submissions?: Submission[]; emailTemplates?: TemplateDoc[] };

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "db.json");

export class ConflictError extends Error {
  constructor(public currentVersion: number) {
    super("This was changed somewhere else. Reload to get the latest version.");
  }
}
export class NotFoundError extends Error {}

function load(): DB {
  if (!fs.existsSync(FILE)) {
    const db: DB = { templates: seedTemplates(), pages: [], emailTemplates: seedEmailTemplates() };
    save(db);
    return db;
  }
  const db = JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
  return upgrade(db);
}

/** Migrates documents saved with an older schema version, and adds new starter templates. */
function upgrade(db: DB): DB {
  let changed = false;
  for (const t of db.templates) {
    if (needsMigration(t.content)) {
      t.content = migrateData(t.content);
      changed = true;
    }
  }
  for (const p of db.pages) {
    if (needsMigration(p.draft)) {
      p.draft = migrateData(p.draft);
      changed = true;
    }
    if (p.published && needsMigration(p.published)) {
      p.published = migrateData(p.published);
      changed = true;
    }
  }
  for (const seed of seedTemplates()) {
    if (!db.templates.some((t) => t.id === seed.id)) {
      db.templates.splice(db.templates.length - 1, 0, seed);
      changed = true;
    }
  }
  db.emailTemplates = db.emailTemplates ?? [];
  for (const seed of seedEmailTemplates()) {
    if (!db.emailTemplates.some((t) => t.id === seed.id)) {
      db.emailTemplates.push(seed);
      changed = true;
    }
  }
  if (changed) save(db);
  return db;
}

function save(db: DB) {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}

const id = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

// ---------- templates ----------
export const listTemplates = () => load().templates;

export function getTemplate(templateId: string) {
  const t = load().templates.find((x) => x.id === templateId);
  if (!t) throw new NotFoundError("Template not found");
  return t;
}

export function createTemplate(name: string, fromTemplateId?: string) {
  const db = load();
  const base = fromTemplateId ? db.templates.find((t) => t.id === fromTemplateId) : undefined;
  const t: TemplateDoc = {
    id: id("tpl"),
    name: name.trim() || "Untitled template",
    description: base ? `Copy of ${base.name}` : "New template",
    content: base
      ? clone(base.content)
      : ({ root: { props: { title: name, theme: DEFAULT_THEME, schemaVersion: SCHEMA_VERSION } }, content: [] } as unknown as Data),
    version: 1,
    updatedAt: now(),
  };
  db.templates.push(t);
  save(db);
  return t;
}

export function saveTemplate(templateId: string, content: Data, version: number) {
  const db = load();
  const t = db.templates.find((x) => x.id === templateId);
  if (!t) throw new NotFoundError("Template not found");
  if (t.version !== version) throw new ConflictError(t.version);
  t.content = content;
  t.version += 1;
  t.updatedAt = now();
  save(db);
  return t;
}

// ---------- pages ----------
export const listPages = () => load().pages;

export function getPage(pageId: string) {
  const p = load().pages.find((x) => x.id === pageId);
  if (!p) throw new NotFoundError("Page not found");
  return p;
}

/** Picking a template copies its JSON. Later template edits never touch this page. */
export function createPageFromTemplate(templateId: string) {
  const db = load();
  const t = db.templates.find((x) => x.id === templateId);
  if (!t) throw new NotFoundError("Template not found");
  const p: PageDoc = {
    id: id("page"),
    name: `${t.name} site`,
    templateId: t.id,
    draft: clone(t.content),
    published: null,
    publishedAt: null,
    version: 1,
    updatedAt: now(),
  };
  db.pages.unshift(p);
  save(db);
  return p;
}

export function saveDraft(pageId: string, draft: Data, version: number) {
  const db = load();
  const p = db.pages.find((x) => x.id === pageId);
  if (!p) throw new NotFoundError("Page not found");
  if (p.version !== version) throw new ConflictError(p.version);
  p.draft = draft;
  p.version += 1;
  p.updatedAt = now();
  save(db);
  return p;
}

export function publishPage(pageId: string) {
  const db = load();
  const p = db.pages.find((x) => x.id === pageId);
  if (!p) throw new NotFoundError("Page not found");
  p.published = clone(p.draft);
  p.publishedAt = now();
  save(db);
  return p;
}

// ---------- form submissions ----------
export function addSubmission(pageId: string, formId: string, values: Submission["values"]) {
  const db = load();
  const sub: Submission = { id: id("sub"), pageId, formId, values, createdAt: now() };
  db.submissions = [sub, ...(db.submissions ?? [])].slice(0, 5000);
  save(db);
  return sub;
}

export const listSubmissions = (pageId: string) => (load().submissions ?? []).filter((s) => s.pageId === pageId);
export const countSubmissions = () => {
  const counts: Record<string, number> = {};
  for (const s of load().submissions ?? []) counts[s.pageId] = (counts[s.pageId] ?? 0) + 1;
  return counts;
};

// ---------- email templates ----------
export const listEmailTemplates = () => load().emailTemplates ?? [];

export function getEmailTemplate(templateId: string) {
  const t = (load().emailTemplates ?? []).find((x) => x.id === templateId);
  if (!t) throw new NotFoundError("Email template not found");
  return t;
}

export function saveEmailTemplate(templateId: string, content: Data, version: number) {
  const db = load();
  const t = (db.emailTemplates ?? []).find((x) => x.id === templateId);
  if (!t) throw new NotFoundError("Email template not found");
  if (t.version !== version) throw new ConflictError(t.version);
  t.content = content;
  t.version += 1;
  t.updatedAt = now();
  save(db);
  return t;
}

export function duplicateEmailTemplate(fromId: string) {
  const db = load();
  const src = (db.emailTemplates ?? []).find((x) => x.id === fromId);
  if (!src) throw new NotFoundError("Email template not found");
  const copy = { ...clone(src), id: id("etpl"), name: `${src.name} copy`, description: `Copy of ${src.name}`, version: 1, updatedAt: now() };
  db.emailTemplates = [...(db.emailTemplates ?? []), copy];
  save(db);
  return copy;
}

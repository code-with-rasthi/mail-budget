// Checks a form submission against the form as it was published.
// The browser sends values; the server decides which fields exist, which are required and what's valid.
import type { Data } from "@puckeditor/core";
import { FIELD_KINDS, parseOptions, slugify, type FieldKind } from "./blocks-meta";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Item = { type: string; props: Record<string, any> };

export type FormFieldDef = { name: string; label: string; kind: FieldKind; required: boolean; options: string[] };

const isItem = (v: unknown): v is Item => !!v && typeof v === "object" && typeof (v as Item).type === "string" && typeof (v as Item).props === "object";

/** Every block in a tree, including blocks nested in any slot. */
function* walk(items: unknown): Generator<Item> {
  if (!Array.isArray(items)) return;
  for (const it of items) {
    if (!isItem(it)) continue;
    yield it;
    for (const v of Object.values(it.props)) if (Array.isArray(v) && v.some(isItem)) yield* walk(v);
  }
}

export function findForm(data: Data, formId: string): { form: Item; fields: FormFieldDef[] } | null {
  for (const it of walk(data.content)) {
    if (it.type !== "Form" || it.props.id !== formId) continue;
    if (it.props.hidden) return null;
    const fields: FormFieldDef[] = [];
    for (const f of walk(it.props.fields)) {
      if (f.type !== "FormField" || f.props.hidden) continue;
      const kind = FIELD_KINDS.some(([k]) => k === f.props.kind) ? (f.props.kind as FieldKind) : "text";
      fields.push({
        name: (f.props.name && String(f.props.name)) || slugify(String(f.props.label ?? "")),
        label: String(f.props.label ?? "Field"),
        kind,
        required: !!f.props.required,
        options: parseOptions(f.props.options),
      });
    }
    return { form: it, fields };
  }
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkSubmission(fields: FormFieldDef[], raw: unknown) {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: string[] = [];
  const values: Record<string, string | string[] | boolean> = {};

  for (const f of fields) {
    const v = input[f.name];
    if (f.kind === "checkboxes") {
      const list = (Array.isArray(v) ? v : v ? [v] : []).map(String).filter((x) => f.options.includes(x));
      if (f.required && !list.length) errors.push(`Choose at least one option for "${f.label}".`);
      values[f.name] = list;
      continue;
    }
    if (f.kind === "consent") {
      const ok = v === "yes" || v === true;
      if (f.required && !ok) errors.push(`Please tick "${f.label}".`);
      values[f.name] = ok;
      continue;
    }
    const s = typeof v === "string" ? v.trim().slice(0, f.kind === "textarea" ? 5000 : 500) : "";
    if (!s) {
      if (f.required) errors.push(`"${f.label}" is required.`);
      values[f.name] = "";
      continue;
    }
    if (f.kind === "email" && !EMAIL.test(s)) errors.push(`"${f.label}" needs a valid email address.`);
    if (f.kind === "number" && !Number.isFinite(Number(s))) errors.push(`"${f.label}" needs a number.`);
    if (f.kind === "date" && Number.isNaN(Date.parse(s))) errors.push(`"${f.label}" needs a date.`);
    if ((f.kind === "select" || f.kind === "radio") && !f.options.includes(s)) errors.push(`Choose one of the options for "${f.label}".`);
    values[f.name] = s;
  }
  return { ok: errors.length === 0, errors, values };
}

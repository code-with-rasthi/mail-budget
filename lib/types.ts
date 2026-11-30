import type { Data } from "@puckeditor/core";

export type TemplateDoc = {
  id: string;
  name: string;
  description: string;
  content: Data;
  version: number;
  updatedAt: string;
};

export type PageDoc = {
  id: string;
  name: string;
  templateId: string | null;
  draft: Data;
  published: Data | null;
  publishedAt: string | null;
  version: number;
  updatedAt: string;
};

export type EditorKind = "page" | "template" | "email";

export type Submission = {
  id: string;
  pageId: string;
  formId: string;
  values: Record<string, string | string[] | boolean>;
  createdAt: string;
};

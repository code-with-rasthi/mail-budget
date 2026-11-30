"use client";
// The live site renders saved JSON with the same config the editor uses.
// `metadata.pageId` lets blocks like Form know which page they belong to.
import { Render, type Data } from "@puckeditor/core";
import { config } from "@/puck/config";

export function SiteRenderer({ data, pageId }: { data: Data; pageId?: string }) {
  return <Render config={config} data={data} metadata={{ pageId }} />;
}

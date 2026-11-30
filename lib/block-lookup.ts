// One lookup for labels and icons across website and email blocks (used by the Add list and Layers).
import { BLOCKS, type BlockName } from "./blocks-meta";
import { EMAIL_BLOCKS, type EmailBlockName } from "./email-meta";

export function blockMeta(type: string): { label: string; description: string; icon: string } | undefined {
  return BLOCKS[type as BlockName] ?? EMAIL_BLOCKS[type as EmailBlockName];
}

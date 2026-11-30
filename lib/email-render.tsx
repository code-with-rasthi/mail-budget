// Server-side email rendering: saved template JSON + post → final HTML (and plain text).
// Uses the same block components as the editor.
import { Body, Container, Head, Html, Preview } from "@react-email/components";
import { render } from "@react-email/render";
import type { Data } from "@puckeditor/core";
import { EMAIL_BLOCKS, type EmailBlockName } from "./email-meta";
import { sanitizeTheme } from "./theme";
import type { EmailPost } from "./sample-post";
import { EMAIL_COMPONENTS, col, emailHeadCss, type EmailCtx } from "@/puck/email/blocks";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Item = { type: string; props: Record<string, any> };

function renderItems(items: unknown, ctx: EmailCtx): React.ReactNode {
  if (!Array.isArray(items)) return null;
  return (items as Item[])
    .filter((it) => it && !it.props?.hidden && EMAIL_COMPONENTS[it.type as EmailBlockName])
    .map((it, i) => {
      const C = EMAIL_COMPONENTS[it.type as EmailBlockName] as (p: any) => React.ReactElement;
      const slotProps: Record<string, () => React.ReactNode> = {};
      for (const slotName of Object.keys(EMAIL_BLOCKS[it.type as EmailBlockName].slots ?? {})) {
        const children = it.props[slotName];
        const SlotContent = () => <>{renderItems(children, ctx)}</>;
        slotProps[slotName] = SlotContent;
      }
      return <C key={it.props.id ?? i} {...it.props} {...slotProps} ctx={ctx} />;
    });
}

export function EmailDocument({ data, post, audience }: { data: Data; post: EmailPost; audience: "paid" | "free" }) {
  const root = ((data.root as any)?.props ?? {}) as Record<string, any>;
  const t = sanitizeTheme(root.theme);
  const ctx: EmailCtx = { t, editing: false, post, audience };
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <style>{emailHeadCss(t)}</style>
      </Head>
      {root.preheader ? <Preview>{String(root.preheader)}</Preview> : null}
      <Body style={{ margin: 0, padding: "24px 0", backgroundColor: col(root.pageBackground, t, "#f3f4f6") }}>
        <Container style={{ maxWidth: t.widths.email, width: "100%", backgroundColor: col(root.contentBackground, t, "#ffffff"), margin: "0 auto" }}>
          {renderItems(data.content, ctx)}
        </Container>
      </Body>
    </Html>
  );
}

export async function renderEmail(data: Data, post: EmailPost, audience: "paid" | "free") {
  const el = <EmailDocument data={data} post={post} audience={audience} />;
  const [html, text] = await Promise.all([render(el), render(el, { plainText: true })]);
  return { html, text };
}

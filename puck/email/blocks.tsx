// Email blocks built with React Email (tables + inline styles).
// The same components render in the Puck editor and in the server-side HTML renderer,
// so the preview matches what subscribers receive. No hooks or context: everything
// a block needs (theme, post, audience) arrives in `ctx`.
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { Button, Column, Heading, Hr, Img, Link, Row, Section, Text } from "@react-email/components";
import { FONTS, type Theme } from "@/lib/theme";
import type { EmailPost } from "@/lib/sample-post";
import { MERGE_TAGS } from "@/lib/email-meta";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type EmailCtx = { t: Theme; editing: boolean; post: EmailPost; audience: "paid" | "free" };
type Slot = ComponentType<any>;
type P<T> = T & { ctx: EmailCtx };

/** Theme token ("$primary") or hex → a literal color. Email clients don't support CSS variables. */
export const col = (ref: unknown, t: Theme, fallback = "transparent"): string => {
  if (typeof ref !== "string" || !ref) return fallback;
  if (ref.startsWith("$")) return (t.colors as Record<string, string>)[ref.slice(1)] ?? fallback;
  return ref;
};
export const headingFont = (t: Theme) => FONTS[t.fonts.heading] ?? FONTS.Inter;
export const bodyFont = (t: Theme) => FONTS[t.fonts.body] ?? FONTS.Inter;
const n = (v: unknown, d: number) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d);
const href = (ctx: EmailCtx, url: unknown) => (ctx.editing ? undefined : String(url || "#"));

/** Styles that go in <head>: text defaults and the phone breakpoint (stacking columns). */
export function emailHeadCss(t: Theme) {
  return `
.e-text p,.e-post p{margin:0 0 16px}
.e-text p:last-child{margin-bottom:0}
.e-post h2{font-family:${headingFont(t)};font-size:22px;line-height:1.3;margin:28px 0 12px;color:${t.colors.heading}}
.e-post ul,.e-post ol,.e-text ul,.e-text ol{margin:0 0 16px;padding-left:22px}
.e-post li{margin:0 0 6px}
.e-post blockquote{margin:20px 0;padding:4px 0 4px 16px;border-left:3px solid ${t.colors.primary};font-style:italic;color:${t.colors.heading}}
.e-text a,.e-post a{color:${t.colors.link}}
@media only screen and (max-width:600px){
  .stack-col{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important;padding-bottom:16px!important}
  .m-pad{padding-left:20px!important;padding-right:20px!important}
  .m-img{width:100%!important;height:auto!important}
  .m-h1{font-size:26px!important}
}`;
}

export function EHeader({ ctx, logoImage, logoText, logoWidth, align, background, textColor, kicker, paddingY }: P<any>) {
  const t = ctx.t;
  return (
    <Section style={{ backgroundColor: col(background, t) }}>
      <Row>
        <Column align={align === "left" ? "left" : "center"} className="m-pad" style={{ padding: `${n(paddingY, 24)}px 32px` }}>
          {logoImage ? (
            <Img src={logoImage} width={n(logoWidth, 140)} alt={String(logoText ?? "")} style={{ display: "inline-block" }} />
          ) : (
            <Text style={{ margin: 0, fontFamily: headingFont(t), fontWeight: 700, fontSize: 22, letterSpacing: "-0.01em", color: col(textColor, t, t.colors.heading) }}>{logoText}</Text>
          )}
          {kicker && <Text style={{ margin: "6px 0 0", fontFamily: bodyFont(t), fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: col(textColor, t, t.colors.muted), opacity: 0.8 }}>{kicker}</Text>}
        </Column>
      </Row>
    </Section>
  );
}

export function ESection({ ctx, content: Content, background, paddingY, paddingX, align, radius, borderColor }: P<any>) {
  const t = ctx.t;
  const border = borderColor ? `1px solid ${col(borderColor, t)}` : undefined;
  return (
    <Section style={{ backgroundColor: col(background, t), borderRadius: n(radius, 0) || undefined, border }}>
      <Row>
        <Column className="m-pad" style={{ padding: `${n(paddingY, 24)}px ${n(paddingX, 32)}px`, textAlign: align === "center" ? "center" : "left" }}>
          <Content />
        </Column>
      </Row>
    </Section>
  );
}

const SPLITS: Record<string, [number, number]> = { "1:1": [50, 50], "2:1": [64, 36], "1:2": [36, 64] };

export function EColumns({ ctx, left: Left, right: Right, split, gap, valign, stack, background, paddingY, paddingX }: P<any>) {
  const t = ctx.t;
  const [a, b] = SPLITS[split] ?? SPLITS["1:1"];
  const g = n(gap, 24) / 2;
  const cls = stack === "no" ? undefined : "stack-col";
  const va = valign === "middle" ? "middle" : "top";
  return (
    <Section style={{ backgroundColor: col(background, t) }}>
      <Row>
        <Column className="m-pad" style={{ padding: `${n(paddingY, 16)}px ${n(paddingX, 32)}px` }}>
          <Section>
            <Row>
              <Column className={cls} style={{ width: `${a}%`, verticalAlign: va, paddingRight: g }}>
                <Left />
              </Column>
              <Column className={cls} style={{ width: `${b}%`, verticalAlign: va, paddingLeft: g }}>
                <Right />
              </Column>
            </Row>
          </Section>
        </Column>
      </Row>
    </Section>
  );
}

export function EHeading({ ctx, text, level, size, align, color, marginBottom }: P<any>) {
  const t = ctx.t;
  const as = (["h1", "h2", "h3"].includes(level) ? level : "h2") as "h1" | "h2" | "h3";
  const fallback = as === "h1" ? 32 : as === "h2" ? 24 : 19;
  return (
    <Heading
      as={as}
      className={as === "h1" ? "m-h1" : undefined}
      style={{
        margin: `0 0 ${n(marginBottom, 12)}px`,
        fontFamily: headingFont(t),
        fontWeight: t.type.headingWeight,
        letterSpacing: `${t.type.headingTracking / 100}em`,
        fontSize: n(size, fallback),
        lineHeight: 1.2,
        color: col(color, t, t.colors.heading),
        textAlign: align === "center" ? "center" : align === "right" ? "right" : "left",
      }}
    >
      {text}
    </Heading>
  );
}

export function EText({ ctx, text, size, align, color, lineHeight }: P<any>) {
  const t = ctx.t;
  const style: CSSProperties = {
    margin: "0 0 16px",
    fontFamily: bodyFont(t),
    fontSize: n(size, 16),
    lineHeight: n(lineHeight, 1.6),
    color: col(color, t, t.colors.body),
    textAlign: align === "center" ? "center" : "left",
  };
  // Stored as HTML (sanitized on save). In the editor Puck passes an editable node instead.
  return typeof text === "string" ? (
    <div className="e-text" style={style} dangerouslySetInnerHTML={{ __html: text }} />
  ) : (
    <div className="e-text" style={style}>
      {text as ReactNode}
    </div>
  );
}

const BTN_PAD: Record<string, string> = { sm: "9px 16px", md: "13px 24px", lg: "16px 32px" };
const BTN_FONT: Record<string, number> = { sm: 14, md: 15, lg: 17 };

export function EButton({ ctx, label, url, align, background, textColor, radius, size, fullWidth, paddingY }: P<any>) {
  const t = ctx.t;
  const r = radius === "theme" || radius === undefined ? t.radius[t.radius.default === "pill" ? "large" : t.radius.default === "none" ? "small" : t.radius.default] : n(radius, 6);
  return (
    <Section>
      <Row>
        <Column align={align === "left" ? "left" : align === "right" ? "right" : "center"} style={{ padding: `${n(paddingY, 8)}px 0` }}>
          <Button
            href={href(ctx, url)}
            style={{
              backgroundColor: col(background, t, t.colors.primary),
              color: col(textColor, t, "#ffffff"),
              borderRadius: t.radius.default === "pill" && (radius === "theme" || radius === undefined) ? 999 : r,
              padding: BTN_PAD[size] ?? BTN_PAD.md,
              fontFamily: bodyFont(t),
              fontSize: BTN_FONT[size] ?? 15,
              fontWeight: 600,
              textDecoration: "none",
              display: fullWidth === "yes" ? "block" : "inline-block",
              textAlign: "center",
            }}
          >
            {label}
          </Button>
        </Column>
      </Row>
    </Section>
  );
}

export function EImage({ ctx, src, alt, width, align, link, caption, radius }: P<any>) {
  const t = ctx.t;
  const w = n(width, 0);
  const img = src ? (
    <Img src={src} alt={String(alt ?? "")} width={w || undefined} className={w ? undefined : "m-img"} style={{ width: w ? w : "100%", maxWidth: "100%", height: "auto", borderRadius: n(radius, 0), display: "inline-block" }} />
  ) : (
    <div style={{ padding: "40px 12px", background: t.colors.surface, color: t.colors.muted, fontFamily: bodyFont(t), fontSize: 13, textAlign: "center" }}>Add an image in the settings panel</div>
  );
  return (
    <Section style={{ margin: "4px 0 16px" }}>
      <Row>
        <Column align={align === "left" ? "left" : align === "right" ? "right" : "center"}>
          {link && src ? <Link href={href(ctx, link)}>{img}</Link> : img}
          {caption && <Text style={{ margin: "8px 0 0", fontFamily: bodyFont(t), fontSize: 13, color: t.colors.muted }}>{caption}</Text>}
        </Column>
      </Row>
    </Section>
  );
}

export function EDivider({ ctx, color, thickness, widthPct, spacing }: P<any>) {
  const t = ctx.t;
  return (
    <Hr
      style={{
        border: "none",
        borderTop: `${n(thickness, 1)}px solid ${col(color, t, t.colors.border)}`,
        width: `${n(widthPct, 100)}%`,
        margin: `${n(spacing, 20)}px auto`,
      }}
    />
  );
}

export function ESpacer({ height }: P<any>) {
  const h = n(height, 24);
  return <div style={{ height: h, lineHeight: `${h}px`, fontSize: 1 }}>&nbsp;</div>;
}

export function EPost({ ctx, showCover, showTitle, showSubtitle, showMeta, readOnlineLabel, titleSize, upgradeTitle, upgradeText, upgradeLabel }: P<any>) {
  const { t, post, audience } = ctx;
  const cut = post.paid && audience === "free";
  const [free, rest] = post.bodyHtml.split("<!--paywall-->");
  const body = cut ? free : post.bodyHtml.replace("<!--paywall-->", "");
  return (
    <div>
      {showCover !== "no" && post.cover && (
        <Img src={post.cover} alt="" className="m-img" style={{ width: "100%", height: "auto", borderRadius: t.radius.medium, margin: "0 0 20px" }} />
      )}
      {showTitle !== "no" && (
        <Heading
          as="h1"
          className="m-h1"
          style={{ margin: "0 0 10px", fontFamily: headingFont(t), fontWeight: t.type.headingWeight, letterSpacing: `${t.type.headingTracking / 100}em`, fontSize: n(titleSize, 32), lineHeight: 1.15, color: t.colors.heading }}
        >
          {post.title}
        </Heading>
      )}
      {showSubtitle !== "no" && post.subtitle && <Text style={{ margin: "0 0 12px", fontFamily: bodyFont(t), fontSize: 18, lineHeight: 1.5, color: t.colors.muted }}>{post.subtitle}</Text>}
      {showMeta !== "no" && (
        <Text style={{ margin: "0 0 24px", fontFamily: bodyFont(t), fontSize: 13, color: t.colors.muted }}>
          {post.author} · {post.date}
          {readOnlineLabel ? (
            <>
              {" · "}
              <Link href={href(ctx, MERGE_TAGS.readOnline)} style={{ color: t.colors.link }}>
                {readOnlineLabel}
              </Link>
            </>
          ) : null}
        </Text>
      )}
      <div className="e-post" style={{ fontFamily: bodyFont(t), fontSize: t.type.baseSize, lineHeight: t.type.lineHeight, color: t.colors.body }} dangerouslySetInnerHTML={{ __html: body }} />
      {cut && rest !== undefined && (
        <Section style={{ backgroundColor: t.colors.surface, borderRadius: t.radius.medium, margin: "8px 0 0" }}>
          <Row>
            <Column style={{ padding: "24px", textAlign: "center" }}>
              <Text style={{ margin: "0 0 6px", fontFamily: headingFont(t), fontSize: 20, fontWeight: 700, color: t.colors.heading }}>{upgradeTitle || "Keep reading"}</Text>
              <Text style={{ margin: "0 0 16px", fontFamily: bodyFont(t), fontSize: 15, color: t.colors.muted }}>{upgradeText || "The rest of this post is for paid subscribers."}</Text>
              <Button
                href={href(ctx, MERGE_TAGS.upgrade)}
                style={{ backgroundColor: t.colors.primary, color: "#ffffff", borderRadius: t.radius.medium, padding: "12px 22px", fontFamily: bodyFont(t), fontWeight: 600, fontSize: 15, textDecoration: "none" }}
              >
                {upgradeLabel || "Upgrade to paid"}
              </Button>
            </Column>
          </Row>
        </Section>
      )}
      {ctx.editing && (
        <Text style={{ margin: "16px 0 0", padding: "8px 10px", fontSize: 12, fontFamily: "system-ui, sans-serif", color: "#7a4b00", background: "#fff7e6", borderRadius: 6 }}>
          Sample article ({audience === "free" ? "free subscriber view" : "paid subscriber view"}). The real post is inserted when you send.
        </Text>
      )}
    </div>
  );
}

export function EAuthor({ ctx, avatar, name, bio, background }: P<any>) {
  const t = ctx.t;
  return (
    <Section style={{ backgroundColor: col(background, t), borderRadius: t.radius.medium, margin: "8px 0 16px" }}>
      <Row>
        {avatar && (
          <Column style={{ width: 64, verticalAlign: "top", padding: "16px 0 16px 16px" }}>
            <Img src={avatar} width={56} height={56} alt="" style={{ borderRadius: 999, objectFit: "cover" }} />
          </Column>
        )}
        <Column style={{ verticalAlign: "top", padding: "16px" }}>
          <Text style={{ margin: "0 0 4px", fontFamily: headingFont(t), fontWeight: 700, fontSize: 16, color: t.colors.heading }}>{name}</Text>
          <Text style={{ margin: 0, fontFamily: bodyFont(t), fontSize: 14, lineHeight: 1.5, color: t.colors.muted }}>{bio}</Text>
        </Column>
      </Row>
    </Section>
  );
}

export function ESocial({ ctx, links, align, look }: P<any>) {
  const t = ctx.t;
  const list = (Array.isArray(links) ? links : []) as { label: string; url: string }[];
  const pill = look === "pills";
  return (
    <Section style={{ margin: "8px 0 16px" }}>
      <Row>
        <Column align={align === "left" ? "left" : "center"}>
          {list.map((l, i) => (
            <span key={i}>
              {i > 0 && !pill && <span style={{ color: t.colors.border, padding: "0 8px" }}>·</span>}
              <Link
                href={href(ctx, l.url)}
                style={{
                  fontFamily: bodyFont(t),
                  fontSize: 14,
                  fontWeight: 600,
                  color: pill ? t.colors.heading : t.colors.link,
                  textDecoration: "none",
                  ...(pill ? { display: "inline-block", padding: "6px 14px", margin: "0 4px 8px", border: `1px solid ${t.colors.border}`, borderRadius: 999 } : {}),
                }}
              >
                {l.label}
              </Link>
            </span>
          ))}
        </Column>
      </Row>
    </Section>
  );
}

export function EFooter({ ctx, senderName, address, note, showPreferences, align, background, textColor }: P<any>) {
  const t = ctx.t;
  const c = col(textColor, t, t.colors.muted);
  const style: CSSProperties = { margin: "0 0 6px", fontFamily: bodyFont(t), fontSize: 12, lineHeight: 1.6, color: c, textAlign: align === "left" ? "left" : "center" };
  return (
    <Section style={{ backgroundColor: col(background, t) }}>
      <Row>
        <Column className="m-pad" style={{ padding: "28px 32px 36px" }}>
          {note && <Text style={style}>{note}</Text>}
          <Text style={style}>
            {senderName}
            {address ? ` · ${address}` : ""}
          </Text>
          {/* Always rendered: required for bulk email (CAN-SPAM, Gmail/Yahoo sender rules). */}
          <Text style={style}>
            <Link href={href(ctx, MERGE_TAGS.unsubscribe)} style={{ color: c, textDecoration: "underline" }}>
              Unsubscribe
            </Link>
            {showPreferences !== "no" && (
              <>
                {" · "}
                <Link href={href(ctx, MERGE_TAGS.preferences)} style={{ color: c, textDecoration: "underline" }}>
                  Email preferences
                </Link>
              </>
            )}
          </Text>
        </Column>
      </Row>
    </Section>
  );
}

export const EMAIL_COMPONENTS = { EHeader, ESection, EColumns, EHeading, EText, EButton, EImage, EDivider, ESpacer, EPost, EAuthor, ESocial, EFooter };

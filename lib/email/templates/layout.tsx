import type { CSSProperties, ReactNode } from "react";
import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "react-email";

import { site } from "@/lib/site";

/**
 * Shared frame for every Nord & Clay email. Colors mirror the design tokens
 * in app/globals.css; email clients need them as literal values. Inline
 * styles only: no web fonts or stylesheets survive every client.
 */
export const emailColors = {
  bg: "#f7f5f0",
  surface: "#ffffff",
  surfaceMuted: "#efece5",
  border: "#e2ded5",
  ink: "#161513",
  inkMuted: "#5e5a52",
  accent: "#b5532e",
  accentFg: "#ffffff",
} as const;

const fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";

export const emailText: CSSProperties = {
  fontSize: "15px",
  lineHeight: "24px",
  color: emailColors.ink,
  margin: "0 0 16px",
};
export const emailMuted: CSSProperties = {
  ...emailText,
  fontSize: "13px",
  lineHeight: "20px",
  color: emailColors.inkMuted,
};
export const emailHeading: CSSProperties = {
  fontFamily: serif,
  fontSize: "26px",
  lineHeight: "32px",
  fontWeight: 400,
  color: emailColors.ink,
  margin: "0 0 16px",
};
export const emailButton: CSSProperties = {
  display: "inline-block",
  backgroundColor: emailColors.ink,
  color: emailColors.surface,
  borderRadius: "8px",
  padding: "12px 20px",
  fontSize: "15px",
  fontWeight: 500,
  textDecoration: "none",
};

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: emailColors.bg, fontFamily, margin: 0, padding: "24px 0" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", padding: "0 16px" }}>
          <Text style={{ fontFamily: serif, fontSize: "22px", color: emailColors.ink, margin: "0 0 24px" }}>
            {site.name}
          </Text>
          <Section
            style={{
              backgroundColor: emailColors.surface,
              border: `1px solid ${emailColors.border}`,
              borderRadius: "12px",
              padding: "32px",
            }}
          >
            {children}
          </Section>
          <Hr style={{ borderColor: emailColors.border, margin: "24px 0 16px" }} />
          <Text style={emailMuted}>
            {site.name} is a fictional studio built as a portfolio project. Questions? Write to{" "}
            <Link href={`mailto:${site.email}`} style={{ color: emailColors.inkMuted }}>
              {site.email}
            </Link>
            .
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

import { describe, expect, it } from "vitest";

import { demoAdminIsReadOnly, isDemoEmail, isUndeliverableEmail } from "./demo";

describe("demo accounts", () => {
  it("recognises demo emails regardless of case and spacing", () => {
    expect(isDemoEmail(" Admin@Demo.com ")).toBe(true);
    expect(isDemoEmail("someone@demo.com")).toBe(false);
  });

  it("never mails demo accounts or reserved example domains", () => {
    expect(isUndeliverableEmail("customer@demo.com")).toBe(true);
    expect(isUndeliverableEmail("mika.santos@example.net")).toBe(true);
    expect(isUndeliverableEmail("mika@mail.example.org")).toBe(true);
    expect(isUndeliverableEmail("mika@gmail.com")).toBe(false);
    expect(isUndeliverableEmail("mika@notexample.com")).toBe(false);
  });
});

describe("demoAdminIsReadOnly", () => {
  it("is on for Vercel production by default", () => {
    expect(demoAdminIsReadOnly("production", undefined)).toBe(true);
  });

  it("is off for previews and local runs by default", () => {
    expect(demoAdminIsReadOnly("preview", undefined)).toBe(false);
    expect(demoAdminIsReadOnly(undefined, undefined)).toBe(false);
  });

  it("follows DEMO_READ_ONLY when it is set", () => {
    expect(demoAdminIsReadOnly("production", "false")).toBe(false);
    expect(demoAdminIsReadOnly(undefined, "true")).toBe(true);
  });
});

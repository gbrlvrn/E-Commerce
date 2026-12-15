import { describe, expect, it } from "vitest";

import {
  createInviteToken,
  hashInviteToken,
  inviteExpiry,
  inviteState,
  isInviteToken,
  roleChangeError,
} from "./rules";

describe("invite tokens", () => {
  it("are random, well-formed and stored only as a hash", () => {
    const first = createInviteToken();
    const second = createInviteToken();
    expect(first.token).not.toBe(second.token);
    expect(isInviteToken(first.token)).toBe(true);
    expect(first.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(first.tokenHash).not.toContain(first.token);
    expect(hashInviteToken(first.token)).toBe(first.tokenHash);
  });

  it("rejects malformed tokens before any lookup", () => {
    expect(isInviteToken("")).toBe(false);
    expect(isInviteToken("short")).toBe(false);
    expect(isInviteToken(`${"a".repeat(42)}=`)).toBe(false);
  });

  it("expire after seven days and report their state", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const expiresAt = inviteExpiry(now);
    expect(expiresAt.toISOString()).toBe("2026-12-08T00:00:00.000Z");
    const invite = { acceptedAt: null, revokedAt: null, expiresAt };
    expect(inviteState(invite, now)).toBe("pending");
    expect(inviteState(invite, expiresAt)).toBe("expired");
    expect(inviteState({ ...invite, revokedAt: now }, now)).toBe("revoked");
    expect(inviteState({ ...invite, acceptedAt: now, revokedAt: now }, now)).toBe("accepted");
  });
});

describe("roleChangeError", () => {
  const base = {
    actorId: "a",
    targetId: "b",
    currentRole: "ADMIN" as const,
    nextRole: "STAFF" as const,
    adminCount: 2,
  };

  it("allows demoting an admin while another admin remains", () => {
    expect(roleChangeError(base)).toBeNull();
  });

  it("keeps the last admin", () => {
    expect(roleChangeError({ ...base, adminCount: 1 })).toMatch(/at least one admin/);
    expect(roleChangeError({ ...base, adminCount: 1, nextRole: "CUSTOMER" })).toMatch(/at least one admin/);
    expect(roleChangeError({ ...base, adminCount: 1, nextRole: "ADMIN" })).toBeNull();
  });

  it("never lets someone change their own role", () => {
    expect(roleChangeError({ ...base, targetId: "a", adminCount: 5 })).toMatch(/your own role/);
  });

  it("only changes people on the team", () => {
    expect(roleChangeError({ ...base, currentRole: "CUSTOMER", nextRole: "STAFF" })).toMatch(
      /isn’t on the team/,
    );
  });
});

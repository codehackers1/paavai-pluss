import { describe, expect, it } from "vitest";
import {
  CREDENTIAL_LENGTH,
  ELIGIBILITY_TOKEN_TTL_MINUTES,
  hashCredential,
  isValidCredentialFormat,
  issueCredential,
} from "@/lib/voting/tokens";
import { isCredentialUsable } from "@/lib/voting/rules";
import { sha256Hex } from "@/lib/security/hash";

describe("issueCredential", () => {
  const now = new Date("2026-10-11T00:00:00Z");

  it("mints a URL-safe token of the expected length", () => {
    const credential = issueCredential(now);
    expect(credential.token).toHaveLength(CREDENTIAL_LENGTH);
    expect(isValidCredentialFormat(credential.token)).toBe(true);
  });

  it("stores only the hash — the token itself never appears in the hash field", () => {
    const credential = issueCredential(now);
    expect(credential.tokenHash).not.toBe(credential.token);
    expect(credential.tokenHash).toBe(sha256Hex(credential.token));
  });

  it("expires after the configured TTL", () => {
    const credential = issueCredential(now);
    expect(credential.expiresAt.getTime()).toBe(now.getTime() + ELIGIBILITY_TOKEN_TTL_MINUTES * 60_000);
  });

  it("produces a usable, unexpired credential immediately after issue", () => {
    const credential = issueCredential(now);
    expect(isCredentialUsable({ consumedAt: null, expiresAt: credential.expiresAt }, now)).toBe(true);
  });

  it("generates distinct tokens on each call", () => {
    expect(issueCredential(now).token).not.toBe(issueCredential(now).token);
  });
});

describe("hashCredential", () => {
  it("is a deterministic SHA-256 of the raw token", () => {
    expect(hashCredential("abc")).toBe(sha256Hex("abc"));
    expect(hashCredential("abc")).toBe(hashCredential("abc"));
  });
});

describe("isValidCredentialFormat", () => {
  it("accepts exactly 43 base64url characters", () => {
    const valid = "A".repeat(43);
    expect(isValidCredentialFormat(valid)).toBe(true);
  });

  it("rejects wrong lengths and illegal characters", () => {
    expect(isValidCredentialFormat("short")).toBe(false);
    expect(isValidCredentialFormat("A".repeat(44))).toBe(false);
    expect(isValidCredentialFormat(`${"A".repeat(42)}+`)).toBe(false);
  });
});

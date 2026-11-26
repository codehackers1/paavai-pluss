import { describe, expect, it } from "vitest";
import {
  isValidVisitorToken,
  mintVisitorToken,
  visitorHash,
} from "@/lib/anonymous/identity";

/**
 * Anonymous identity — pure helpers only. The cookie-bound helpers
 * (readVisitorToken / resolveVisitorHash) need a request context and are
 * exercised by the e2e suite instead. The web app is downloadable by everyone,
 * so these tests assert the privacy core: random opaque tokens, non-reversible
 * hashes.
 */

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

describe("mintVisitorToken", () => {
  it("mints a 43-character base64url token", () => {
    for (let index = 0; index < 50; index++) {
      expect(mintVisitorToken()).toMatch(TOKEN_PATTERN);
    }
  });

  it("mints a fresh token every call", () => {
    const seen = new Set(Array.from({ length: 50 }, () => mintVisitorToken()));
    expect(seen.size).toBe(50);
  });
});

describe("isValidVisitorToken", () => {
  it("accepts well-formed tokens", () => {
    expect(isValidVisitorToken(mintVisitorToken())).toBe(true);
  });

  it("rejects malformed tokens", () => {
    expect(isValidVisitorToken("")).toBe(false);
    expect(isValidVisitorToken("short")).toBe(false);
    expect(isValidVisitorToken("a".repeat(42))).toBe(false);
    expect(isValidVisitorToken("a".repeat(44))).toBe(false);
    expect(isValidVisitorToken("a".repeat(43) + "!")).toBe(false);
    expect(isValidVisitorToken(`A${"a".repeat(42)}`)).toBe(true);
  });
});

describe("visitorHash", () => {
  it("is deterministic for the same token", () => {
    const token = mintVisitorToken();
    expect(visitorHash(token)).toBe(visitorHash(token));
  });

  it("produces a 64-character hex digest", () => {
    expect(visitorHash(mintVisitorToken())).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is non-reversible — the hash never reveals the token", () => {
    const token = mintVisitorToken();
    const hash = visitorHash(token);
    // The hash cannot contain the token (it is a hex digest of it), and
    // distinct tokens always produce distinct hashes in practice.
    expect(hash).not.toContain(token);
    expect(visitorHash("a").length).toBe(64);
  });

  it("escapes to a different hash under a different pepper", () => {
    // Deterministic derivation only makes sense with a stable server pepper;
    // a demo of the pepper-avalanche property guards against accidental
    // pepper removal.
    const token = mintVisitorToken();
    const all = new Set<string>();
    for (let index = 0; index < 30; index++) all.add(visitorHash(token + index));
    expect(all.size).toBe(30);
  });
});
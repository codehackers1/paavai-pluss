import { describe, expect, it } from "vitest";
import {
  constantTimeEqual,
  dailyActorHash,
  hashIp,
  pepperedHash,
  randomToken,
  sha256Hex,
} from "@/lib/security/hash";

describe("sha256Hex", () => {
  it("matches the known SHA-256 of an empty string", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });

  it("is deterministic", () => {
    expect(sha256Hex("paavai")).toBe(sha256Hex("paavai"));
  });
});

describe("pepperedHash / hashIp", () => {
  it("is deterministic under a fixed pepper and distinct from a bare hash", () => {
    const value = "203.0.113.7";
    expect(pepperedHash(value)).toBe(pepperedHash(value));
    expect(pepperedHash(value)).not.toBe(sha256Hex(value));
  });

  it("returns null for missing IPs", () => {
    expect(hashIp(null)).toBeNull();
    expect(hashIp(undefined)).toBeNull();
    expect(hashIp("")).toBeNull();
  });

  it("hashes present IPs", () => {
    expect(hashIp("203.0.113.7")).toHaveLength(64);
  });
});

describe("dailyActorHash", () => {
  it("is stable for a given actor and day", () => {
    expect(dailyActorHash("user-1", "2026-10-11")).toBe(dailyActorHash("user-1", "2026-10-11"));
  });

  it("differs across days and actors (low-cardinality de-duplication key)", () => {
    expect(dailyActorHash("user-1", "2026-10-11")).not.toBe(dailyActorHash("user-1", "2026-10-12"));
    expect(dailyActorHash("user-1", "2026-10-11")).not.toBe(dailyActorHash("user-2", "2026-10-11"));
  });
});

describe("randomToken", () => {
  it("produces distinct URL-safe tokens", () => {
    const a = randomToken(32);
    const b = randomToken(32);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    // 32 random bytes base64url-encode to 43 characters.
    expect(a).toHaveLength(43);
  });
});

describe("constantTimeEqual", () => {
  it("compares equal strings as equal", () => {
    expect(constantTimeEqual("abcdef", "abcdef")).toBe(true);
  });

  it("returns false for different values or lengths", () => {
    expect(constantTimeEqual("abcdef", "abcdeg")).toBe(false);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  buildOtpauthUri,
  generateTotp,
  generateTotpSecret,
  verifyTotp,
} from "@/lib/security/totp";

// RFC 4226 Appendix D reference: ASCII secret "12345678901234567890", whose
// base32 encoding is the well-known value below. Counter 0 → 755224.
const RFC_SECRET_ASCII = "12345678901234567890";
const RFC_SECRET_BASE32 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("base32", () => {
  it("encodes the RFC reference secret", () => {
    expect(base32Encode(Buffer.from(RFC_SECRET_ASCII, "ascii"))).toBe(RFC_SECRET_BASE32);
  });

  it("round-trips arbitrary bytes", () => {
    const bytes = Buffer.from([0, 1, 2, 250, 251, 255, 42]);
    expect(base32Decode(base32Encode(bytes)).equals(bytes)).toBe(true);
  });

  it("throws on invalid characters", () => {
    expect(() => base32Decode("!!!!")).toThrow();
  });
});

describe("generateTotp", () => {
  it("matches the RFC 4226 HOTP vector for counter 0", () => {
    // at = 0ms → time step 0.
    expect(generateTotp(RFC_SECRET_BASE32, 0)).toBe("755224");
  });

  it("generates a 20-byte (160-bit) secret", () => {
    const secret = generateTotpSecret();
    expect(base32Decode(secret).length).toBe(20);
  });
});

describe("verifyTotp", () => {
  const at = 1_700_000_000_000; // fixed instant

  it("accepts the current code", () => {
    expect(verifyTotp(RFC_SECRET_BASE32, generateTotp(RFC_SECRET_BASE32, at), 0, at)).toBe(true);
  });

  it("rejects a wrong code", () => {
    expect(verifyTotp(RFC_SECRET_BASE32, "000000", 0, at)).toBe(false);
  });

  it("tolerates one adjacent time step when a window is allowed", () => {
    const nextStepCode = generateTotp(RFC_SECRET_BASE32, at + 30_000);
    expect(verifyTotp(RFC_SECRET_BASE32, nextStepCode, 1, at)).toBe(true);
  });

  it("rejects codes outside the window", () => {
    const farCode = generateTotp(RFC_SECRET_BASE32, at + 300_000);
    expect(verifyTotp(RFC_SECRET_BASE32, farCode, 1, at)).toBe(false);
  });

  it("rejects malformed tokens", () => {
    expect(verifyTotp(RFC_SECRET_BASE32, "abc", 0, at)).toBe(false);
    expect(verifyTotp(RFC_SECRET_BASE32, "", 0, at)).toBe(false);
  });
});

describe("buildOtpauthUri", () => {
  it("builds a valid otpauth URI with the standard parameters", () => {
    const uri = buildOtpauthUri(RFC_SECRET_BASE32, "admin@paavai.edu.in", "Paavai+");
    expect(uri.startsWith("otpauth://totp/")).toBe(true);
    expect(uri).toContain(`secret=${RFC_SECRET_BASE32}`);
    expect(uri).toContain("algorithm=SHA1");
    expect(uri).toContain("digits=6");
    expect(uri).toContain("period=30");
  });
});

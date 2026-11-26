import { describe, expect, it } from "vitest";
import {
  MIN_PASSWORD_LENGTH,
  checkPasswordPolicy,
  hashPassword,
  verifyPassword,
} from "@/lib/security/passwords";

describe("hashPassword / verifyPassword", () => {
  it("round-trips a correct password", async () => {
    const hash = await hashPassword("Correct-Horse-1!");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("Correct-Horse-1!", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("Correct-Horse-1!");
    expect(await verifyPassword("Wrong-Horse-2!", hash)).toBe(false);
  });

  it("produces a unique salt on every hash", async () => {
    const a = await hashPassword("Same-Password-1!");
    const b = await hashPassword("Same-Password-1!");
    expect(a).not.toBe(b);
  });

  it("returns false for malformed stored hashes", async () => {
    expect(await verifyPassword("whatever", "not-a-valid-format")).toBe(false);
    expect(await verifyPassword("whatever", "bcrypt$abc")).toBe(false);
  });
});

describe("checkPasswordPolicy", () => {
  it("accepts a policy-compliant password", () => {
    const result = checkPasswordPolicy("Correct-Horse-1!");
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it(`requires at least ${MIN_PASSWORD_LENGTH} characters`, () => {
    const result = checkPasswordPolicy("Ab1!short");
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes("at least"))).toBe(true);
  });

  it("requires lowercase, uppercase, a digit and a symbol", () => {
    expect(checkPasswordPolicy("UPPERCASE123!").valid).toBe(false);
    expect(checkPasswordPolicy("lowercase123!").valid).toBe(false);
    expect(checkPasswordPolicy("NoDigitsHere!").valid).toBe(false);
    expect(checkPasswordPolicy("NoSymbolsHere1").valid).toBe(false);
  });
});
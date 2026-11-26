import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  checkboxBoolean,
  fieldErrorsFromZod,
  firstFieldError,
  localDateTimeString,
  optionalInt,
  optionalTrimmedString,
  trimmedString,
} from "@/lib/validation/helpers";

describe("fieldErrorsFromZod", () => {
  it("maps issues to a field → messages record", () => {
    const schema = z.object({ email: z.email(), name: z.string().min(2) });
    const parsed = schema.safeParse({ email: "bad", name: "A" });
    expect(parsed.success).toBe(false);
    const errors = fieldErrorsFromZod(parsed.error!);
    expect(errors.email?.length).toBeGreaterThan(0);
    expect(errors.name?.length).toBeGreaterThan(0);
  });
});

describe("firstFieldError", () => {
  it("returns the first message for a field", () => {
    expect(firstFieldError({ email: ["one", "two"] }, "email")).toBe("one");
    expect(firstFieldError({}, "email")).toBeUndefined();
    expect(firstFieldError(undefined, "email")).toBeUndefined();
  });
});

describe("checkboxBoolean", () => {
  it("treats HTML checkbox values as booleans", () => {
    expect(checkboxBoolean.parse("on")).toBe(true);
    expect(checkboxBoolean.parse("true")).toBe(true);
    expect(checkboxBoolean.parse(true)).toBe(true);
    expect(checkboxBoolean.parse("1")).toBe(true);
    expect(checkboxBoolean.parse(undefined)).toBe(false);
    expect(checkboxBoolean.parse("off")).toBe(false);
  });
});

describe("optionalInt", () => {
  const schema = optionalInt(1, 10);

  it("parses numeric strings", () => {
    expect(schema.parse("5")).toBe(5);
  });

  it("treats empty/absent values as undefined", () => {
    expect(schema.parse("")).toBeUndefined();
    expect(schema.parse(undefined)).toBeUndefined();
    expect(schema.parse(null)).toBeUndefined();
  });

  it("enforces bounds", () => {
    expect(schema.safeParse("0").success).toBe(false);
    expect(schema.safeParse("11").success).toBe(false);
  });
});

describe("localDateTimeString", () => {
  it("accepts datetime-local values", () => {
    expect(localDateTimeString.safeParse("2026-10-11T14:30").success).toBe(true);
    expect(localDateTimeString.safeParse("2026-10-11T14:30:00").success).toBe(true);
  });

  it("rejects other formats", () => {
    expect(localDateTimeString.safeParse("11/10/2026 14:30").success).toBe(false);
  });
});

describe("trimmedString", () => {
  it("trims and enforces length", () => {
    const schema = trimmedString(2, 5, "Code");
    expect(schema.parse("  ab  ")).toBe("ab");
    expect(schema.safeParse("a").success).toBe(false);
    expect(schema.safeParse("abcdef").success).toBe(false);
  });
});

describe("optionalTrimmedString", () => {
  it("collapses empty strings to undefined", () => {
    const schema = optionalTrimmedString(5);
    expect(schema.parse("")).toBeUndefined();
    expect(schema.parse("hi")).toBe("hi");
  });
});

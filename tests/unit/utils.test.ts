import { describe, expect, it } from "vitest";
import {
  firstParam,
  formatNumber,
  formatPercent,
  pluralise,
  slugify,
  truncate,
  uniqueSlug,
} from "@/lib/utils";

describe("slugify", () => {
  it("produces a URL-safe slug", () => {
    expect(slugify("Paavai+ Annual Tech Symposium!")).toBe("paavai-annual-tech-symposium");
  });

  it("strips accents", () => {
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
  });

  it("never leaves leading or trailing dashes", () => {
    expect(slugify("  --Hello--  ")).toBe("hello");
  });

  it("caps length at 80 characters", () => {
    expect(slugify("a".repeat(200)).length).toBe(80);
  });

  it("returns an empty string for non-alphanumeric input", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("uniqueSlug", () => {
  it("appends a short random suffix", () => {
    const slug = uniqueSlug("Annual Day");
    expect(slug).toMatch(/^annual-day-[a-z0-9]{5}$/);
  });

  it("falls back to a base when the slug is empty", () => {
    expect(uniqueSlug("!!!")).toMatch(/^item-[a-z0-9]{5}$/);
  });
});

describe("truncate", () => {
  it("leaves short strings untouched", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("truncates on a word boundary with an ellipsis", () => {
    expect(truncate("the quick brown fox", 12)).toBe("the quick…");
  });

  it("hard-cuts when there is no space", () => {
    expect(truncate("abcdefghij", 4)).toBe("abcd…");
  });
});

describe("formatNumber / formatPercent", () => {
  it("formats numbers with Indian grouping", () => {
    expect(formatNumber(1234567)).toBe("12,34,567");
  });

  it("formats a ratio as a percentage", () => {
    expect(formatPercent(0.256, 1)).toBe("25.6%");
    expect(formatPercent(0.5)).toBe("50.0%");
  });
});

describe("pluralise", () => {
  it("uses singular for one and plural otherwise", () => {
    expect(pluralise(1, "event")).toBe("event");
    expect(pluralise(2, "event")).toBe("events");
    expect(pluralise(0, "event")).toBe("events");
  });

  it("accepts an explicit plural", () => {
    expect(pluralise(2, "entry", "entries")).toBe("entries");
  });
});

describe("firstParam", () => {
  it("returns the first of an array and passes through strings", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam("a")).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });
});

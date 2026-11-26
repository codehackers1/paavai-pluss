import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";

describe("parseCsv", () => {
  it("parses simple rows and fields", () => {
    expect(parseCsv("a,b,c\nd,e,f")).toEqual([
      ["a", "b", "c"],
      ["d", "e", "f"],
    ]);
  });

  it("handles quoted fields containing commas", () => {
    expect(parseCsv('name,note\n"Smith, John","likes, commas"')).toEqual([
      ["name", "note"],
      ["Smith, John", "likes, commas"],
    ]);
  });

  it("handles escaped double quotes", () => {
    expect(parseCsv('a\n"He said ""hi"""')).toEqual([["a"], ['He said "hi"']]);
  });

  it("supports CRLF line endings", () => {
    expect(parseCsv("a,b\r\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("strips a UTF-8 BOM", () => {
    expect(parseCsv("\uFEFFa,b")).toEqual([["a", "b"]]);
  });

  it("drops trailing blank lines", () => {
    expect(parseCsv("a,b\n\n\n")).toEqual([["a", "b"]]);
  });

  it("preserves empty trailing fields", () => {
    expect(parseCsv("a,,")).toEqual([["a", "", ""]]);
  });
});

describe("toCsv", () => {
  it("serialises with CRLF line endings", () => {
    expect(toCsv([["a", "b"], ["c", "d"]])).toBe("a,b\r\nc,d");
  });

  it("quotes fields containing commas or quotes", () => {
    expect(toCsv([["Smith, John", 'a "quote"']])).toBe('"Smith, John","a ""quote"""');
  });

  it("neutralises spreadsheet formula injection", () => {
    expect(toCsv([["=SUM(A1:A2)"]])).toBe("'=SUM(A1:A2)");
    expect(toCsv([["+1"]])).toBe("'+1");
    expect(toCsv([["@cmd"]])).toBe("'@cmd");
    expect(toCsv([["-2"]])).toBe("'-2");
  });

  it("renders null and undefined as empty fields", () => {
    expect(toCsv([[null, undefined, 0, false]])).toBe(",,0,false");
  });

  it("round-trips through parseCsv", () => {
    const rows = [
      ["rollNumber", "email", "fullName"],
      ["CSE-001", "a@x.edu", "Smith, John"],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

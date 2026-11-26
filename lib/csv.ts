/**
 * Dependency-free CSV utilities.
 *
 * `parseCsv` implements the common subset of RFC 4180: comma-separated fields,
 * double-quoted fields, escaped quotes (`""`), and both CRLF and LF line
 * endings. `toCsv` produces a spreadsheet-safe document and neutralises the
 * formula-injection risk by prefixing dangerous leading characters.
 *
 * Both functions are pure and are covered by the unit test suite.
 */

export function parseCsv(input: string): string[][] {
  // Strip a UTF-8 BOM if present.
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let index = 0;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  while (index < text.length) {
    const char = text[index];

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ",") {
      endField();
      index += 1;
      continue;
    }
    if (char === "\r") {
      if (text[index + 1] === "\n") index += 1;
      endRow();
      index += 1;
      continue;
    }
    if (char === "\n") {
      endRow();
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }

  // Flush the final buffered field/row (unless the input ended in a newline).
  if (field.length > 0 || row.length > 0) endRow();

  // Drop rows that are entirely empty (e.g. a trailing blank line).
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
}

export type CsvValue = string | number | boolean | null | undefined;

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function encodeCell(value: CsvValue): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection.
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Serialise a matrix of values into a CSV document (CRLF line endings). */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<CsvValue>>): string {
  return rows.map((row) => row.map(encodeCell).join(",")).join("\r\n");
}

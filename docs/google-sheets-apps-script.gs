/**
 * Paavai+ → Google Sheets Web App
 * ---------------------------------------------------------------------------
 * Paste this whole file into the Apps Script editor attached to your Google
 * Sheet (Extensions → Apps Script), then deploy it as a Web App.
 *
 * Script properties (Project Settings → Script properties):
 *   SHEETS_SHARED_SECRET  optional. When set, it must equal
 *                         GOOGLE_SHEETS_SHARED_SECRET in the site's .env.
 *   SPREADSHEET_ID        only needed for a standalone (not sheet-bound)
 *                         script. The ID is in the sheet URL.
 *
 * Deploy:
 *   Deploy → New deployment → Web app
 *     Execute as:      Me
 *     Who has access:  Anyone            ← required (not "Anyone with Google")
 *   Copy the /exec URL into GOOGLE_SHEETS_WEBHOOK_URL.
 *
 * Contract:
 *   { action: "ping" }
 *   { action: "upsert", sheet, key, row }
 *   { action: "append", sheet, row }
 *   { action: "batch",  sheet, rows: [ { _key, ... } ] }
 * All responses are JSON: { ok, updated, appended } or { ok:false, error }.
 */

var MAX_ROWS_PER_REQUEST = 500;
var SYNCED_AT_HEADER = "_syncedAt";
var KEY_HEADER = "_key";

function doGet() {
  return json({
    ok: true,
    service: "paavai-sheets",
    message: "Paavai+ Google Sheets endpoint is live.",
    time: new Date().toISOString(),
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: "Empty request body." });
    }

    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (error) {
      return json({ ok: false, error: "Body must be JSON." });
    }

    var expected = PropertiesService.getScriptProperties().getProperty("SHEETS_SHARED_SECRET");
    if (expected && String(body.secret || "") !== expected) {
      return json({ ok: false, error: "Unauthorized: bad shared secret." });
    }

    var action = String(body.action || "upsert").toLowerCase();
    if (action === "ping") {
      return json({
        ok: true,
        action: "ping",
        spreadsheet: spreadsheet().getName(),
        time: new Date().toISOString(),
      });
    }

    if (action !== "upsert" && action !== "append" && action !== "batch") {
      return json({ ok: false, error: "Unsupported action: " + action });
    }

    var sheetName = sanitiseSheetName(body.sheet);
    var rows =
      action === "batch"
        ? Array.isArray(body.rows)
          ? body.rows
          : []
        : body.row && typeof body.row === "object"
          ? [body.row]
          : [];

    if (!rows.length) {
      return json({ ok: false, error: "No row data supplied." });
    }
    if (rows.length > MAX_ROWS_PER_REQUEST) {
      return json({
        ok: false,
        error: "Too many rows in one request (max " + MAX_ROWS_PER_REQUEST + ").",
      });
    }

    // Serialise writes so two requests cannot append the same key.
    lock.waitLock(30000);

    var sheet = getOrCreateSheet(sheetName);
    if (action === "append") {
      rows = rows.map(function (row, index) {
        if (!row[KEY_HEADER]) {
          row = Object.assign({}, row);
          row[KEY_HEADER] = "MANUAL:" + Date.now() + ":" + index;
        }
        return row;
      });
    }

    var requiredKeys = [];
    rows.forEach(function (row) {
      Object.keys(row).forEach(function (key) {
        if (key !== SYNCED_AT_HEADER && requiredKeys.indexOf(key) === -1) {
          requiredKeys.push(key);
        }
      });
    });
    if (requiredKeys.indexOf(KEY_HEADER) === -1) requiredKeys.unshift(KEY_HEADER);
    requiredKeys.push(SYNCED_AT_HEADER);

    var headers = ensureHeaders(sheet, requiredKeys);
    var keyColumn = headers.indexOf(KEY_HEADER);

    if (keyColumn === -1) {
      return json({ ok: false, error: "Internal error: key column missing." });
    }

    var lastRow = sheet.getLastRow();
    var existingKeys = [];
    if (lastRow > 1) {
      existingKeys = sheet
        .getRange(2, keyColumn + 1, lastRow - 1, 1)
        .getValues()
        .map(function (cell) {
          return String(cell[0] || "");
        });
    }
    var indexByKey = {};
    existingKeys.forEach(function (key, index) {
      if (key) indexByKey[key] = index + 2; // sheet row number
    });

    var updated = 0;
    var appended = 0;
    var now = new Date().toISOString();
    var appendRows = [];

    rows.forEach(function (rawRow) {
      var row = Object.assign({}, rawRow);
      row[SYNCED_AT_HEADER] = now;
      var key = String(row[KEY_HEADER] || "");

      if (key && indexByKey[key]) {
        var rowNumber = indexByKey[key];
        headers.forEach(function (header, columnIndex) {
          if (columnIndex === 0) return;
          if (!(header in row)) return;
          sheet
            .getRange(rowNumber, columnIndex + 1)
            .setValue(safeValue(row[header]));
        });
        updated += 1;
        return;
      }

      var values = headers.map(function (header) {
        return header in row ? safeValue(row[header]) : "";
      });
      appendRows.push(values);
      appended += 1;
      if (key) indexByKey[key] = lastRow + appendRows.length;
    });

    if (appendRows.length) {
      sheet
        .getRange(lastRow + 1, 1, appendRows.length, headers.length)
        .setValues(appendRows);
    }

    SpreadsheetApp.flush();
    return json({
      ok: true,
      action: action,
      sheet: sheet.getName(),
      updated: updated,
      appended: appended,
      rows: headers.length,
      columns: headers.length,
    });
  } catch (error) {
    return json({ ok: false, error: String(error && error.message ? error.message : error) });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {
      // Lock was never acquired or already released.
    }
  }
}

function spreadsheet() {
  var id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error(
      "No spreadsheet: bind this script to a sheet or set the SPREADSHEET_ID script property.",
    );
  }
  return active;
}

function sanitiseSheetName(raw) {
  var name = String(raw || "").trim();
  if (!/^[A-Za-z0-9 _-]{1,60}$/.test(name)) {
    throw new Error("Invalid sheet name. Use letters, numbers, spaces, _ or -.");
  }
  return name;
}

function getOrCreateSheet(name) {
  var book = spreadsheet();
  var sheet = book.getSheetByName(name);
  if (!sheet) {
    sheet = book.insertSheet(name);
  }
  return sheet;
}

function ensureHeaders(sheet, requiredKeys) {
  var lastColumn = Math.max(sheet.getLastColumn(), 1);
  var headers =
    sheet.getLastRow() > 0
      ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (value) {
          return String(value || "");
        })
      : [];

  if (!headers.length || headers.every(function (header) { return !header; })) {
    sheet.getRange(1, 1, 1, requiredKeys.length).setValues([requiredKeys]);
    sheet.setFrozenRows(1);
    return requiredKeys;
  }

  // Drop trailing blank headers.
  while (headers.length && !headers[headers.length - 1]) headers.pop();

  var added = requiredKeys.filter(function (key) {
    return headers.indexOf(key) === -1;
  });
  if (added.length) {
    sheet
      .getRange(1, headers.length + 1, 1, added.length)
      .setValues([added]);
    headers = headers.concat(added);
    sheet.setFrozenRows(1);
  }

  return headers;
}

/** Prevent spreadsheet formula injection while keeping numbers numeric. */
function safeValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  var text = String(value);
  if (/^[=+\-@]/.test(text)) return "'" + text;
  return text;
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

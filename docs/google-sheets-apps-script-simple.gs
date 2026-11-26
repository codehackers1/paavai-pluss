/**
 * Paavai+ → Google Sheets (short, simple version)
 *
 * Use this if your current script only writes date/time rows. It understands
 * the website's JSON: ping, upsert, append and batch. It creates one tab per
 * entity and updates existing rows by _key instead of duplicating them.
 *
 * Install:
 * 1. Sheet → Extensions → Apps Script
 * 2. Replace Code.gs with this whole file
 * 3. Project Settings → Script properties → Add:
 *      SHEETS_SHARED_SECRET = REPLACE_WITH_YOUR_SHEETS_SHARED_SECRET
 *    (SPREADSHEET_ID is only needed if the script is NOT bound to the sheet)
 * 4. Deploy → Manage deployments → Edit → Version: New version → Deploy
 *    Execute as: Me   |   Who has access: Anyone
 * 5. Keep the same /exec URL. If it changes, send it to me.
 */

function doGet() {
  return json({ ok: true, success: true, service: 'paavai-sheets' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, success: false, error: 'Empty body' });
    }

    var body = JSON.parse(e.postData.contents);
    var expected = PropertiesService.getScriptProperties().getProperty('SHEETS_SHARED_SECRET') || '';
    if (expected && String(body.secret || '') !== expected) {
      return json({ ok: false, success: false, error: 'Unauthorized' });
    }

    if (body.action === 'ping') {
      return json({ ok: true, success: true, service: 'paavai-sheets' });
    }

    var rows = body.rows || (body.row ? [body.row] : []);
    if (!rows.length) {
      return json({ ok: false, success: false, error: 'No rows supplied' });
    }

    var name = String(body.sheet || 'Data').trim();
    if (!/^[A-Za-z0-9 _-]{1,60}$/.test(name)) {
      return json({ ok: false, success: false, error: 'Invalid sheet name' });
    }

    var book = spreadsheet();
    var sh = book.getSheetByName(name) || book.insertSheet(name);

    // Build headers from every row, keeping _key first.
    var headers = ['_key'];
    rows.forEach(function (row) {
      Object.keys(row).forEach(function (key) {
        if (headers.indexOf(key) === -1) headers.push(key);
      });
    });

    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
    }

    var last = Math.max(sh.getLastRow(), 1);
    var existing = {};
    if (last > 1) {
      var keys = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < keys.length; i++) {
        if (keys[i][0]) existing[String(keys[i][0])] = i + 2;
      }
    }

    var appended = 0;
    var updated = 0;
    var newRows = [];

    rows.forEach(function (row) {
      var key = String(row._key || '');
      if (key && existing[key]) {
        var rowNumber = existing[key];
        headers.forEach(function (header, index) {
          if (header === '_key' || row[header] === undefined) return;
          sh.getRange(rowNumber, index + 1).setValue(safe(row[header]));
        });
        updated++;
      } else {
        newRows.push(headers.map(function (header) {
          return row[header] === undefined ? '' : safe(row[header]);
        }));
        appended++;
      }
    });

    if (newRows.length) {
      sh.getRange(last + 1, 1, newRows.length, headers.length).setValues(newRows);
    }
    SpreadsheetApp.flush();

    return json({
      ok: true,
      success: true,
      sheet: name,
      appended: appended,
      updated: updated
    });
  } catch (error) {
    return json({
      ok: false,
      success: false,
      error: String(error && error.message ? error.message : error)
    });
  }
}

function spreadsheet() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('No spreadsheet: bind the script or set SPREADSHEET_ID');
  return active;
}

function safe(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  var text = String(value);
  if (/^[=+\-@]/.test(text)) return "'" + text;
  return text;
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

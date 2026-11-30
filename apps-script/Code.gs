/*
  "I've been here" counter for the memory map.

  Setup (one time):
  1. In Google Sheets, make a new spreadsheet. The first sheet can be named anything.
     (The script creates a sheet called "visits" the first time it runs.)
  2. Extensions > Apps Script. Delete the sample code and paste this file.
  3. Deploy > New deployment > type "Web app".
       Execute as: Me
       Who has access: Anyone
  4. Copy the Web app URL and paste it into script.js as STAMP_API_URL.

  The sheet stores only a place id and a count. No names, no browser data.
*/

const SHEET_NAME = "visits";

// GET: return all counts as JSON, e.g. {"argo": 3, "stadium": 7}
// With ?callback=name, return the same data wrapped in name(...) so a web page can read it
// with a <script> tag (JSONP). This avoids the browser's cross-site limit.
function doGet(e) {
  const sheet = getSheet_();
  const rows = sheet.getDataRange().getValues();
  const counts = {};
  for (let i = 1; i < rows.length; i++) {
    counts[rows[i][0]] = Number(rows[i][1]) || 0;
  }

  const callback = e && e.parameter ? e.parameter.callback : "";
  if (callback && /^[A-Za-z_][A-Za-z0-9_]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + JSON.stringify(counts) + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(counts);
}

// POST: add one visit to a place. The body is JSON text: {"id": "stadium"}
function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const id = String(data.id || "");
  if (!id) return json_({ ok: false, error: "missing id" });

  // A lock stops two visits at the same time from overwriting each other.
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        sheet.getRange(i + 1, 2).setValue((Number(rows[i][1]) || 0) + 1);
        return json_({ ok: true });
      }
    }
    sheet.appendRow([id, 1]);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Returns the "visits" sheet, and creates it with a header row if it does not exist.
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["id", "count"]);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Google Sheet > Extensions > Apps Script. Paste this, then Deploy > New deployment >
// Web app (Execute as: Me, Who has access: Anyone). Put the URL in SHEET_URL in script.js.
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var name = data.type === "apply-form" ? "Applications" : "Messages";
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(name) || book.insertSheet(name);
  var keys = Object.keys(data.fields);
  if (sheet.getLastRow() === 0) sheet.appendRow(["Submitted"].concat(keys));
  sheet.appendRow([new Date()].concat(keys.map(function (k) {
    var v = String(data.fields[k]);
    return /^[=+\-@]/.test(v) ? "'" + v : v; // stop typed text running as a formula
  })));
  lock.releaseLock();
  return ContentService.createTextOutput("ok");
}

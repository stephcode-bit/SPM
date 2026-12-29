// Emails each website entry and saves it to this Google Sheet.
var MAIL_TO = "serviceprojectmanagers@gmail.com";

// Run this once from the editor to grant permission and check that email arrives.
function testEmail() {
  SpreadsheetApp.getActiveSpreadsheet();
  MailApp.sendEmail(MAIL_TO, "SPMP website test", "Email from your Google script is working.");
}

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var keys = Object.keys(data.fields);
  var emailed = false;

  try {
    MailApp.sendEmail({
      to: MAIL_TO,
      replyTo: data.fields.email,
      subject: data.subject,
      body: keys.map(function (k) { return k + ":\n" + data.fields[k]; }).join("\n\n")
    });
    emailed = true;
  } catch (err) {
    console.error(err);
  }

  try {
    var name = data.type === "apply-form" ? "Applications" : "Messages";
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(name) || book.insertSheet(name);
    if (sheet.getLastRow() === 0) sheet.appendRow(["Submitted"].concat(keys));
    sheet.appendRow([new Date()].concat(keys.map(function (k) {
      var v = String(data.fields[k]);
      return /^[=+\-@]/.test(v) ? "'" + v : v; // stop typed text running as a formula
    })));
    lock.releaseLock();
  } catch (err) {
    console.error(err);
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: emailed }))
    .setMimeType(ContentService.MimeType.JSON);
}

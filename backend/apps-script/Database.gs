function getDatabase_() {
  return SpreadsheetApp.openById(BP_CONFIG.SPREADSHEET_ID);
}

function setupBackend() {
  const ss = getDatabase_();
  ensureSheet_(ss, BP_CONFIG.SHEETS.REQUESTS, BP_CONFIG.REQUEST_HEADERS);
  const newsletterSheet = ensureSheet_(ss, BP_CONFIG.SHEETS.NEWSLETTER, BP_CONFIG.NEWSLETTER_HEADERS);
  ensureHeaders_(newsletterSheet, BP_CONFIG.NEWSLETTER_HEADERS);
  ensureSheet_(ss, BP_CONFIG.SHEETS.SETTINGS, ['Instelling', 'Waarde']);
  ensureSheet_(ss, BP_CONFIG.SHEETS.LOG, BP_CONFIG.LOG_HEADERS);

  const settings = ss.getSheetByName(BP_CONFIG.SHEETS.SETTINGS);
  if (settings.getLastRow() === 1) {
    settings.appendRow(['Backendversie', BP_CONFIG.VERSION]);
    settings.appendRow(['Admin e-mail', BP_CONFIG.ADMIN_EMAIL]);
    settings.appendRow(['Extra admin e-mail', BP_CONFIG.ADMIN_EMAILS.join(', ')]);
  }
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('BP_UNSUBSCRIBE_SECRET')) {
    properties.setProperty('BP_UNSUBSCRIBE_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  logEvent_('SETUP', 'OK', 'Backendtabbladen gecontroleerd; uitschrijfsleutel aanwezig.');
  return 'Backend is klaar voor de eerste test.';
}

function ensureHeaders_(sheet, headers) {
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  headers.forEach(function(header) {
    if (existing.indexOf(header) === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(header);
      existing.push(header);
    }
  });
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function logEvent_(type, result, details) {
  try {
    const ss = getDatabase_();
    const sheet = ensureSheet_(ss, BP_CONFIG.SHEETS.LOG, BP_CONFIG.LOG_HEADERS);
    sheet.appendRow([new Date(), type, result, String(details || '').slice(0, 500)]);
  } catch (err) {
    console.error('Logging failed: ' + err.message);
  }
}

function getDatabase_() {
  return SpreadsheetApp.openById(BP_CONFIG.SPREADSHEET_ID);
}

function setupBackend() {
  const ss = getDatabase_();
  ensureSheet_(ss, BP_CONFIG.SHEETS.REQUESTS, BP_CONFIG.REQUEST_HEADERS);
  ensureSheet_(ss, BP_CONFIG.SHEETS.NEWSLETTER, BP_CONFIG.NEWSLETTER_HEADERS);
  ensureSheet_(ss, BP_CONFIG.SHEETS.SETTINGS, ['Instelling', 'Waarde']);
  ensureSheet_(ss, BP_CONFIG.SHEETS.LOG, BP_CONFIG.LOG_HEADERS);

  const settings = ss.getSheetByName(BP_CONFIG.SHEETS.SETTINGS);
  upsertSetting_(settings, 'Backendversie', BP_CONFIG.VERSION);
  upsertSetting_(settings, 'Admin e-mail', BP_CONFIG.ADMIN_EMAIL);
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('BP_UNSUBSCRIBE_SECRET')) {
    properties.setProperty('BP_UNSUBSCRIBE_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  logEvent_('SETUP', 'OK', 'Backendtabbladen gecontroleerd; uitschrijfsleutel aanwezig.');
  return 'Backend is klaar voor de eerste test.';
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const actual = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
    const matches = headers.every((header, index) => actual[index] === header);
    if (!matches) {
      throw new Error('De kolomkoppen van tabblad "' + name + '" komen niet overeen. Pas ze niet automatisch aan om bestaande gegevens te beschermen.');
    }
  }
  sheet.setFrozenRows(1);
  return sheet;
}

function upsertSetting_(sheet, key, value) {
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const keys = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i][0] === key) {
        sheet.getRange(i + 2, 2).setValue(value);
        return;
      }
    }
  }
  sheet.appendRow([key, value]);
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
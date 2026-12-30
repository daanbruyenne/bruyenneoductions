/**
 * Bruyenne Productions — driemaandelijkse nieuwsbriefautomatisering.
 * Script Properties vereist: GEMINI_API_KEY en NEWSLETTER_ADMIN_KEY.
 * Eenmalig uitvoeren in Apps Script: setupNewsletterAutomation().
 */
const BP_NEWSLETTER_AUTOMATION = Object.freeze({
  DRAFT_SHEET: 'Nieuwsbrieven',
  HEADERS: ['Aangemaakt op', 'Updates', 'Nieuwsbrief', 'Status', 'Verzonden op', 'Goedkeuren'],
  MODEL: 'gemini-3.5-flash-lite'
});

function setupNewsletterAutomation() {
  const ss = getDatabase_();
  let sheet = ss.getSheetByName(BP_NEWSLETTER_AUTOMATION.DRAFT_SHEET);
  if (!sheet) sheet = ss.insertSheet(BP_NEWSLETTER_AUTOMATION.DRAFT_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, BP_NEWSLETTER_AUTOMATION.HEADERS.length)
      .setValues([BP_NEWSLETTER_AUTOMATION.HEADERS]);
    sheet.setFrozenRows(1);
  } else {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    BP_NEWSLETTER_AUTOMATION.HEADERS.forEach(function(name) {
      if (headers.indexOf(name) === -1) {
        sheet.getRange(1, sheet.getLastColumn() + 1).setValue(name);
        headers.push(name);
      }
    });
  }

  // Maak de kolom Goedkeuren aanklikbaar zonder bestaande waarden te overschrijven.
  const approvalCol = BP_NEWSLETTER_AUTOMATION.HEADERS.indexOf('Goedkeuren') + 1;
  if (sheet.getMaxRows() > 1) {
    const checkboxRule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange(2, approvalCol, sheet.getMaxRows() - 1, 1).setDataValidation(checkboxRule);
  }

  const handlers = ['sendQuarterlyNewsletterReminder', 'handleNewsletterDraftEdit_'];
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (handlers.indexOf(trigger.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('sendQuarterlyNewsletterReminder').timeBased().everyDays(1).atHour(18).create();
  ScriptApp.newTrigger('handleNewsletterDraftEdit_').forSpreadsheet(ss).onEdit().create();
  logEvent_('NEWSLETTER_SETUP', 'OK', 'Kwartaalherinnering en goedkeuringscontrole ingesteld.');
  return 'Nieuwsbriefautomatisering ingesteld.';
}

/** Herinnert beide beheerders op de laatste dag van maart, juni, september en december. */
function sendQuarterlyNewsletterReminder() {
  const now = new Date();
  const tz = Session.getScriptTimeZone();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = Number(Utilities.formatDate(now, tz, 'M'));
  const tomorrowMonth = Number(Utilities.formatDate(tomorrow, tz, 'M'));
  if (month !== tomorrowMonth || [3, 6, 9, 12].indexOf(month) === -1) return;

  const key = Utilities.formatDate(now, tz, 'yyyy') + '-Q' + Math.ceil(month / 3);
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('BP_NEWSLETTER_REMINDER_SENT') === key) return;
  const recipients = BP_CONFIG.ADMIN_EMAILS.join(',');
  if (!recipients) throw new Error('Geen nieuwsbriefbeheerders ingesteld.');

  MailApp.sendEmail({
    to: recipients,
    subject: '[Bruyenne Productions] Tijd voor de kwartaalnieuwsbrief',
    body: [
      'Dag,', '',
      'Het is tijd om de kwartaalnieuwsbrief van Bruyenne Productions voor te bereiden.',
      'Verzamel de belangrijkste updates van Bruyenne Productions, BL-Studios, Stage Creations en Loopmans & Co.',
      'Voeg ze daarna toe in het nieuwsbriefbeheer om een concept te laten schrijven.',
      '',
      'De nieuwsbrief wordt pas verzonden na controle en goedkeuring.',
      '',
      'Bruyenne Productions'
    ].join('\n'),
    name: 'Bruyenne Productions'
  });
  props.setProperty('BP_NEWSLETTER_REMINDER_SENT', key);
  logEvent_('NEWSLETTER_REMINDER', 'OK', key + ' — ' + recipients);
}

function generateBPNewsletter_(updates) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) throw new Error('Gemini API-key ontbreekt in Script Properties.');
  updates = String(updates || '').trim();
  if (!updates) throw new Error('Vul eerst de updates van het afgelopen kwartaal in.');

  const prompt = [
    'Je bent de nieuwsbriefschrijver van Bruyenne Productions, een onafhankelijk creatief huis.',
    'Schrijf een inhoudelijke kwartaalnieuwsbrief in natuurlijk, helder en menselijk Nederlands.',
    'Verwerk relevante updates over Bruyenne Productions, BL-Studios, Stage Creations en Loopmans & Co.',
    'Schrijf warm en toegankelijk, zonder overdreven commerciële taal of typische AI-openingen.',
    'Gebruik tussenkopjes als dat logisch is. Houd de lengte in verhouding tot de hoeveelheid nieuws.',
    'Gebruik uitsluitend de feiten uit de updates. Verzin geen projecten, resultaten, data, citaten of plannen.',
    'Maak duidelijk onderscheid tussen wat al gebeurd is en wat enkel gepland staat. Laat onduidelijkheden weg.',
    'Bij weinig nieuws: schrijf korter in plaats van de tekst kunstmatig te verlengen.',
    '', 'KWARTAALUPDATES:', updates,
    '', 'Geef uitsluitend de volledige nieuwsbrieftekst terug en eindig met:',
    'Groetjes,', 'Het team van Bruyenne Productions'
  ].join('\n');

  const response = UrlFetchApp.fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + BP_NEWSLETTER_AUTOMATION.MODEL + ':generateContent',
    {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': apiKey },
      payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      muteHttpExceptions: true
    }
  );
  const status = response.getResponseCode();
  const body = response.getContentText();
  if (status !== 200) throw new Error('Gemini-fout (' + status + '): ' + body.slice(0, 1000));
  const result = JSON.parse(body);
  const text = result && result.candidates && result.candidates[0] &&
    result.candidates[0].content && result.candidates[0].content.parts &&
    result.candidates[0].content.parts[0] && result.candidates[0].content.parts[0].text;
  if (!text) throw new Error('Gemini heeft geen nieuwsbrieftekst teruggestuurd.');
  return String(text).trim();
}

function adminAuthenticateNewsletter(key) {
  return verifyBPNewsletterAdmin_(key);
}

function verifyBPNewsletterAdmin_(key) {
  const saved = PropertiesService.getScriptProperties().getProperty('NEWSLETTER_ADMIN_KEY');
  return !!saved && !!key && String(saved) === String(key);
}

function adminGenerateBPNewsletter(key, updates) {
  if (!verifyBPNewsletterAdmin_(key)) throw new Error('Geen toegang tot het nieuwsbriefbeheer.');
  return generateBPNewsletter_(updates);
}

function adminSaveBPNewsletterDraft(key, updates, newsletter) {
  if (!verifyBPNewsletterAdmin_(key)) throw new Error('Geen toegang tot het nieuwsbriefbeheer.');
  updates = String(updates || '').trim();
  newsletter = String(newsletter || '').trim();
  if (!updates || !newsletter) throw new Error('Updates of nieuwsbrieftekst ontbreken.');
  const sheet = getDatabase_().getSheetByName(BP_NEWSLETTER_AUTOMATION.DRAFT_SHEET);
  if (!sheet) throw new Error('Voer eerst setupNewsletterAutomation() uit.');
  const nextRow = getNextNewsletterDraftRow_(sheet);
  sheet.getRange(nextRow, 1, 1, 6)
    .setValues([[new Date(), updates, newsletter, 'Ter goedkeuring', '', false]]);
  logEvent_('NEWSLETTER_DRAFT', 'OK', 'Kwartaalconcept opgeslagen.');
  return { status: 'success', message: 'Nieuwsbriefconcept opgeslagen ter goedkeuring.' };
}

/**
 * Zoekt de eerste lege rij op basis van echte inhoud in kolommen A:E.
 * Checkbox-validatie in kolom F telt zo niet mee als gebruikte rij.
 */
function getNextNewsletterDraftRow_(sheet) {
  const maxRows = sheet.getMaxRows();
  if (maxRows < 2) sheet.insertRowsAfter(1, 1);
  const rowCount = sheet.getMaxRows() - 1;
  const values = sheet.getRange(2, 1, rowCount, 5).getDisplayValues();

  for (let i = 0; i < values.length; i++) {
    const hasContent = values[i].some(function(value) {
      return String(value || '').trim() !== '';
    });
    if (!hasContent) return i + 2;
  }

  sheet.insertRowAfter(sheet.getMaxRows());
  return sheet.getMaxRows();
}

function adminGetBPNewsletterDrafts(key) {
  if (!verifyBPNewsletterAdmin_(key)) throw new Error('Geen toegang tot het nieuwsbriefbeheer.');
  const sheet = getDatabase_().getSheetByName(BP_NEWSLETTER_AUTOMATION.DRAFT_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const index = function(name) { return headers.indexOf(name); };
  return values.slice(1).map(function(row, i) {
    return {
      row: i + 2, aangemaaktOp: row[index('Aangemaakt op')] ? new Date(row[index('Aangemaakt op')]).toISOString() : '',
      updates: row[index('Updates')], nieuwsbrief: row[index('Nieuwsbrief')],
      status: row[index('Status')], verzondenOp: row[index('Verzonden op')]
    };
  }).reverse();
}

/** Vink 'Goedkeuren' aan in het tabblad Nieuwsbrieven om te verzenden. */
function handleNewsletterDraftEdit_(event) {
  if (!event || !event.range) return;
  const sheet = event.range.getSheet();
  if (sheet.getName() !== BP_NEWSLETTER_AUTOMATION.DRAFT_SHEET || event.range.getRow() < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const approvalCol = headers.indexOf('Goedkeuren') + 1;
  if (!approvalCol || event.range.getColumn() !== approvalCol ||
      sheet.getRange(event.range.getRow(), approvalCol).getValue() !== true) return;

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('Er wordt al een nieuwsbrief verwerkt.');
  const row = event.range.getRow();
  try {
    const statusCol = headers.indexOf('Status') + 1;
    const newsletterCol = headers.indexOf('Nieuwsbrief') + 1;
    const sentCol = headers.indexOf('Verzonden op') + 1;
    const status = String(sheet.getRange(row, statusCol).getValue());
    if (status === 'Verzonden' || status === 'Bezig met verzenden') {
      sheet.getRange(row, approvalCol).setValue(false);
      return;
    }
    const newsletter = String(sheet.getRange(row, newsletterCol).getValue() || '').trim();
    if (!newsletter) throw new Error('De nieuwsbrieftekst ontbreekt.');
    const recipients = getActiveBPNewsletterRecipients_();
    if (!recipients.length) throw new Error('Geen actieve abonnees met toestemming gevonden.');

    sheet.getRange(row, statusCol).setValue('Bezig met verzenden');
    SpreadsheetApp.flush();
    try {
      recipients.forEach(function(email) {
        const baseUrl = ScriptApp.getService().getUrl();
        const token = makeUnsubscribeToken_(email);
        const unsubscribeUrl = baseUrl + '?action=unsubscribe&email=' +
          encodeURIComponent(email) + '&token=' + encodeURIComponent(token);
        const safeNewsletter = escapeHtml_(newsletter).replace(/\n/g, '<br>');
        MailApp.sendEmail({
          to: email,
          subject: 'De kwartaalupdate van Bruyenne Productions',
          body: newsletter + '\n\nWil je geen nieuwsbriefupdates meer ontvangen? Schrijf je uit via: ' + unsubscribeUrl,
          htmlBody: '<div style="font:15px Arial,sans-serif;line-height:1.6">' +
            '<div>' + safeNewsletter + '</div>' +
            '<hr><p style="font-size:12px;color:#666">Wil je geen nieuwsbriefupdates meer ontvangen? ' +
            '<a href="' + unsubscribeUrl + '">Uitschrijven</a>.</p></div>',
          name: 'Bruyenne Productions'
        });
      });
      sheet.getRange(row, statusCol).setValue('Verzonden');
      sheet.getRange(row, sentCol).setValue(new Date());
      sheet.getRange(row, approvalCol).setValue(false);
      logEvent_('NEWSLETTER_SEND', 'OK', 'Verzonden naar ' + recipients.length + ' actieve abonnees.');
    } catch (error) {
      sheet.getRange(row, statusCol).setValue('Verzending mislukt — controle nodig');
      sheet.getRange(row, approvalCol).setValue(false);
      logEvent_('NEWSLETTER_SEND', 'ERROR', error.message);
      throw error;
    }
  } finally {
    lock.releaseLock();
  }
}

function getActiveBPNewsletterRecipients_() {
  const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const seen = {};
  const recipients = [];
  for (let i = 1; i < values.length; i++) {
    const email = String(values[i][1] || '').trim().toLowerCase();
    const consent = String(values[i][2] || '').trim().toLowerCase();
    const status = String(values[i][3] || '').trim().toLowerCase();
    if (email && consent === 'ja' && status === 'actief' && !seen[email]) {
      seen[email] = true;
      recipients.push(email);
    }
  }
  return recipients;
}

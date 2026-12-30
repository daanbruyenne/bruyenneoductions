function doPost(e) {
  try {
    const data = parsePayload_(e);
    const action = cleanText_(data.action, 40).toLowerCase();
    if (action === 'unsubscribe') return handleUnsubscribePost_(data);
    if (action === 'confirm-newsletter') return handleNewsletterConfirmationPost_(data);
    const type = cleanText_(data.type, 40).toLowerCase();
    if (cleanText_(data.website, 200)) return jsonResponse_({ ok: true });
    if (type === 'newsletter') return handleNewsletter_(data);
    if (['contact', 'bl-studios', 'stage-creations', 'loopmans-co'].indexOf(type) !== -1) {
      return handleRequest_(type, data);
    }
    throw new Error('Onbekend formuliertype.');
  } catch (err) {
    logEvent_('POST', 'ERROR', err && err.message ? err.message : 'Onbekende fout');
    return jsonResponse_({ ok: false, error: 'De aanvraag kon niet verwerkt worden. Controleer de velden en probeer opnieuw.' });
  }
}

function doGet(e) {
  try {
    const params = e && e.parameter ? e.parameter : {};
    if (cleanText_(params.action, 40) === 'unsubscribe') return renderUnsubscribeConfirmation_(params);
    if (cleanText_(params.action, 40) === 'confirm-newsletter') return renderNewsletterConfirmation_(params);
    if (cleanText_(params.page, 40) === 'newsletter-admin') {
      return HtmlService.createHtmlOutputFromFile('NewsletterAdmin')
        .setTitle('Bruyenne Productions — Nieuwsbriefbeheer')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    }
    return jsonResponse_({ service: 'Bruyenne Productions backend', status: 'online', version: BP_CONFIG.VERSION });
  } catch (err) {
    logEvent_('GET', 'ERROR', err && err.message ? err.message : 'Onbekende fout');
    return HtmlService.createHtmlOutput('Deze aanvraag kon niet verwerkt worden. Controleer de link of probeer later opnieuw.');
  }
}

function handleRequest_(type, data) {
  const name = cleanText_(data.name, 160);
  const email = cleanEmail_(data.email);
  enforceRateLimit_('request', email, 5, 3600);
  const message = cleanText_(data.message || data.project || data.projectIdea, 4000);
  if (!name || !message) throw new Error('Naam en bericht zijn verplicht.');
  const departments = {
    contact: 'Bruyenne Productions',
    'bl-studios': 'BL-Studios',
    'stage-creations': 'Stage Creations',
    'loopmans-co': 'Loopmans & Co'
  };
  const request = {
    department: departments[type], name: name,
    organization: cleanText_(data.company || data.organization || data.school, 200),
    email: email, phone: cleanText_(data.phone, 60),
    service: cleanText_(data.package || data.formula || data.interest || data.service, 200),
    message: message, budget: cleanText_(data.budget, 100)
  };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.REQUESTS);
    if (!sheet) throw new Error('Database niet ingesteld. Voer eerst setupBackend uit.');
    sheet.appendRow([
      new Date(), safeCell_(request.department), safeCell_(request.name), safeCell_(request.organization),
      safeCell_(request.email), safeCell_(request.phone), safeCell_(request.service),
      safeCell_(request.message), safeCell_(request.budget), 'Nieuw', type
    ]);
  } finally { lock.releaseLock(); }
  try {
    sendRequestEmails_(request);
    logEvent_('REQUEST', 'OK', type + ' — ' + email);
  } catch (mailError) {
    logEvent_('REQUEST', 'STORED_EMAIL_ERROR', type + ' — ' + mailError.message);
  }
  return jsonResponse_({ ok: true, message: 'Aanvraag ontvangen.' });
}

function handleNewsletter_(data) {
  const email = cleanEmail_(data.email);
  enforceRateLimit_('newsletter', email, 5, 3600);
  if (data.consent !== true && String(data.consent).toLowerCase() !== 'true' && String(data.consent) !== 'on') {
    throw new Error('Toestemming voor de nieuwsbrief ontbreekt.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let alreadyActive = false;
  let alreadyPending = false;
  try {
    const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER);
    if (!sheet) throw new Error('Database niet ingesteld. Voer eerst setupBackend uit.');
    const values = sheet.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][1]).trim().toLowerCase() === email) {
        const status = String(values[i][3] || '').trim();
        if (status === 'Actief') alreadyActive = true;
        if (status === 'In afwachting') alreadyPending = true;
      }
    }
    if (!alreadyActive && !alreadyPending) {
      sheet.appendRow([new Date(), safeCell_(email), 'Ja', 'In afwachting', '', '']);
    }
  } finally {
    lock.releaseLock();
  }

  if (!alreadyActive) {
    try {
      sendNewsletterDoubleOptInEmail_(email);
      logEvent_('NEWSLETTER', 'CONFIRMATION_SENT', email);
    } catch (mailError) {
      logEvent_('NEWSLETTER', 'CONFIRMATION_EMAIL_ERROR', email + ' — ' + mailError.message);
      throw new Error('De bevestigingsmail kon niet worden verzonden. Probeer later opnieuw.');
    }
  }
  return jsonResponse_({
    ok: true,
    message: alreadyActive
      ? 'Dit e-mailadres is al ingeschreven.'
      : 'Controleer je mailbox en bevestig je e-mailadres.'
  });
}

function enforceRateLimit_(scope, identifier, limit, windowSeconds) {
  // Best-effort per-email throttling. Apps Script web apps do not expose a
  // dependable visitor IP here, so this is not a replacement for CAPTCHA/WAF.
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(identifier).toLowerCase(),
    Utilities.Charset.UTF_8
  );
  const key = 'BP_RATE_' + scope + '_' + Utilities.base64EncodeWebSafe(digest).replace(/=+$/, '');
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const count = Number(cache.get(key) || 0);
    if (count >= limit) throw new Error('Je hebt kort na elkaar te veel aanvragen verstuurd. Probeer het later opnieuw.');
    cache.put(key, String(count + 1), windowSeconds);
  } finally {
    lock.releaseLock();
  }
}

function makeNewsletterConfirmationToken_(email, timestamp) {
  const secret = PropertiesService.getScriptProperties().getProperty('BP_UNSUBSCRIBE_SECRET');
  if (!secret) throw new Error('Bevestigingsfunctie is nog niet ingesteld.');
  const payload = email.toLowerCase() + '|' + String(timestamp);
  const bytes = Utilities.computeHmacSha256Signature(payload, secret);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function isValidNewsletterConfirmation_(email, timestamp, token) {
  const issued = Number(timestamp);
  const now = Date.now();
  const maxAge = 48 * 60 * 60 * 1000;
  if (!issued || issued > now + 5 * 60 * 1000 || now - issued > maxAge) return false;
  return !!token && constantTimeEquals_(
    String(token),
    makeNewsletterConfirmationToken_(email, String(timestamp))
  );
}

function renderNewsletterConfirmation_(params) {
  let email;
  try { email = cleanEmail_(params.email); }
  catch (err) { return HtmlService.createHtmlOutput('Deze bevestigingslink is ongeldig.'); }
  const timestamp = cleanText_(params.ts, 20);
  const token = cleanText_(params.token, 200);
  if (!isValidNewsletterConfirmation_(email, timestamp, token)) {
    return HtmlService.createHtmlOutput('Deze bevestigingslink is ongeldig of verlopen. Vraag een nieuwe inschrijvingsmail aan via de website.');
  }
  const actionUrl = ScriptApp.getService().getUrl();
  return HtmlService.createHtmlOutput(
    '<main style="font:16px Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px">' +
    '<h1>Bevestig je inschrijving</h1>' +
    '<p>Bevestig dat je nieuwsbriefupdates van Bruyenne Productions wilt ontvangen op <strong>' + escapeHtml_(email) + '</strong>.</p>' +
    '<form method="post" target="_top" action="' + escapeHtml_(actionUrl) + '">' +
    '<input type="hidden" name="action" value="confirm-newsletter">' +
    '<input type="hidden" name="email" value="' + escapeHtml_(email) + '">' +
    '<input type="hidden" name="ts" value="' + escapeHtml_(timestamp) + '">' +
    '<input type="hidden" name="token" value="' + escapeHtml_(token) + '">' +
    '<button type="submit" style="padding:12px 18px;cursor:pointer">Bevestig inschrijving</button>' +
    '</form></main>'
  );
}

function handleNewsletterConfirmationPost_(data) {
  let email;
  try { email = cleanEmail_(data.email); }
  catch (err) { return HtmlService.createHtmlOutput('Deze bevestigingslink is ongeldig.'); }
  const timestamp = cleanText_(data.ts, 20);
  const token = cleanText_(data.token, 200);
  if (!isValidNewsletterConfirmation_(email, timestamp, token)) {
    return HtmlService.createHtmlOutput('Deze bevestigingslink is ongeldig of verlopen. Vraag een nieuwe inschrijvingsmail aan via de website.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let confirmed = false;
  try {
    const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER);
    if (!sheet) return HtmlService.createHtmlOutput('De nieuwsbriefadministratie is momenteel niet beschikbaar.');
    const values = sheet.getDataRange().getValues();
    const confirmedCol = BP_CONFIG.NEWSLETTER_HEADERS.indexOf('Bevestigd op') + 1;
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][1]).trim().toLowerCase() === email &&
          String(values[i][3] || '').trim() === 'In afwachting') {
        sheet.getRange(i + 1, 4).setValue('Actief');
        if (confirmedCol > 0) sheet.getRange(i + 1, confirmedCol).setValue(new Date());
        confirmed = true;
        break;
      }
    }
  } finally {
    lock.releaseLock();
  }

  if (confirmed) {
    try { sendNewsletterAdminNotification_(email); }
    catch (err) { logEvent_('NEWSLETTER', 'ADMIN_NOTIFICATION_ERROR', email + ' — ' + err.message); }
    logEvent_('NEWSLETTER', 'CONFIRMED', email);
    return HtmlService.createHtmlOutput('<main style="font:16px Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px"><h1>Je inschrijving is bevestigd</h1><p>Je ontvangt voortaan de nieuwsbriefupdates van Bruyenne Productions. Je kan je op elk moment uitschrijven via de link in elke nieuwsbrief.</p></main>');
  }

  const existing = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER).getDataRange().getValues();
  const active = existing.slice(1).some(function(row) {
    return String(row[1]).trim().toLowerCase() === email && String(row[3] || '').trim() === 'Actief';
  });
  return HtmlService.createHtmlOutput(
    '<main style="font:16px Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px"><h1>' +
    (active ? 'Je inschrijving is al bevestigd' : 'Geen openstaande inschrijving gevonden') +
    '</h1><p>' + (active ? 'Je ontvangt de nieuwsbriefupdates al.' : 'Vraag via de website een nieuwe bevestigingsmail aan.') +
    '</p></main>'
  );
}

function makeUnsubscribeToken_(email) {
  const secret = PropertiesService.getScriptProperties().getProperty('BP_UNSUBSCRIBE_SECRET');
  if (!secret) throw new Error('Uitschrijffunctie is nog niet ingesteld.');
  const bytes = Utilities.computeHmacSha256Signature(email.toLowerCase(), secret);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function renderUnsubscribeConfirmation_(params) {
  let email;
  try { email = cleanEmail_(params.email); }
  catch (err) { return HtmlService.createHtmlOutput('Deze uitschrijflink is ongeldig.'); }
  const token = cleanText_(params.token, 200);
  if (!token || !constantTimeEquals_(token, makeUnsubscribeToken_(email))) {
    return HtmlService.createHtmlOutput('Deze uitschrijflink is ongeldig of verlopen.');
  }
  const actionUrl = ScriptApp.getService().getUrl();
  const safeEmail = escapeHtml_(email);
  const safeToken = escapeHtml_(token);
  return HtmlService.createHtmlOutput(
    '<main style="font:16px Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px">' +
    '<h1>Uitschrijven voor de nieuwsbrief</h1>' +
    '<p>Bevestig dat je geen nieuwsbriefupdates meer wilt ontvangen op <strong>' + safeEmail + '</strong>.</p>' +
    '<form method="post" target="_top" action="' + escapeHtml_(actionUrl) + '">' +
    '<input type="hidden" name="action" value="unsubscribe">' +
    '<input type="hidden" name="email" value="' + safeEmail + '">' +
    '<input type="hidden" name="token" value="' + safeToken + '">' +
    '<button type="submit" style="padding:12px 18px;cursor:pointer">Bevestig uitschrijving</button>' +
    '</form></main>'
  );
}

function handleUnsubscribePost_(data) {
  let email;
  try { email = cleanEmail_(data.email); }
  catch (err) { return HtmlService.createHtmlOutput('Deze uitschrijflink is ongeldig.'); }
  const supplied = cleanText_(data.token, 200);
  if (!supplied || !constantTimeEquals_(supplied, makeUnsubscribeToken_(email))) {
    return HtmlService.createHtmlOutput('Deze uitschrijflink is ongeldig of verlopen.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER);
    if (!sheet) return HtmlService.createHtmlOutput('De nieuwsbriefadministratie is momenteel niet beschikbaar.');
    const values = sheet.getDataRange().getValues();
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][1]).trim().toLowerCase() === email && String(values[i][3]) === 'Actief') {
        sheet.getRange(i + 1, 4, 1, 2).setValues([['Uitgeschreven', new Date()]]);
      }
    }
  } finally {
    lock.releaseLock();
  }
  logEvent_('NEWSLETTER', 'UNSUBSCRIBED', email);
  return HtmlService.createHtmlOutput('<main style="font:16px Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px"><h1>Je bent uitgeschreven</h1><p>Je ontvangt geen nieuwsbriefupdates meer van Bruyenne Productions.</p></main>');
}

function constantTimeEquals_(a, b) {
  a = String(a);
  b = String(b);
  let mismatch = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    mismatch |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  }
  return mismatch === 0;
}

function escapeHtml_(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
  });
}

function safeCell_(value) {
  const text = String(value == null ? '' : value);
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
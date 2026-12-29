function doPost(e) {
  try {
    const data = parsePayload_(e);
    const type = cleanText_(data.type, 40).toLowerCase();

    // Honeypot: silently accept bot submissions without storing or emailing them.
    if (cleanText_(data.website, 200)) {
      return jsonResponse_({ ok: true });
    }

    if (type === 'newsletter') {
      return handleNewsletter_(data);
    }
    if (['contact', 'bl-studios', 'stage-creations', 'loopmans-co'].indexOf(type) !== -1) {
      return handleRequest_(type, data);
    }
    throw new Error('Onbekend formuliertype.');
  } catch (err) {
    logEvent_('POST', 'ERROR', err.message);
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doGet() {
  return jsonResponse_({ service: 'Bruyenne Productions backend', status: 'online', version: '1.0.0' });
}

function handleRequest_(type, data) {
  const name = cleanText_(data.name, 160);
  const email = cleanEmail_(data.email);
  const message = cleanText_(data.message || data.project || data.projectIdea, 4000);
  if (!name || !message) throw new Error('Naam en bericht zijn verplicht.');

  const departments = {
    'contact': 'Bruyenne Productions',
    'bl-studios': 'BL-Studios',
    'stage-creations': 'Stage Creations',
    'loopmans-co': 'Loopmans & Co'
  };
  const request = {
    department: departments[type],
    name: name,
    organization: cleanText_(data.company || data.organization || data.school, 200),
    email: email,
    phone: cleanText_(data.phone, 60),
    service: cleanText_(data.package || data.formula || data.interest || data.service, 200),
    message: message,
    budget: cleanText_(data.budget, 100)
  };

  const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.REQUESTS);
  if (!sheet) throw new Error('Database niet ingesteld. Voer eerst setupBackend uit.');
  sheet.appendRow([
    new Date(), request.department, request.name, request.organization,
    request.email, request.phone, request.service, request.message,
    request.budget, 'Nieuw', type
  ]);
  sendRequestEmails_(request);
  logEvent_('REQUEST', 'OK', type + ' — ' + email);
  return jsonResponse_({ ok: true, message: 'Aanvraag ontvangen.' });
}

function handleNewsletter_(data) {
  const email = cleanEmail_(data.email);
  if (data.consent !== true && String(data.consent).toLowerCase() !== 'true') {
    throw new Error('Toestemming voor de nieuwsbrief ontbreekt.');
  }
  const sheet = getDatabase_().getSheetByName(BP_CONFIG.SHEETS.NEWSLETTER);
  if (!sheet) throw new Error('Database niet ingesteld. Voer eerst setupBackend uit.');

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]).toLowerCase() === email && values[i][3] === 'Actief') {
      return jsonResponse_({ ok: true, message: 'Dit e-mailadres is al ingeschreven.' });
    }
  }
  sheet.appendRow([new Date(), email, 'Ja', 'Actief', '']);
  sendNewsletterConfirmation_(email);
  logEvent_('NEWSLETTER', 'OK', email);
  return jsonResponse_({ ok: true, message: 'Inschrijving ontvangen.' });
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function sendRequestEmails_(request) {
  const subject = '[Bruyenne Productions] Nieuwe aanvraag — ' + request.department;
  const body = [
    'Er is een nieuwe aanvraag binnengekomen via de website.', '',
    'Afdeling: ' + request.department, 'Naam: ' + request.name,
    'Organisatie: ' + (request.organization || '—'), 'E-mail: ' + request.email,
    'Telefoon: ' + (request.phone || '—'), 'Dienst / formule: ' + (request.service || '—'),
    'Budget: ' + (request.budget || '—'), '', 'Bericht:', request.message || '—'
  ].join('\n');
  MailApp.sendEmail({ to: BP_CONFIG.ADMIN_EMAILS.join(','), subject: subject, body: body, name: 'Bruyenne Productions' });
  MailApp.sendEmail({
    to: request.email,
    subject: 'We hebben je aanvraag ontvangen — Bruyenne Productions',
    body: [
      'Dag ' + request.name, '',
      'Bedankt voor je bericht aan Bruyenne Productions. We hebben je aanvraag goed ontvangen en bekijken ze zo snel mogelijk.',
      '', 'Dit is een automatische ontvangstbevestiging; je hoeft niet opnieuw te antwoorden.',
      '', 'Bruyenne Productions'
    ].join('\n'),
    name: 'Bruyenne Productions'
  });
}

function sendNewsletterDoubleOptInEmail_(email) {
  const baseUrl = ScriptApp.getService().getUrl();
  const timestamp = String(Date.now());
  const token = makeNewsletterConfirmationToken_(email, timestamp);
  const confirmationUrl = baseUrl + '?action=confirm-newsletter&email=' +
    encodeURIComponent(email) + '&ts=' + encodeURIComponent(timestamp) +
    '&token=' + encodeURIComponent(token);
  MailApp.sendEmail({
    to: email,
    subject: 'Bevestig je nieuwsbriefinschrijving — Bruyenne Productions',
    body: [
      'Bedankt voor je interesse in Bruyenne Productions.',
      '',
      'Bevestig je e-mailadres via deze link (48 uur geldig):',
      confirmationUrl,
      '',
      'Je wordt pas ingeschreven nadat je op de bevestigingspagina op “Bevestig inschrijving” klikt.',
      'Heb je je niet zelf ingeschreven? Dan kan je deze e-mail negeren.',
      '',
      'Bruyenne Productions'
    ].join('\\n'),
    htmlBody: '<p>Bedankt voor je interesse in Bruyenne Productions.</p>' +
      '<p><a href="' + confirmationUrl + '">Bevestig mijn inschrijving</a></p>' +
      '<p>Deze link is 48 uur geldig. Je wordt pas ingeschreven nadat je de bevestiging afrondt.</p>' +
      '<p>Heb je je niet zelf ingeschreven? Dan kan je deze e-mail negeren.</p>' +
      '<p>Bruyenne Productions</p>',
    name: 'Bruyenne Productions'
  });
}

function sendNewsletterAdminNotification_(email) {
  const subject = '[Bruyenne Productions] Nieuwe nieuwsbriefinschrijving';
  const body = 'Er is een nieuwe nieuwsbriefinschrijving ontvangen via de website.\n\nE-mailadres: ' + email;
  MailApp.sendEmail({ to: BP_CONFIG.ADMIN_EMAILS.join(','), subject: subject, body: body, name: 'Bruyenne Productions' });
}

function sendNewsletterConfirmation_(email) {
  const baseUrl = ScriptApp.getService().getUrl();
  const token = makeUnsubscribeToken_(email);
  const unsubscribeUrl = baseUrl + '?action=unsubscribe&email=' + encodeURIComponent(email) + '&token=' + encodeURIComponent(token);
  MailApp.sendEmail({
    to: email,
    subject: 'Inschrijving ontvangen — Bruyenne Productions',
    body: [
      'Bedankt voor je interesse in Bruyenne Productions. Je inschrijving is geregistreerd.',
      '', 'Wil je geen nieuwsbriefupdates meer ontvangen? Klik op Uitschrijven in de HTML-versie van deze e-mail.',
      '', 'Bruyenne Productions'
    ].join('\n'),
    htmlBody: [
      '<p>Bedankt voor je interesse in Bruyenne Productions. Je inschrijving is geregistreerd.</p>',
      '<p>Wil je geen nieuwsbriefupdates meer ontvangen?</p>',
      '<p><a href="' + unsubscribeUrl + '">Uitschrijven</a></p>',
      '<p>Bruyenne Productions</p>'
    ].join(''),
    name: 'Bruyenne Productions'
  });
}

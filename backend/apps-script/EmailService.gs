function sendRequestEmails_(request) {
  const subject = '[Bruyenne Productions] Nieuwe aanvraag — ' + request.department;
  const body = [
    'Er is een nieuwe aanvraag binnengekomen via de website.',
    '',
    'Afdeling: ' + request.department,
    'Naam: ' + request.name,
    'Organisatie: ' + (request.organization || '—'),
    'E-mail: ' + request.email,
    'Telefoon: ' + (request.phone || '—'),
    'Dienst / formule: ' + (request.service || '—'),
    'Budget: ' + (request.budget || '—'),
    '',
    'Bericht:',
    request.message || '—'
  ].join('\n');

  MailApp.sendEmail(BP_CONFIG.ADMIN_EMAIL, subject, body);
  if (request.email) {
    MailApp.sendEmail({
      to: request.email,
      subject: 'We hebben je aanvraag ontvangen — Bruyenne Productions',
      body: [
        'Dag ' + (request.name || ''),
        '',
        'Bedankt voor je bericht aan Bruyenne Productions. We hebben je aanvraag goed ontvangen en bekijken ze zo snel mogelijk.',
        '',
        'Dit is een automatische ontvangstbevestiging; je hoeft niet opnieuw te antwoorden.',
        '',
        'Bruyenne Productions'
      ].join('\n'),
      name: 'Bruyenne Productions'
    });
  }
}

function sendNewsletterConfirmation_(email) {
  MailApp.sendEmail({
    to: email,
    subject: 'Inschrijving ontvangen — Bruyenne Productions',
    body: 'Bedankt voor je interesse in Bruyenne Productions. Je inschrijving is geregistreerd. Je kan je op elk moment uitschrijven door op deze e-mail te antwoorden met “uitschrijven”.',
    name: 'Bruyenne Productions'
  });
}

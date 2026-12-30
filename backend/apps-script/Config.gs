const BP_CONFIG = Object.freeze({
  VERSION: '1.2.0',
  SPREADSHEET_ID: '17CJB_WlM68bo7-YU4kPbvz_VkoYC6Bm1veXrtvr3-QM',
  ADMIN_EMAIL: 'bruyenneproductions@gmail.com',
  ADMIN_EMAILS: ['bruyenneproductions@gmail.com', 'loopmansdamon@gmail.com'],
  SHEETS: {
    REQUESTS: 'Aanvragen',
    NEWSLETTER: 'Nieuwsbrief',
    SETTINGS: 'Instellingen',
    LOG: 'Logboek'
  },
  REQUEST_HEADERS: [
    'Ontvangen op', 'Afdeling', 'Naam', 'Organisatie', 'E-mail',
    'Telefoon', 'Dienst / formule', 'Bericht', 'Budget', 'Status', 'Bron'
  ],
  NEWSLETTER_HEADERS: [
    'Ingeschreven op', 'E-mail', 'Toestemming', 'Status', 'Uitgeschreven op', 'Bevestigd op'
  ],
  LOG_HEADERS: ['Tijdstip', 'Type', 'Resultaat', 'Details']
});
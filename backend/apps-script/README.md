# Bruyenne Productions — Apps Script backend

This folder contains the Google Apps Script source for the central website backend.

## Connected spreadsheet

The script is bound to the private spreadsheet configured in `Config.gs`. It uses these tabs:

- `Aanvragen` — incoming contact and department requests
- `Nieuwsbrief` — newsletter subscriptions
- `Instellingen` — basic backend settings
- `Logboek` — setup and request events

## Current functionality

- Receives JSON POST requests for contact, BL-Studios, Stage Creations and Loopmans & Co.
- Validates required name, email and message fields.
- Stores requests in the central spreadsheet.
- Sends an admin notification and a receipt email.
- Stores newsletter signups when consent is explicitly supplied.
- Exposes a simple GET health response.

## Important limitations before going live

- The website forms are not connected until the web-app URL is added to the frontend.
- Newsletter unsubscribe handling and a full consent-management flow are not implemented yet. Do not publicly activate newsletter signup until these are completed.
- The current honeypot is only basic spam mitigation; rate limiting and stronger abuse controls are still needed.
- This starter implementation is not, by itself, a GDPR-compliance guarantee.
- Apps Script quotas and email limits apply.
- Test with dummy data before accepting real visitor information.

## One-time setup

1. Open the bound Apps Script project: https://script.google.com/home/projects/1v814gVAwuvIonskmP4q2Z0WAgJRZtahk73qpP-DpszUyCJQsUgYztK3B/edit
2. In Apps Script, open **Project Settings** and confirm the project is connected to the expected Google account.
3. Run `setupBackend` once from the editor and approve the requested Google Sheets and email permissions.
4. Confirm the four tabs and their header rows in the spreadsheet.
5. Deploy the project as a **Web app**, executing as the project owner. The access setting must allow public website visitors to submit forms. Copy the resulting `/exec` URL.
6. In the Google Apps Script user settings, enable the Apps Script API if it is not already enabled: https://script.google.com/home/usersettings
7. Authenticate clasp with the same Google account that owns the script. On a trusted local computer, install clasp and run `clasp login`; this creates a local `.clasprc.json` credential file.
8. Add the complete contents of that local file as a GitHub Actions repository secret named `CLASPRC_JSON`. Do not commit it, put it in a source file, or paste it into chat.
9. Run **Actions → Validate and sync Apps Script source → Run workflow**. The workflow checks JavaScript syntax and pushes the source with clasp.
10. If source changes are pushed after the first deployment, update the existing deployment to use the latest code version in Apps Script. A source push does not automatically create a new web-app deployment version.

## Security

- `.clasp.json` contains only the Apps Script project ID, not an OAuth credential.
- `.clasprc.json` contains sensitive OAuth credentials. Keep it private and store it only in the local credential store / GitHub Actions secret.
- Never send the credential file or its contents to anyone.

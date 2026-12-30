# Bruyenne Productions — Apps Script backend

This folder contains the central Google Apps Script backend source.

## Spreadsheet tabs

- `Aanvragen` — incoming website and department requests
- `Nieuwsbrief` — newsletter subscriptions and unsubscribe status
- `Instellingen` — basic configuration notes
- `Logboek` — setup, request and mail status events

## Implemented in source

- JSON and URL-encoded POST payload parsing (URL-encoded requests avoid a browser CORS preflight).
- Request handling for Bruyenne Productions, BL-Studios, Stage Creations and Loopmans & Co.
- Required-field and email validation, payload size limit, text length limits and spreadsheet formula-injection protection.
- Script lock around writes and duplicate active newsletter checks.
- Request storage and admin/customer email notifications.
- Newsletter consent check, subscription storage, HTML confirmation email and signed unsubscribe link. Opening the link shows a confirmation page; the visitor must press a button to complete the unsubscribe, reducing accidental unsubscribe by automated link scanners. This is currently single opt-in (not confirmed/double opt-in).
- Basic honeypot field (`website`), best-effort per-email throttling and a JSON health response.
- Database header validation, script locks around writes and HMAC token verification for unsubscribe requests.
- Email delivery failures are logged separately so a stored request is not accidentally resubmitted.

## Current operational status and remaining checks

- The public website forms are connected to the deployed `/exec` endpoint in `js/backend.js`. The department forms and newsletter flow have been manually tested successfully by the site owner, including request storage, email notifications, newsletter confirmation and unsubscribe.
- The current GitHub Actions sync workflow still requires a valid `CLASPRC_JSON` repository secret. A secret name alone is not enough; it must contain the private `.clasprc.json` credentials. Never paste those credentials into chat or commit them. The owner can still update Apps Script files manually until clasp authentication is configured on a trusted device.
- Abuse controls remain limited: throttling is per email address and can be bypassed by changing addresses. The honeypot is basic mitigation; add CAPTCHA or an edge/WAF layer before broad public promotion.
- Confirm the admin mailbox and sender identity in the actual Google account.
- Set and document an appropriate retention period, verify the lawful basis and consent wording, and review operational access controls. This code and the website text are not a GDPR-compliance guarantee.
- Apps Script quotas and email limits apply. Monitor the Logboek and Google Apps Script executions for failures.
- Run the regression checklist below after each backend deployment.

## One-time setup and deployment

1. Open the bound Apps Script project: https://script.google.com/home/projects/1v814gVAwuvIonskmP4q2Z0WAgJRZtahk73qpP-DpszUyCJQsUgYztK3B/edit
2. Confirm that the project is owned by the intended Google account.
3. Run `setupBackend` once from the Apps Script editor and approve the requested Sheets, Properties and email permissions. This creates a private unsubscribe-signing secret in Script Properties.
4. Confirm the four spreadsheet tabs and header rows.
5. Deploy as a **Web app**, executing as the project owner. Public access is required for visitors to submit the public website forms. Copy the resulting `/exec` URL and compare it with the endpoint configured in `js/backend.js`.
6. Enable the Apps Script API: https://script.google.com/home/usersettings
7. On a trusted computer, authenticate clasp with the same Google account that owns the script. Keep the local `.clasprc.json` private.
8. Add the complete contents of `.clasprc.json` as a GitHub Actions repository secret named `CLASPRC_JSON`. Never commit it or paste it into chat.
9. Run **Actions → Validate and sync Apps Script source → Run workflow**. The workflow syntax-checks the Apps Script files and pushes them with clasp.
10. After a source push, update the existing web-app deployment to use the latest code version in Apps Script. A source push does not automatically publish a new web-app version.
11. Test the health URL and submit dummy requests from each form before enabling the live frontend.

## Frontend connection

`window.BPBackend.endpoint` in `js/backend.js` contains the current deployed `/exec` URL. The homepage newsletter form and the BL-Studios, Stage Creations and Loopmans & Co forms use this shared helper. They send URL-encoded form data (not `application/json`) and display success only after the backend returns `ok: true`. There is no separate general contact form; the public contact address remains available for direct enquiries.

## Security

- `.clasp.json` contains the Apps Script project ID only.
- `.clasprc.json` contains sensitive OAuth credentials.
- The unsubscribe token is HMAC-signed with a random secret stored in Apps Script Script Properties; it is not stored in the public repository.
- Do not commit credentials, secrets, visitor data or production exports.


## Regression checklist

Use test addresses and dummy data only.

1. Submit one test request from each department form. Confirm one row per request in `Aanvragen`, an admin notification and a customer receipt.
2. Submit an invalid email and an empty required message. Confirm the form does not show success and no request row is added.
3. Submit the same newsletter address twice while active. Confirm only one active row exists and no second confirmation is sent.
4. Submit a newsletter address with consent unchecked. Confirm it is rejected and no row is added.
5. Open a test subscriber's unsubscribe link. Confirm the first page asks for confirmation and does not immediately change the row. Press **Bevestig uitschrijving** and confirm the status and date update.
6. Open the same link again. Confirm it cannot reactivate the subscription.
7. Check `Logboek` for setup, request, newsletter, mail-error and unsubscribe events.
8. Confirm the website success messages match the actual backend response and that no credentials or personal test data are committed to GitHub.

The unsubscribe confirmation-page change in this source must be copied to Apps Script and deployed as a new web-app version before step 5 can be tested against production.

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
- Newsletter consent check, subscription storage, confirmation email and signed unsubscribe link. This is currently single opt-in (not confirmed/double opt-in).
- Basic honeypot field (`website`), best-effort per-email throttling and a JSON health response.
- Email delivery failures are logged separately so a stored request is not accidentally resubmitted.

## Still required before public launch

- The website JavaScript forms are not connected to a deployed endpoint yet. Do not treat website submissions as live. The endpoint must be configured after deployment.
- Abuse controls are still limited: throttling is per email address and can be bypassed with changing addresses. The honeypot is basic mitigation; add CAPTCHA or an edge/WAF layer before broad public promotion.
- Confirm the admin mailbox and sender identity in the actual Google account.
- Confirm privacy notice, retention period, lawful basis, consent wording and operational access controls with the organization. This code is not a GDPR-compliance guarantee.
- Apps Script quotas and email limits apply.
- Test with dummy records before accepting real visitor information.

## One-time setup and deployment

1. Open the bound Apps Script project: https://script.google.com/home/projects/1v814gVAwuvIonskmP4q2Z0WAgJRZtahk73qpP-DpszUyCJQsUgYztK3B/edit
2. Confirm that the project is owned by the intended Google account.
3. Run `setupBackend` once from the Apps Script editor and approve the requested Sheets, Properties and email permissions. This creates a private unsubscribe-signing secret in Script Properties.
4. Confirm the four spreadsheet tabs and header rows.
5. Deploy as a **Web app**, executing as the project owner. Public access is required for visitors to submit the public website forms. Copy the resulting `/exec` URL and keep it available for frontend configuration.
6. Enable the Apps Script API: https://script.google.com/home/usersettings
7. On a trusted computer, authenticate clasp with the same Google account that owns the script. Keep the local `.clasprc.json` private.
8. Add the complete contents of `.clasprc.json` as a GitHub Actions repository secret named `CLASPRC_JSON`. Never commit it or paste it into chat.
9. Run **Actions → Validate and sync Apps Script source → Run workflow**. The workflow syntax-checks the Apps Script files and pushes them with clasp.
10. After a source push, update the existing web-app deployment to use the latest code version in Apps Script. A source push does not automatically publish a new web-app version.
11. Test the health URL and submit dummy requests from each form before enabling the live frontend.

## Frontend connection

When the deployed `/exec` URL is available, add it once to `window.BPBackend.endpoint` in `js/backend.js`. All four public forms use this shared helper and send URL-encoded form data (not `application/json`) to avoid a CORS preflight. The current endpoint value is intentionally empty, so forms remain inactive until deployment. Verify that the browser can read the JSON response from the Apps Script web app; if the browser blocks the cross-origin response, change the submission approach and retest before enabling the forms. Never display a success message unless the backend confirms `ok: true`.

## Security

- `.clasp.json` contains the Apps Script project ID only.
- `.clasprc.json` contains sensitive OAuth credentials.
- The unsubscribe token is HMAC-signed with a random secret stored in Apps Script Script Properties; it is not stored in the public repository.
- Do not commit credentials, secrets, visitor data or production exports.

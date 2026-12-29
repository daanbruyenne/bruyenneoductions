# Bruyenne Productions — Apps Script backend

This folder contains the Google Apps Script source linked to the central spreadsheet.

## First-time setup
1. Open the Apps Script project linked to the central spreadsheet.
2. Run `setupBackend` once from the editor and approve Google's requested permissions.
3. Check that the tabs `Aanvragen`, `Nieuwsbrief`, `Instellingen` and `Logboek` exist.
4. Deploy as a Web app, executing as the project owner. Access must be available to anyone because the public website submits requests. Keep the deployment URL private until the website forms are connected.

## Website payloads
Send JSON with a `type` field:
- `contact`
- `bl-studios`
- `stage-creations`
- `loopmans-co`
- `newsletter`

Request forms use `name`, `email`, and `message` (or `project` / `projectIdea`). Optional fields include `company`, `organization`, `school`, `phone`, `package`, `formula`, `interest`, `service`, and `budget`.
Newsletter requests require `email` and `consent: true`. A hidden `website` field is used as a basic honeypot.

## Deployment automation
The GitHub Actions workflow is manual-only until the repository secret is configured. It syncs source files to Apps Script; the first web-app deployment is still created and authorized in the Apps Script editor. Add:
- `CLASPRC_JSON`: the contents of the local clasp credentials file

Never commit OAuth credentials or deployment tokens. Apps Script quotas apply. This initial version is a starter backend and is not, by itself, a GDPR compliance guarantee or a substitute for a proper unsubscribe workflow.

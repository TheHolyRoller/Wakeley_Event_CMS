# Wakeley Event CMS

Public events listing and editor tools, backed by a dedicated Supabase project and the Cloudflare R2 bucket `wakeley-event-cms`.

## Getting started

1. Copy `.env.example` to `.env.local`.
2. Set the Supabase, R2, and Google Sheets values for this project only.
3. Install dependencies and start the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## App routes

- `/` lists published upcoming events.
- `/login` starts Google sign-in for the authorized editor.
- `/editor` creates events after the authorized Google account signs in.
- `/contact` accepts a public contact request.
- `/prayer` accepts a public prayer request.
- `/api/events` returns published upcoming events when the request includes the publishable key.
- `/api/contact` saves a contact request to Google Sheets.

## Contact form and Google Sheets

1. Create a Google Sheet and put these headers in row 1: `Timestamp`, `Name`, `Email`, `Phone`, `Message`.
2. In Google Cloud, enable the Google Sheets API and create a service account.
3. Create a JSON key for that service account.
4. Share the sheet with the service account email as Editor.
5. Set `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` in `.env.local` and in the Vercel project.
6. Keep the private key quoted, with `\n` for line breaks.

## Database

Schema migrations live in `supabase/migrations`. Apply them only to this project's Supabase database.

## Storage

Event images upload to the R2 bucket `wakeley-event-cms`. Keep this bucket and its API token separate from other apps.

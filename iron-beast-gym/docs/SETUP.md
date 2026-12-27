# Setup Guide — IRON BEAST Gym Platform

1. Create a Google Cloud Project and enable **Google Sheets API** and **Google Drive API**.
2. Create a Service Account, download the JSON key, and set `GOOGLE_SERVICE_ACCOUNT_JSON` in `backend/.env`.
3. Create a Google Spreadsheet named `IRON_BEAST_GYM_DATABASE`, open **Extensions → Apps Script**, paste the files from `apps-script/`, and run `setupIronBeastDatabase()`.
4. Share the Spreadsheet and `IRON_BEAST_GYM` Drive folder with the Service Account email (Editor access).
5. Set `BACKEND_URL` and `JOB_SECRET` in Apps Script **Project Settings → Script Properties**, then run `installTriggers()`.
6. Set `MOCK_MODE=false` in `backend/.env` when deploying to production.

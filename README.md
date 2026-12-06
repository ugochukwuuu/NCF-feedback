# NCF UNN Feedback — Google Apps Script Backend

Free, zero-dependency backend for `index.html` using Google Sheets + Google Apps Script.

## 1. Create the Google Sheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet (for example, **NCF UNN Feedback**).
2. You do not need to create tabs manually — `Code.gs` creates `online`, `anonymous`, and `general` tabs with their header rows on first submission.

## 2. Add the Apps Script files
1. In your Sheet, open **Extensions → Apps Script**.
2. In the left sidebar, click **Project Settings** (gear icon) and check **Show "appsscript.json" manifest file in editor**.
3. Go back to **Editor** (`< >`):
   - Open `appsscript.json`, replace its contents with the `appsscript.json` in this folder, and save (`Ctrl+S`).
   - Open `Code.gs`, replace its contents with `Code.gs` from this folder, and save (`Ctrl+S`).

## 3. Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description**: `Initial deploy`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**.
5. When prompted, click **Authorize access**, choose your Google account, and allow permissions (if Google shows an "unverified app" warning, click **Advanced → Go to ... (unsafe) → Allow**).
6. Copy the **Web app URL** (it ends in `/exec`).

## 4. Wire `index.html`
1. Open `index.html` and find:
   ```js
   const ENDPOINT = '';
   ```
2. Paste your Web app `/exec` URL inside the quotes:
   ```js
   const ENDPOINT = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';
   ```
3. Host `index.html` (and `logo.png`) on any static host (GitHub Pages, Netlify, Cloudflare Pages, etc.).

## 5. Redeploying after edits (Important)
Editing `Code.gs` and pressing Save does **not** update the live `/exec` URL. Every time you edit `Code.gs` or `appsscript.json`, you must publish a new version:
1. Click **Deploy → Manage deployments**.
2. Click the **Edit** (pencil) icon on your active deployment.
3. Under **Version**, select **New version**.
4. Click **Deploy**.

## 6. Post-deploy checks
- Run `./test.sh "<YOUR_EXEC_URL>"` to verify all three forms, invalid form rejection, and the 20 KB size limit.
- Submit one test response from an actual phone over mobile data (not Wi-Fi) to confirm the real student experience.
- Check **Share** settings on the Google Sheet and restrict access to only you (or one trusted person), since Google Sheets keeps edit history down to the minute.

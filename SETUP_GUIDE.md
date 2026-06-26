# 🚀 Google Sheets Setup Guide
## Shree Balaji Inverter & Battery — Lead Generation App

This guide explains how to connect your web app to Google Sheets so every customer registration is automatically saved.

---

## STEP 1: Create the Google Spreadsheet

1. Go to [sheets.google.com](https://sheets.google.com)
2. Click **"+ Blank"** to create a new spreadsheet
3. Name it: `Shree_Balaji_Leads_Database`
4. You can leave it empty — the Apps Script will auto-create the "Leads" sheet with headers

---

## STEP 2: Open Google Apps Script

1. In the spreadsheet, click the menu: **Extensions → Apps Script**
2. A new tab opens with the Apps Script editor
3. **Delete** all existing code in the editor
4. **Copy** the entire contents of `google-apps-script.gs` from this project
5. **Paste** it into the Apps Script editor
6. Click the **💾 Save** button (or press `Ctrl+S`)
7. Name the project: `Shree_Balaji_Script`

---

## STEP 3: Initialize the Sheet (Run Once)

1. In the Apps Script editor, select function **`setupSheet`** from the dropdown menu
2. Click the **▶️ Run** button
3. You'll be asked to grant permissions — click **"Review Permissions"**
4. Choose your Google account
5. Click **"Advanced" → "Go to Shree_Balaji_Script (unsafe)"** (it's your own script, it's safe)
6. Click **"Allow"**
7. The "Leads" sheet will be created automatically with formatted headers

---

## STEP 4: Deploy as Web App

1. Click **"Deploy" → "New deployment"**
2. Click the ⚙️ gear icon next to "Select type" → Choose **"Web app"**
3. Configure:
   - **Description**: `Shree Balaji Lead Capture v1`
   - **Execute as**: `Me (your email)`
   - **Who has access**: `Anyone`
4. Click **"Deploy"**
5. **Copy the Web App URL** — it looks like:
   ```
   https://script.google.com/macros/s/AKfycby.../exec
   ```

---

## STEP 5: Connect Frontend to Apps Script

1. Open `app.js` in your project
2. Find line with `APPS_SCRIPT_URL`:
   ```javascript
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID_HERE/exec',
   ```
3. Replace `YOUR_DEPLOYMENT_ID_HERE` with your actual URL from Step 4:
   ```javascript
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycby.../exec',
   ```
4. Save `app.js`

---

## STEP 6: Test the Integration

1. Open `google-apps-script.gs` in Apps Script editor
2. Select the `testDoPost` function and click **▶️ Run**
3. Check the **Execution log** — you should see `{ status: 'success', couponCode: 'KAWAR5100' }`
4. Open your Google Sheet — you should see a new row with test data

---

## STEP 7: Secure the Spreadsheet (Recommended)

1. In Google Sheets, click **Data → Protect sheets and ranges**
2. Click **"Add a sheet or range"**
3. Select your "Leads" sheet
4. Click **"Set permissions"**
5. Choose **"Restrict who can edit this range"**
6. Select **"Only you"** (the admin)
7. Click **"Done"**

This prevents anyone else from editing the lead data.

---

## How Each Entry Gets Saved

```
Customer fills form → presses Register
         ↓
App checks LocalStorage (instant)
         ↓
App calls GET ?action=checkPhone → Apps Script checks Sheet
         ↓                                    ↓
    Phone found?                         Phone found?
         ↓ NO                                 ↓ NO
Quiz starts → Customer answers → Picks reward
         ↓
App sends POST { name, phone, address, rewardOption }
         ↓
Apps Script:
  1. Checks phone again (safety)
  2. Appends row to "Leads" sheet
  3. Sends email to admin
  4. Returns { status: 'success', couponCode: 'KAWAR5100' }
         ↓
App shows coupon code to customer
```

---

## Admin Panel Usage

1. On the web app, click the **⚙️ gear icon** (top right)
2. Enter password: `balaji@2024` *(change this in app.js CONFIG section)*
3. Click **"🔄 Sync Leads"** to fetch all data from Google Sheets
4. Use the search box to filter by name or phone
5. The "Redeemed" column shows ✅ or ⏳ status for each coupon

---

## Changing the Admin Password

Open `app.js` and change:
```javascript
ADMIN_PASSWORD: 'balaji@2024',
```
to your preferred password.

Also change the `ADMIN_KEY` in both `app.js` AND `google-apps-script.gs` to the same value.

---

## Email Notifications

Every new registration automatically sends an email to the Google account that owns the spreadsheet. The email includes:
- Customer name, phone, address
- Selected reward type and coupon code
- Timestamp
- Link to the spreadsheet

---

## Deploying the Website

### Option A: Simple (Open index.html directly)
Just open `index.html` in any browser. Works for local use.

### Option B: GitHub Pages (Free hosting)
1. Create a GitHub repository
2. Upload `index.html`, `style.css`, `app.js`
3. Go to Settings → Pages → Source: main branch
4. Your site will be live at `https://yourusername.github.io/repo-name`

### Option C: Netlify (Free + instant)
1. Go to [netlify.com](https://netlify.com)
2. Drag and drop your project folder
3. Get instant live URL

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| CORS error in browser console | Re-deploy the Apps Script (Deploy → Manage deployments → Create new version) |
| Data not appearing in sheet | Check the Apps Script URL in app.js is correct |
| Admin panel shows error | Verify ADMIN_KEY matches in both app.js and .gs file |
| Email not arriving | Check Gmail spam folder; run `testDoPost()` in Apps Script editor |
| Form accepts already-registered number | LocalStorage may be cleared; server-side check is the source of truth |

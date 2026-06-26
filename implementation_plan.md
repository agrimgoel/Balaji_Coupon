# Shree Balaji Inverter & Battery — Lead Generation Web App

## Overview
A mobile-first, single-page gamified lead generation application with a 2-step quiz, coupon reward system, Google Sheets integration, and a secure admin panel. Color theme: **Black & Red gradient** as requested.

---

## Architecture

```
c:\BALAJI\
├── index.html               ← Main SPA (all screens as JS-toggled views)
├── style.css                ← Full design system (black/red theme, glassmorphism)
├── app.js                   ← State machine, validations, API calls, admin panel
├── google-apps-script.gs    ← Paste into Google Apps Script editor
└── SETUP_GUIDE.md           ← Step-by-step Google Sheets deployment guide
```

## Proposed Changes

### [NEW] index.html
All screens embedded as hidden `<section>` tags toggled by JS:
- Screen 0: Landing / Registration Form
- Screen 1: Quiz Q1 "Do you have a house?"
- Modal: "ARE YOU KIDDING BUDDY?" popup
- Screen 2: Quiz Q2 "Do you use electricity?"
- Screen 3: Wrong Answer
- Screen 4: Congratulations + Reward Selection
- Screen 5: Coupon Display + "Mark as Redeemed" button (one-time, irreversible)
- Screen 6: Already Registered block
- Screen: Admin Panel (password-gated, hidden)

### [NEW] style.css
- CSS variables: `--red-primary: #E63946`, `--red-dark: #9B0000`, `--bg-dark: #0A0A0A`
- Background: `linear-gradient(135deg, #0A0A0A 0%, #1a0000 50%, #0A0A0A 100%)`
- Glassmorphism cards with red-tinted borders
- Button glows, pulse animations, slide transitions
- Mobile-first responsive design (max-width: 430px centered)

### [NEW] app.js
State machine with:
1. Form validation (name/phone/address)
2. LocalStorage duplicate check (instant feedback)
3. Google Sheets API duplicate check (via `doGet` phone lookup)
4. Quiz flow controller
5. Coupon selection + lock + `localStorage.setItem` + POST to Sheets
6. "Mark as Redeemed" button — sets irreversible flag in localStorage + PATCH to Sheets
7. Admin panel: password check → `doGet` → renders searchable lead table

### [NEW] google-apps-script.gs
- `doPost(e)`: Duplicate check → append row → return coupon
- `doGet(e)`: Check phone (duplicate detection) or fetch all rows (admin)
- `doPost` with `action: "redeem"`: Marks coupon as redeemed in Sheet col 7
- CORS headers on all responses

### [NEW] SETUP_GUIDE.md
Step-by-step instructions to deploy Apps Script and connect it to the frontend.

---

## Google Sheets Column Structure

| Col | Field | Notes |
|-----|-------|-------|
| A | Timestamp | Auto-set on registration |
| B | Name | Customer name |
| C | Phone | 10-digit, unique key |
| D | Address | Customer address |
| E | Selected Reward | "solar" or "battery" |
| F | Coupon Code | KAWAR5100 or KAWAR501 |
| G | Redeemed | "No" initially, "Yes" after merchant marks it |

---

## Google Sheets Integration Flow

```
[User clicks Register]
        ↓
[Client-side validation passes]
        ↓
[localStorage check: phone exists?]
    YES → Already Registered Screen
    NO ↓
[fetch GET: ?action=checkPhone&phone=XXXXXXXXXX]
    duplicate → Already Registered Screen  
    ok → Show Quiz
        ↓
[User completes quiz & picks reward]
        ↓
[fetch POST: { name, phone, address, rewardOption }]
    success → Display Coupon Code
    duplicate → Already Registered Screen
        ↓
[Admin opens /admin → enters password]
        ↓
[fetch GET: ?action=getAll&adminKey=SECRET_KEY]
    → Renders full lead table with Redeemed status
        ↓
[Merchant taps "Mark Redeemed" on coupon]
        ↓
[fetch POST: { action: "redeem", phone: XXXXXXXXXX }]
    → Updates col G to "Yes" in Sheet, locks button permanently
```

## Verification Plan

### Manual Testing
1. Register with a new phone → complete quiz → claim coupon ✓
2. Try same phone again → get blocked ✓
3. Click "Mark Redeemed" → button grays out, cannot click again ✓
4. Open admin panel with wrong password → blocked ✓
5. Open admin panel with correct password → see all leads ✓
6. Verify row appears in Google Sheet within 2 seconds ✓

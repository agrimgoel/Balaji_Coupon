# ✅ Shree Balaji Inverter & Battery — Build Walkthrough

## Files Created

| File | Purpose |
|------|---------|
| [index.html](file:///c:/BALAJI/index.html) | Main SPA with all screens |
| [style.css](file:///c:/BALAJI/style.css) | Black & Red design system |
| [app.js](file:///c:/BALAJI/app.js) | State machine + API + admin logic |
| [google-apps-script.gs](file:///c:/BALAJI/google-apps-script.gs) | Paste into Google Apps Script |
| [SETUP_GUIDE.md](file:///c:/BALAJI/SETUP_GUIDE.md) | Step-by-step deployment instructions |

---

## App Flow Built

```mermaid
graph TD
    A["🏠 Registration Form<br/>Name / Phone / Address"] --> B{"LocalStorage<br/>+ Server Check"}
    B -->|"Duplicate"| C["🚫 Already Registered Screen"]
    B -->|"New"| D["❓ Quiz Q1: Do you have a House?"]
    D -->|"YES"| E["❓ Quiz Q2: Do you use electricity?"]
    D -->|"NO"| F["😂 KIDDING BUDDY? Modal"]
    F -->|"YES"| E
    E -->|"YES"| G["🎉 Congratulations! Choose Reward"]
    E -->|"NO"| H["❌ Wrong Answer Screen"]
    G -->|"☀️ Solar"| I["🏷️ KAWAR5100 Coupon + Redeem Btn"]
    G -->|"🔋 Battery"| J["🏷️ KAWAR501 Coupon + Redeem Btn"]
    I --> K["📊 POST to Google Sheets"]
    J --> K
```

---

## 🎨 Design Choices

- **Background**: Deep black with red gradient `#0D0000 → #080808`
- **Cards**: Glassmorphism with red-tinted borders (`backdrop-filter: blur(20px)`)
- **Buttons**: Linear gradient red glows + pulse animation
- **Fonts**: Outfit (headings) + Inter (body) from Google Fonts
- **Animations**: Slide-in screens, bounce quiz emoji, pulse badges, floating orbs

---

## 🔒 Coupon Redeem Button Logic

The **"Mark Coupon as REDEEMED"** button:
1. Shows on the coupon screen after a reward is selected
2. On click → shows a native `confirm()` dialog (irreversible action warning)
3. On confirm → immediately disables itself and saves to `localStorage`
4. Sends POST `{ action: 'redeem', phone }` to Google Sheets (col G → "Yes")
5. **Cannot be undone** — on refresh, localStorage check keeps it disabled

---

## 📊 Google Sheets Data Flow

```
Customer registers →
  POST { name, phone, address, rewardOption } →
    Apps Script doPost():
      1. Duplicate check on Phone column
      2. appendRow([timestamp, name, phone, address, reward, coupon, "No"])
      3. sendAdminNotification() → email to sheet owner
      4. Returns { status: 'success', couponCode: 'KAWAR5100' }
```

**Sheet Columns:**
| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| Timestamp | Name | Phone | Address | Reward | Coupon Code | Redeemed |

---

## 🔐 Admin Panel

- Access: Click **⚙️ gear icon** (top right header)
- Default password: `balaji@2024` *(change in app.js CONFIG)*
- Features:
  - Live lead count + redeemed count stats
  - Search by name or phone
  - Table with all columns + Redeemed badges
  - Sync button to re-fetch from Sheets

---

## ⚙️ To Activate Google Sheets

> [!IMPORTANT]
> The app works in **demo mode** right now (all local features work).
> To sync data to Google Sheets, follow [SETUP_GUIDE.md](file:///c:/BALAJI/SETUP_GUIDE.md):
> 1. Create Google Sheet → Open Apps Script
> 2. Paste `google-apps-script.gs` contents
> 3. Deploy as Web App → copy the URL
> 4. Paste URL into `app.js` → `CONFIG.APPS_SCRIPT_URL`

---

## How to Open the App Right Now

Simply double-click [index.html](file:///c:/BALAJI/index.html) to open it in your browser. Everything works offline except the Sheets sync.

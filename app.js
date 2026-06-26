/* ============================================================
   SHREE BALAJI INVERTER & BATTERY — app.js
   State machine, validation, API, admin panel logic
   ============================================================ */

'use strict';

// Demo mode banner (auto-shown when Apps Script URL not yet configured)
window.addEventListener('DOMContentLoaded', () => {
  if (CONFIG.APPS_SCRIPT_URL.includes('YOUR_DEPLOYMENT_ID_HERE')) {
    const banner = document.createElement('div');
    banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:rgba(139,0,0,0.92);color:#fff;font-size:0.75rem;text-align:center;padding:8px 12px;z-index:9999;backdrop-filter:blur(8px);border-top:1px solid rgba(230,57,70,0.4);font-family:Inter,sans-serif;';
    banner.textContent = '⚙️ DEMO MODE — Connect Google Sheets by updating APPS_SCRIPT_URL in app.js (see SETUP_GUIDE.md). All local features work!';
    document.body.appendChild(banner);
  }
});

/* ===================================================================
   CONFIGURATION — EDIT THESE BEFORE DEPLOYMENT
   =================================================================== */
const CONFIG = {
  // Paste your Google Apps Script Web App URL here after deployment:
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwPowYm9UMtgxyu7hkgX2DK7Da-ViaOapHmt0HuQsDtxJYboWe4I5T6o6grn1BEFOYXEA/exec',

  // Admin password (CHANGE THIS — store a hashed version in production)
  ADMIN_PASSWORD: 'balaji@2024',

  // Admin key for server-side auth on doGet
  ADMIN_KEY: 'BALAJI_ADMIN_SECRET_KEY_2024',

  // LocalStorage keys
  LS_REGISTERED_PHONE: 'balaji_registered_phone',
  LS_COUPON: 'balaji_coupon_data',
  LS_REDEEMED: 'balaji_redeemed_phones',
};

/* ===================================================================
   COUPON MAP
   =================================================================== */
const COUPONS = {
  solar: { code: 'KAWAR5100', label: 'GET ₹5,100 OFF ON SOLAR ABOVE 3KW', icon: '☀️' },
  battery: { code: 'KAWAR501', label: 'GET ₹501 OFF ON LEAD & LITHIUM HOUSE BATTERY', icon: '🔋' },
};

/* ===================================================================
   STATE
   =================================================================== */
const state = {
  screen: 'register',   // current screen id
  name: '',
  phone: '',
  address: '',
  rewardOption: null,         // 'solar' | 'battery'
  couponCode: '',
  isSubmitting: false,
};

/* ===================================================================
   DOM REFERENCES
   =================================================================== */
const $ = id => document.getElementById(id);

const screens = {
  register: $('screen-register'),
  q1: $('screen-q1'),
  q2: $('screen-q2'),
  congrats: $('screen-congrats'),
  coupon: $('screen-coupon'),
  duplicate: $('screen-duplicate'),
  wrong: $('screen-wrong'),
  admin: $('screen-admin'),
};

/* ===================================================================
   SCREEN NAVIGATION
   =================================================================== */
function showScreen(name) {
  Object.values(screens).forEach(s => {
    s.classList.remove('active');
  });
  const target = screens[name];
  if (target) {
    target.classList.add('active');
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    state.screen = name;
  }
}

/* ===================================================================
   VALIDATION HELPERS
   =================================================================== */
function clearError(inputEl, errEl) {
  inputEl.classList.remove('input-error');
  errEl.textContent = '';
}
function showError(inputEl, errEl, msg) {
  inputEl.classList.add('input-error');
  errEl.textContent = msg;
  inputEl.focus();
}
function validateName(val) {
  val = val.trim();
  if (!val) return 'Name is required.';
  if (!/^[a-zA-Z\s.'-]+$/.test(val)) return 'Name can only contain letters and spaces.';
  if (val.length < 3) return 'Name must be at least 3 characters.';
  return null;
}
function validatePhone(val) {
  val = val.trim();
  if (!val) return 'Mobile number is required.';
  if (!/^[6-9]\d{9}$/.test(val)) return 'Enter a valid 10-digit Indian mobile number.';
  return null;
}
function validateAddress(val) {
  val = val.trim();
  if (!val) return 'Address is required.';
  if (val.length < 10) return 'Address must be at least 10 characters.';
  return null;
}

/* ===================================================================
   LOCAL STORAGE HELPERS
   =================================================================== */
function isRegisteredLocally(phone) {
  try {
    const stored = localStorage.getItem(CONFIG.LS_REGISTERED_PHONE);
    if (!stored) return false;
    const phones = JSON.parse(stored);
    return Array.isArray(phones) && phones.includes(phone);
  } catch { return false; }
}
function saveRegistrationLocally(phone, couponData) {
  try {
    const stored = localStorage.getItem(CONFIG.LS_REGISTERED_PHONE);
    const phones = stored ? JSON.parse(stored) : [];
    if (!phones.includes(phone)) phones.push(phone);
    localStorage.setItem(CONFIG.LS_REGISTERED_PHONE, JSON.stringify(phones));
    localStorage.setItem(CONFIG.LS_COUPON + '_' + phone, JSON.stringify(couponData));
  } catch (e) { console.warn('LocalStorage write failed:', e); }
}
function isRedeemedLocally(phone) {
  try {
    const stored = localStorage.getItem(CONFIG.LS_REDEEMED);
    if (!stored) return false;
    const phones = JSON.parse(stored);
    return Array.isArray(phones) && phones.includes(phone);
  } catch { return false; }
}
function markRedeemedLocally(phone) {
  try {
    const stored = localStorage.getItem(CONFIG.LS_REDEEMED);
    const phones = stored ? JSON.parse(stored) : [];
    if (!phones.includes(phone)) phones.push(phone);
    localStorage.setItem(CONFIG.LS_REDEEMED, JSON.stringify(phones));
  } catch (e) { console.warn('LocalStorage write failed:', e); }
}

/* ===================================================================
   API CALLS (Google Apps Script)
   =================================================================== */

// Check if API is configured
function isApiConfigured() {
  return !CONFIG.APPS_SCRIPT_URL.includes('YOUR_DEPLOYMENT_ID_HERE');
}

// Check if phone already registered on the server
async function apiCheckPhone(phone) {
  if (!isApiConfigured()) return { status: 'ok' }; // offline/demo mode
  const url = `${CONFIG.APPS_SCRIPT_URL}?action=checkPhone&phone=${encodeURIComponent(phone)}`;
  try {
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    return data; // { status: 'duplicate' | 'ok' }
  } catch (err) {
    console.warn('Phone check API failed, proceeding offline:', err);
    return { status: 'ok' }; // fail open
  }
}

// Submit registration + reward selection to Google Sheets
async function apiSubmitRegistration(payload) {
  if (!isApiConfigured()) return { status: 'success', couponCode: payload.couponCode }; // demo mode
  try {
    const res = await fetch(CONFIG.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return data; // { status, message, couponCode }
  } catch (err) {
    console.warn('Submit API failed:', err);
    return { status: 'error', message: 'Network error. Data saved locally.' };
  }
}

// Mark coupon as redeemed on the server
async function apiMarkRedeemed(phone) {
  if (!isApiConfigured()) return { status: 'success' }; // demo mode
  try {
    const res = await fetch(CONFIG.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ action: 'redeem', phone }),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    console.warn('Redeem API failed:', err);
    return { status: 'error' };
  }
}

// Fetch all leads for admin
async function apiFetchLeads(adminKey) {
  if (!isApiConfigured()) {
    // Demo mode: show locally cached leads if any
    return { status: 'error', message: 'Apps Script URL not configured. See SETUP_GUIDE.md to connect Google Sheets.' };
  }
  const url = `${CONFIG.APPS_SCRIPT_URL}?action=getAll&adminKey=${encodeURIComponent(adminKey)}`;
  try {
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    return data; // { status, rows: [] }
  } catch (err) {
    console.warn('Fetch leads API failed:', err);
    return { status: 'error', message: 'Could not connect to database.' };
  }
}

/* ===================================================================
   REGISTRATION FORM HANDLER
   =================================================================== */
$('registerForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  if (state.isSubmitting) return;

  const nameEl = $('inputName');
  const phoneEl = $('inputPhone');
  const addrEl = $('inputAddress');
  const nameErr = $('err-name');
  const phoneErr = $('err-phone');
  const addrErr = $('err-address');

  // Reset errors
  clearError(nameEl, nameErr);
  clearError(phoneEl, phoneErr);
  clearError(addrEl, addrErr);

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const address = addrEl.value.trim();

  // Validate all fields
  const nameErrMsg = validateName(name);
  const phoneErrMsg = validatePhone(phone);
  const addrErrMsg = validateAddress(address);

  let hasError = false;
  if (nameErrMsg) { showError(nameEl, nameErr, nameErrMsg); hasError = true; }
  if (phoneErrMsg) { showError(phoneEl, phoneErr, phoneErrMsg); hasError = true; }
  if (addrErrMsg) { showError(addrEl, addrErr, addrErrMsg); hasError = true; }
  if (hasError) return;

  // Save to state
  state.name = name;
  state.phone = phone;
  state.address = address;

  // 1) Check locally first (instant)
  if (isRegisteredLocally(phone)) {
    showScreen('duplicate');
    return;
  }

  // 2) Check server-side
  state.isSubmitting = true;
  const overlay = $('loadingOverlay');
  overlay.classList.remove('hidden');
  $('registerBtn').disabled = true;

  try {
    const result = await apiCheckPhone(phone);
    if (result.status === 'duplicate') {
      overlay.classList.add('hidden');
      $('registerBtn').disabled = false;
      state.isSubmitting = false;
      showScreen('duplicate');
      return;
    }
  } catch { /* proceed */ }

  overlay.classList.add('hidden');
  $('registerBtn').disabled = false;
  state.isSubmitting = false;

  // Move to quiz
  showScreen('q1');
});

/* ===================================================================
   QUIZ — QUESTION 1
   =================================================================== */
$('q1Yes').addEventListener('click', () => {
  showScreen('q2');
});

$('q1No').addEventListener('click', () => {
  $('jokeModal').classList.remove('hidden');
});

$('jokeModalYesBtn').addEventListener('click', () => {
  $('jokeModal').classList.add('hidden');
  showScreen('q2');
});

/* ===================================================================
   QUIZ — QUESTION 2
   =================================================================== */
$('q2Yes').addEventListener('click', () => {
  showScreen('congrats');
});

$('q2No').addEventListener('click', () => {
  showScreen('wrong');
});

/* ===================================================================
   WRONG ANSWER — RETRY
   =================================================================== */
$('wrongRetryBtn').addEventListener('click', () => {
  showScreen('q2');
});

/* ===================================================================
   REWARD SELECTION
   =================================================================== */
$('rewardSolar').addEventListener('click', () => selectReward('solar'));
$('rewardBattery').addEventListener('click', () => selectReward('battery'));

async function selectReward(option) {
  if (state.isSubmitting) return;

  state.rewardOption = option;
  const coupon = COUPONS[option];
  state.couponCode = coupon.code;

  // Update UI for reward cards
  const solarCard = $('rewardSolar');
  const batteryCard = $('rewardBattery');
  solarCard.classList.remove('selected', 'dimmed');
  batteryCard.classList.remove('selected', 'dimmed');

  if (option === 'solar') {
    solarCard.classList.add('selected');
    batteryCard.classList.add('dimmed');
  } else {
    batteryCard.classList.add('selected');
    solarCard.classList.add('dimmed');
  }

  // Short delay then transition to coupon screen
  await delay(400);
  showCouponScreen();

  // Submit to Google Sheets in background
  submitToSheets();
}

function showCouponScreen() {
  const coupon = COUPONS[state.rewardOption];
  $('couponRewardLabel').textContent = coupon.label;
  $('couponCodeText').textContent = coupon.code;
  $('couponName').textContent = state.name;
  $('couponPhone').textContent = state.phone;

  // Check redeem state
  if (isRedeemedLocally(state.phone)) {
    setRedeemedUIState();
  }

  showScreen('coupon');
}

/* ===================================================================
   SUBMIT TO GOOGLE SHEETS
   =================================================================== */
async function submitToSheets() {
  const overlay = $('couponLoadingOverlay');
  overlay.classList.remove('hidden');

  const payload = {
    name: state.name,
    phone: state.phone,
    address: state.address,
    rewardOption: state.rewardOption,
    couponCode: state.couponCode,
  };

  // Save locally regardless of server response
  saveRegistrationLocally(state.phone, {
    name: state.name,
    couponCode: state.couponCode,
    rewardOption: state.rewardOption,
    timestamp: new Date().toISOString(),
  });

  try {
    const result = await apiSubmitRegistration(payload);
    if (result.status === 'duplicate') {
      // Edge case: race condition — someone registered during quiz
      overlay.classList.add('hidden');
      showScreen('duplicate');
      return;
    }
  } catch (err) {
    console.warn('Sheets submission error:', err);
  }

  overlay.classList.add('hidden');
}

/* ===================================================================
   COPY COUPON CODE
   =================================================================== */
$('copyCouponBtn').addEventListener('click', async function () {
  const code = state.couponCode || $('couponCodeText').textContent;
  try {
    await navigator.clipboard.writeText(code);
    this.textContent = '✅ Copied!';
    this.classList.add('copied');
    setTimeout(() => {
      this.textContent = '📋 Copy';
      this.classList.remove('copied');
    }, 2500);
  } catch {
    // Fallback for older browsers
    const el = document.createElement('textarea');
    el.value = code;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    this.textContent = '✅ Copied!';
    this.classList.add('copied');
    setTimeout(() => {
      this.textContent = '📋 Copy';
      this.classList.remove('copied');
    }, 2500);
  }
});

/* ===================================================================
   REDEEM BUTTON (ONE-TIME, IRREVERSIBLE)
   =================================================================== */
$('redeemBtn').addEventListener('click', async function () {
  if (this.disabled || this.classList.contains('redeemed')) return;

  const phone = state.phone;
  if (!phone) return;

  // Confirm before marking
  const confirmed = window.confirm(
    '⚠️ Mark this coupon as REDEEMED?\n\nThis action CANNOT be undone. The coupon will be permanently marked as used.'
  );
  if (!confirmed) return;

  // Disable button immediately (prevent double-click)
  this.disabled = true;
  this.textContent = '⏳ Marking…';

  // Save locally
  markRedeemedLocally(phone);

  // Notify server
  try {
    await apiMarkRedeemed(phone);
  } catch { /* already saved locally */ }

  setRedeemedUIState();
});

function setRedeemedUIState() {
  const btn = $('redeemBtn');
  btn.disabled = true;
  btn.classList.add('redeemed');
  btn.textContent = '🔒 COUPON REDEEMED';
  btn.style.animation = 'none';
  $('redeemWarning').classList.remove('hidden');
}

/* ===================================================================
   ALREADY REGISTERED — BACK BUTTON
   =================================================================== */
$('duplicateBackBtn').addEventListener('click', () => {
  showScreen('register');
});

/* ===================================================================
   ADMIN PANEL
   =================================================================== */
$('adminGearBtn').addEventListener('click', () => {
  showScreen('admin');
  $('adminLoginSection').classList.remove('hidden');
  $('adminDashboard').classList.add('hidden');
  $('adminPasswordInput').value = '';
  $('err-adminPass').textContent = '';
});

$('closeAdminBtn').addEventListener('click', () => {
  showScreen('register');
});

$('adminLoginBtn').addEventListener('click', () => {
  const pwd = $('adminPasswordInput').value;
  const errEl = $('err-adminPass');

  if (!pwd) {
    errEl.textContent = 'Please enter the admin password.';
    return;
  }
  if (pwd !== CONFIG.ADMIN_PASSWORD) {
    errEl.textContent = '❌ Incorrect password. Access denied.';
    $('adminPasswordInput').value = '';
    return;
  }

  errEl.textContent = '';
  $('adminLoginSection').classList.add('hidden');
  $('adminDashboard').classList.remove('hidden');
  loadAdminLeads();
});

$('adminPasswordInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('adminLoginBtn').click();
});

$('syncLeadsBtn').addEventListener('click', loadAdminLeads);

let allLeads = [];

async function loadAdminLeads() {
  const overlay = $('adminLoadingOverlay');
  const tbody = $('adminTableBody');

  overlay.classList.remove('hidden');
  tbody.innerHTML = `<tr><td colspan="8" class="table-empty">Loading…</td></tr>`;

  const result = await apiFetchLeads(CONFIG.ADMIN_KEY);

  overlay.classList.add('hidden');

  if (result.status === 'error' || !result.rows) {
    tbody.innerHTML = `<tr><td colspan="8" class="table-empty">⚠️ ${result.message || 'Failed to load leads.'}</td></tr>`;
    return;
  }

  allLeads = result.rows;
  renderAdminTable(allLeads);
}

function renderAdminTable(rows) {
  const tbody = $('adminTableBody');
  const statsEl = $('adminStats');

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="table-empty">No leads registered yet.</td></tr>`;
    statsEl.innerHTML = '<strong>0</strong> leads';
    return;
  }

  const redeemed = rows.filter(r => r[6] === 'Yes').length;
  statsEl.innerHTML = `<strong>${rows.length}</strong> leads &nbsp;|&nbsp; <strong>${redeemed}</strong> redeemed`;

  tbody.innerHTML = rows.map((r, i) => {
    // r = [Timestamp, Name, Phone, Address, Reward, CouponCode, Redeemed]
    const [ts, name, phone, addr, reward, coupon, redeemed] = r;
    const isRedeemed = (redeemed || '').toLowerCase() === 'yes';
    const badge = isRedeemed
      ? '<span class="badge-redeemed">✅ Redeemed</span>'
      : '<span class="badge-pending">⏳ Pending</span>';

    const shortAddr = (addr || '').length > 24 ? addr.substring(0, 24) + '…' : addr;
    const shortTs = ts ? ts.split('T')[0] + ' ' + (ts.split('T')[1] || '').substring(0, 5) : '';

    return `<tr>
      <td>${i + 1}</td>
      <td><strong>${escHtml(name)}</strong></td>
      <td>${escHtml(phone)}</td>
      <td title="${escHtml(addr)}">${escHtml(shortAddr)}</td>
      <td>${reward === 'solar' ? '☀️ Solar' : '🔋 Battery'}</td>
      <td style="font-family:monospace;font-weight:700;color:var(--text-red)">${escHtml(coupon)}</td>
      <td style="font-size:0.7rem;color:var(--text-muted)">${escHtml(shortTs)}</td>
      <td>${badge}</td>
    </tr>`;
  }).join('');
}

// Admin search filter
$('adminSearch').addEventListener('input', function () {
  const query = this.value.toLowerCase().trim();
  if (!query) {
    renderAdminTable(allLeads);
    return;
  }
  const filtered = allLeads.filter(r => {
    const [, name, phone] = r;
    return (name || '').toLowerCase().includes(query)
      || (phone || '').includes(query);
  });
  renderAdminTable(filtered);
});

/* ===================================================================
   UTILITIES
   =================================================================== */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ===================================================================
   PHONE INPUT — Numbers only, max 10 digits
   =================================================================== */
$('inputPhone').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').substring(0, 10);
});

/* ===================================================================
   ON LOAD — Restore state if user already registered in this browser
   =================================================================== */
(function initApp() {
  // Nothing to restore on fresh load — show registration form
  showScreen('register');
})();

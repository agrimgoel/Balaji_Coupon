/* ============================================================
   SHREE BALAJI — app.js
   - Admin lock after 3 wrong attempts (30s cooldown)
   - Redeem button ONLY in admin panel
   - Celebration confetti on coupon screen
   - Particle background
   - Coupon code hidden from reward selection screen
   ============================================================ */

'use strict';

// ── CONFIG ── Replace with your deployed Apps Script URL ──────────────
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbwPowYm9UMtgxyu7hkgX2DK7Da-ViaOapHmt0HuQsDtxJYboWe4I5T6o6grn1BEFOYXEA/exec';
const ADMIN_PASSWORD = 'balaji2024'; // change this
const ADMIN_KEY = 'BALAJI_ADMIN_SECRET_KEY_2024'; // must match Apps Script ADMIN_KEY

// ── STATE ─────────────────────────────────────────────────────────────
let currentUser = { name: '', phone: '', address: '' };
let selectedReward = '';
let selectedCoupon = '';

// ── PARTICLE BACKGROUND ───────────────────────────────────────────────
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function makeParticle() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.5 + 0.1,
      color: ['#8B5CF6', '#3B82F6', '#06B6D4', '#EC4899'][Math.floor(Math.random() * 4)]
    };
  }

  for (let i = 0; i < 90; i++) particles.push(makeParticle());

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }
  draw();
})();

// ── CELEBRATION CONFETTI ───────────────────────────────────────────────
function launchCelebration() {
  const canvas = document.getElementById('celebrationCanvas');
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');

  const pieces = [];
  const colors = ['#8B5CF6', '#3B82F6', '#F59E0B', '#EC4899', '#10B981', '#06B6D4', '#FBBF24', '#ffffff'];
  const shapes = ['rect', 'circle', 'star'];

  for (let i = 0; i < 180; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 300,
      vx: (Math.random() - 0.5) * 5,
      vy: Math.random() * 4 + 2,
      rot: Math.random() * 360,
      rotV: (Math.random() - 0.5) * 6,
      size: Math.random() * 10 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      alpha: 1
    });
  }

  // Emoji bursts
  const emojis = ['🎉', '🎊', '⭐', '✨', '🏆', '🎁', '💥', '🌟'];
  const emojiPieces = [];
  for (let i = 0; i < 20; i++) {
    emojiPieces.push({
      x: Math.random() * canvas.width,
      y: canvas.height * 0.3 + Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 8,
      vy: -(Math.random() * 6 + 3),
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      size: Math.random() * 20 + 16,
      alpha: 1
    });
  }

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    pieces.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // star
        ctx.beginPath();
        for (let s = 0; s < 5; s++) {
          const angle = (s * 4 * Math.PI) / 5 - Math.PI / 2;
          const x = Math.cos(angle) * p.size / 2;
          const y = Math.sin(angle) * p.size / 2;
          s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.rotV;
      p.vy += 0.08; // gravity
      if (frame > 120) p.alpha -= 0.008;
    });

    emojiPieces.forEach(e => {
      if (frame > 60) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - frame / 60);
      ctx.font = `${e.size}px serif`;
      ctx.textAlign = 'center';
      ctx.fillText(e.emoji, e.x, e.y);
      ctx.restore();
      e.x += e.vx;
      e.y += e.vy;
      e.vy += 0.15;
    });

    frame++;
    if (frame < 240) {
      requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  animate();
}

// ── SCREEN MANAGEMENT ─────────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function showLoading(id) { const el = document.getElementById(id); if (el) el.classList.remove('hidden'); }
function hideLoading(id) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }

// ── FORM VALIDATION ───────────────────────────────────────────────────
function setError(errId, msg) {
  const el = document.getElementById(errId);
  if (el) el.textContent = msg;
}
function clearErrors() {
  ['err-name', 'err-phone', 'err-address'].forEach(id => setError(id, ''));
  ['group-name', 'group-phone', 'group-address'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('has-error');
  });
}

function validateForm() {
  clearErrors();
  const name = document.getElementById('inputName').value.trim();
  const phone = document.getElementById('inputPhone').value.trim();
  const address = document.getElementById('inputAddress').value.trim();
  let valid = true;

  if (!name || name.length < 2) {
    setError('err-name', 'Please enter your full name.');
    document.getElementById('group-name').classList.add('has-error');
    valid = false;
  }
  if (!/^\d{10}$/.test(phone)) {
    setError('err-phone', 'Please enter a valid 10-digit mobile number.');
    document.getElementById('group-phone').classList.add('has-error');
    valid = false;
  }
  if (!address || address.length < 5) {
    setError('err-address', 'Please enter your address.');
    document.getElementById('group-address').classList.add('has-error');
    valid = false;
  }
  return valid;
}

// ── REGISTER FORM ─────────────────────────────────────────────────────
document.getElementById('registerBtn').addEventListener('click', async () => {
  if (!validateForm()) return;

  const name = document.getElementById('inputName').value.trim();
  const phone = document.getElementById('inputPhone').value.trim();
  const address = document.getElementById('inputAddress').value.trim();

  currentUser = { name, phone, address };

  showLoading('loadingOverlay');

  try {
    // Apps Script doGet handles checkPhone via query param
    const res = await fetch(`${SHEET_URL}?action=checkPhone&phone=${encodeURIComponent(phone)}`);
    const data = await res.json();
    hideLoading('loadingOverlay');

    if (data.status === 'duplicate') {
      showScreen('screen-duplicate');
    } else {
      showScreen('screen-q1');
    }
  } catch (err) {
    hideLoading('loadingOverlay');
    console.warn('Duplicate check failed, proceeding:', err);
    // If API fails during dev, just proceed
    showScreen('screen-q1');
  }
});

// ── QUIZ Q1 ───────────────────────────────────────────────────────────
document.getElementById('q1Yes').addEventListener('click', () => showScreen('screen-q2'));
document.getElementById('q1No').addEventListener('click', () => {
  document.getElementById('jokeModal').classList.remove('hidden');
});
document.getElementById('jokeModalYesBtn').addEventListener('click', () => {
  document.getElementById('jokeModal').classList.add('hidden');
  showScreen('screen-q2');
});

// ── QUIZ Q2 ───────────────────────────────────────────────────────────
document.getElementById('q2Yes').addEventListener('click', () => {
  // Show name on congrats screen
  document.getElementById('congratsName').textContent = currentUser.name.split(' ')[0] + '!';
  showScreen('screen-congrats');
});
document.getElementById('q2No').addEventListener('click', () => showScreen('screen-wrong'));
document.getElementById('wrongRetryBtn').addEventListener('click', () => showScreen('screen-q1'));

// ── REWARD SELECTION ──────────────────────────────────────────────────
// Note: Coupon codes are NOT shown here, only on the final screen
document.getElementById('rewardSolar').addEventListener('click', () => selectReward('solar'));
document.getElementById('rewardBattery').addEventListener('click', () => selectReward('battery'));

async function selectReward(type) {
  selectedReward = type === 'solar' ? '☀️ Solar Discount – ₹5,100 OFF' : '🔋 Battery Discount – ₹501 OFF';
  selectedCoupon = type === 'solar' ? 'KAWAR5100' : 'KAWAR501';

  // Populate coupon screen (show immediately, then confirm from server response)
  document.getElementById('couponRewardLabel').textContent = selectedReward;
  document.getElementById('couponCodeText').textContent = selectedCoupon;
  document.getElementById('couponName').textContent = currentUser.name;
  document.getElementById('couponPhone').textContent = currentUser.phone;

  showScreen('screen-coupon');
  showLoading('couponLoadingOverlay');

  // Fire celebration
  setTimeout(launchCelebration, 300);

  // Save to Google Sheets
  // Apps Script doPost: default action = register, expects rewardOption = 'solar' | 'battery'
  try {
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' }, // avoid CORS preflight
      body: JSON.stringify({
        name: currentUser.name,
        phone: currentUser.phone,
        address: currentUser.address,
        rewardOption: type  // 'solar' or 'battery' — Apps Script generates coupon code
      })
    });
    const data = await res.json();
    if (data.status === 'success' && data.couponCode) {
      // Use the authoritative coupon code from the server
      selectedCoupon = data.couponCode;
      document.getElementById('couponCodeText').textContent = selectedCoupon;
    } else if (data.status === 'duplicate') {
      // Edge case: race condition, phone already registered
      console.warn('Duplicate detected on save:', data.message);
    } else if (data.status === 'error') {
      console.error('Save error from server:', data.message);
    }
  } catch (err) {
    console.warn('Could not save to sheet:', err);
  }

  hideLoading('couponLoadingOverlay');
}

// ── COPY COUPON ───────────────────────────────────────────────────────
document.getElementById('copyCouponBtn').addEventListener('click', () => {
  const code = document.getElementById('couponCodeText').textContent;
  navigator.clipboard.writeText(code).then(() => {
    const btn = document.getElementById('copyCouponBtn');
    const orig = btn.innerHTML;
    btn.innerHTML = '✅ Copied!';
    btn.style.color = '#34D399';
    setTimeout(() => { btn.innerHTML = orig; btn.style.color = ''; }, 2000);
  });
});

// ── DUPLICATE BACK ────────────────────────────────────────────────────
document.getElementById('duplicateBackBtn').addEventListener('click', () => showScreen('screen-register'));

// ── ADMIN PANEL ───────────────────────────────────────────────────────
let adminFailCount = 0;
let adminLocked = false;
let adminLockInterval = null;

document.getElementById('adminGearBtn').addEventListener('click', () => {
  // reset login UI each time we open
  document.getElementById('adminLoginSection').style.display = '';
  document.getElementById('adminDashboard').classList.add('hidden');
  document.getElementById('adminPasswordInput').value = '';
  setError('err-adminPass', '');
  resetDots();
  showScreen('screen-admin');
});

document.getElementById('closeAdminBtn').addEventListener('click', () => showScreen('screen-register'));

// Login
document.getElementById('adminLoginBtn').addEventListener('click', handleAdminLogin);
document.getElementById('adminPasswordInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAdminLogin();
});

function handleAdminLogin() {
  if (adminLocked) return;

  const input = document.getElementById('adminPasswordInput').value;
  if (input === ADMIN_PASSWORD) {
    adminFailCount = 0;
    resetDots();
    document.getElementById('adminLoginSection').style.display = 'none';
    document.getElementById('adminDashboard').classList.remove('hidden');
  } else {
    adminFailCount++;
    markDot(adminFailCount);
    setError('err-adminPass', `Wrong password. ${3 - adminFailCount} attempt(s) left.`);
    document.getElementById('adminPasswordInput').value = '';
    document.getElementById('adminPasswordInput').focus();

    if (adminFailCount >= 3) {
      lockAdmin();
    }
  }
}

function lockAdmin() {
  adminLocked = true;
  adminFailCount = 0;
  let remaining = 30;

  const lockNotice = document.getElementById('lockNotice');
  const loginBtn = document.getElementById('adminLoginBtn');
  const passInput = document.getElementById('adminPasswordInput');

  lockNotice.classList.remove('hidden');
  loginBtn.disabled = true;
  loginBtn.style.opacity = '0.4';
  passInput.disabled = true;
  setError('err-adminPass', '');

  document.getElementById('lockCountdown').textContent = remaining;
  resetDots();

  adminLockInterval = setInterval(() => {
    remaining--;
    document.getElementById('lockCountdown').textContent = remaining;
    if (remaining <= 0) {
      clearInterval(adminLockInterval);
      adminLocked = false;
      lockNotice.classList.add('hidden');
      loginBtn.disabled = false;
      loginBtn.style.opacity = '';
      passInput.disabled = false;
      passInput.focus();
    }
  }, 1000);
}

function markDot(count) {
  for (let i = 1; i <= 3; i++) {
    const dot = document.getElementById(`dot${i}`);
    if (dot) dot.classList.toggle('used', i <= count);
  }
}
function resetDots() {
  for (let i = 1; i <= 3; i++) {
    const dot = document.getElementById(`dot${i}`);
    if (dot) dot.classList.remove('used');
  }
}

// Sync leads
document.getElementById('syncLeadsBtn').addEventListener('click', loadAdminLeads);

async function loadAdminLeads() {
  showLoading('adminLoadingOverlay');
  try {
    // Apps Script doGet: ?action=getAll&adminKey=SECRET
    const res = await fetch(`${SHEET_URL}?action=getAll&adminKey=${encodeURIComponent(ADMIN_KEY)}`);
    const data = await res.json();
    hideLoading('adminLoadingOverlay');
    if (data.status === 'error') {
      document.getElementById('adminTableBody').innerHTML =
        `<tr><td colspan="9" class="table-empty">⚠️ Server error: ${escHtml(data.message)}</td></tr>`;
      return;
    }
    // Apps Script returns { status, rows: [[timestamp,name,phone,address,reward,coupon,redeemed],...] }
    const leads = (data.rows || []).map(r => ({
      timestamp: r[0], name: r[1], phone: r[2],
      address: r[3], reward: r[4], coupon: r[5], redeemed: r[6]
    }));
    renderAdminTable(leads);
  } catch (err) {
    hideLoading('adminLoadingOverlay');
    document.getElementById('adminTableBody').innerHTML =
      '<tr><td colspan="9" class="table-empty">⚠️ Could not load data. Check your Apps Script URL.</td></tr>';
  }
}

function renderAdminTable(leads) {
  const total = leads.length;
  const redeemed = leads.filter(l => l.redeemed === 'Yes' || l.redeemed === true).length;
  document.getElementById('adminStats').innerHTML =
    `<strong>${total}</strong> total &nbsp;·&nbsp; <strong style="color:#34D399">${redeemed}</strong> redeemed`;

  const tbody = document.getElementById('adminTableBody');
  if (!leads.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="table-empty">No leads found.</td></tr>';
    return;
  }

  tbody.innerHTML = leads.map((l, i) => {
    const isRedeemed = l.redeemed === 'Yes' || l.redeemed === true;
    const badge = isRedeemed
      ? '<span class="badge-redeemed">✅ Redeemed</span>'
      : '<span class="badge-pending">⏳ Pending</span>';
    const actionBtn = isRedeemed
      ? '<button class="btn-redeem-admin redeemed" disabled>Redeemed</button>'
      : `<button class="btn-redeem-admin" onclick="markRedeemed('${l.phone}', this)">Mark Redeemed</button>`;
    return `
      <tr>
        <td>${i + 1}</td>
        <td>${escHtml(l.name || '')}</td>
        <td>${escHtml(l.phone || '')}</td>
        <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis">${escHtml(l.address || '')}</td>
        <td>${escHtml(l.reward || '')}</td>
        <td><strong style="color:#A78BFA">${escHtml(l.coupon || '')}</strong></td>
        <td>${escHtml(l.timestamp || '')}</td>
        <td>${badge}</td>
        <td>${actionBtn}</td>
      </tr>`;
  }).join('');
}

// Admin mark as redeemed
window.markRedeemed = async function (phone, btn) {
  btn.disabled = true;
  btn.textContent = '…';
  try {
    // Apps Script doPost: action = 'redeem'
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' }, // avoid CORS preflight
      body: JSON.stringify({ action: 'redeem', phone })
    });
    const data = await res.json();
    if (data.status === 'success' || data.status === 'not_found') {
      btn.textContent = 'Redeemed';
      btn.classList.add('redeemed');
      // Update badge in same row
      const row = btn.closest('tr');
      const cell = row.querySelector('td:nth-child(8)');
      if (cell) cell.innerHTML = '<span class="badge-redeemed">✅ Redeemed</span>';
    } else {
      throw new Error(data.message || 'Unknown error');
    }
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Mark Redeemed';
    alert('Could not update: ' + err.message);
  }
};

// Admin search
document.getElementById('adminSearch').addEventListener('input', function () {
  const q = this.value.toLowerCase();
  document.querySelectorAll('#adminTableBody tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
});

// ── UTILS ─────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
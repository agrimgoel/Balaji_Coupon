// ============================================================
// SHREE BALAJI INVERTER & BATTERY — Google Apps Script
// File: google-apps-script.gs
// Deploy as Web App:
//   Execute as: Me
//   Who has access: Anyone
// ============================================================

var SHEET_NAME = 'Leads';
var ADMIN_KEY  = 'BALAJI_ADMIN_SECRET_KEY_2024'; // Must match CONFIG.ADMIN_KEY in app.js

// Column indices (1-based for Sheets, 0-based for array access)
var COL_TIMESTAMP = 1;
var COL_NAME      = 2;
var COL_PHONE     = 3;
var COL_ADDRESS   = 4;
var COL_REWARD    = 5;
var COL_COUPON    = 6;
var COL_REDEEMED  = 7;

// ============================================================
// BUILD JSON RESPONSE
// NOTE: ContentService.TextOutput does NOT support setHeader().
// CORS is handled automatically by Google's servers when the
// Web App is deployed with "Who has access: Anyone".
// ============================================================
function buildJson(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// doGet — Handles:
//   ?action=checkPhone&phone=XXXXXXXXXX   → duplicate check
//   ?action=getAll&adminKey=SECRET        → admin fetch all rows
// ============================================================
function doGet(e) {
  var params = e.parameter || {};
  var action = params.action || '';

  try {
    if (action === 'checkPhone') {
      var phone = params.phone || '';
      if (!phone) {
        return buildJson({ status: 'error', message: 'Phone is required' });
      }
      var exists = phoneExists(phone);
      return buildJson({ status: exists ? 'duplicate' : 'ok' });

    } else if (action === 'getAll') {
      var adminKey = params.adminKey || '';
      if (adminKey !== ADMIN_KEY) {
        return buildJson({ status: 'error', message: 'Unauthorized' });
      }
      var rows = getAllRows();
      return buildJson({ status: 'success', rows: rows });

    } else {
      return buildJson({ status: 'error', message: 'Unknown action' });
    }
  } catch (err) {
    return buildJson({ status: 'error', message: err.message });
  }
}

// ============================================================
// doPost — Handles:
//   { name, phone, address, rewardOption }   → register lead
//   { action: 'redeem', phone }              → mark as redeemed
// ============================================================
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var action  = payload.action || 'register';

    if (action === 'redeem') {
      var phone = payload.phone || '';
      if (!phone) {
        return buildJson({ status: 'error', message: 'Phone required for redeem' });
      }
      var redeemed = markAsRedeemed(phone);
      return buildJson({
        status:  redeemed ? 'success' : 'not_found',
        message: redeemed ? 'Coupon marked as redeemed' : 'Phone number not found'
      });

    } else {
      // Default: register new lead
      var name    = payload.name         || '';
      var phone   = payload.phone        || '';
      var address = payload.address      || '';
      var reward  = payload.rewardOption || '';

      if (!name || !phone || !address || !reward) {
        return buildJson({ status: 'error', message: 'Missing required fields' });
      }
      if (phoneExists(phone)) {
        return buildJson({ status: 'duplicate', message: 'This phone number has already been registered.' });
      }

      var couponCode = (reward === 'solar') ? 'KAWAR5100' : 'KAWAR501';
      var timestamp  = new Date().toISOString();
      appendRow([timestamp, name, phone, address, reward, couponCode, 'No']);
      sendAdminNotification(name, phone, address, reward, couponCode);

      return buildJson({
        status:     'success',
        message:    'Registration successful',
        couponCode: couponCode,
        timestamp:  timestamp
      });
    }
  } catch (err) {
    return buildJson({ status: 'error', message: 'Server error: ' + err.message });
  }
}

// ============================================================
// SHEET HELPERS
// ============================================================
function getSheet() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Timestamp', 'Name', 'Phone', 'Address', 'Selected Reward', 'Coupon Code', 'Redeemed']);

    var headerRange = sheet.getRange(1, 1, 1, 7);
    headerRange.setBackground('#8B0000');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setFontWeight('bold');
    headerRange.setFontSize(11);
    sheet.setFrozenRows(1);

    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidth(2, 140);
    sheet.setColumnWidth(3, 120);
    sheet.setColumnWidth(4, 220);
    sheet.setColumnWidth(5, 110);
    sheet.setColumnWidth(6, 120);
    sheet.setColumnWidth(7, 90);
  }
  return sheet;
}

function appendRow(rowData) {
  var sheet   = getSheet();
  sheet.appendRow(rowData);
  var lastRow = sheet.getLastRow();
  var range   = sheet.getRange(lastRow, 1, 1, 7);
  if (lastRow % 2 === 0) {
    range.setBackground('#1a0000');
  } else {
    range.setBackground('#0D0000');
  }
  range.setFontColor('#FFFFFF');
}

function phoneExists(phone) {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][COL_PHONE - 1]).trim() === String(phone).trim()) {
      return true;
    }
  }
  return false;
}

function markAsRedeemed(phone) {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][COL_PHONE - 1]).trim() === String(phone).trim()) {
      var cell = sheet.getRange(i + 1, COL_REDEEMED);
      cell.setValue('Yes');
      cell.setBackground('#006600');
      cell.setFontColor('#FFFFFF');
      return true;
    }
  }
  return false;
}

function getAllRows() {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  return data.slice(1).reverse(); // newest first
}

// ============================================================
// ADMIN EMAIL NOTIFICATION
// ============================================================
function sendAdminNotification(name, phone, address, reward, couponCode) {
  try {
    var adminEmail = Session.getActiveUser().getEmail();
    var subject    = '🔥 New Lead: ' + name + ' | Shree Balaji Inverter & Battery';
    var body = [
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      '✅ NEW LEAD REGISTERED',
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      '',
      '👤 Name:    ' + name,
      '📱 Phone:   ' + phone,
      '📍 Address: ' + address,
      '🎁 Reward:  ' + reward.toUpperCase(),
      '🏷️ Coupon:  ' + couponCode,
      '🕐 Time:    ' + new Date().toLocaleString('en-IN'),
      '',
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      'View all leads: https://docs.google.com/spreadsheets/d/' + SpreadsheetApp.getActiveSpreadsheet().getId(),
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');
    MailApp.sendEmail(adminEmail, subject, body);
  } catch (err) {
    Logger.log('Email notification failed: ' + err.message);
  }
}

// ============================================================
// SETUP — Run once manually to create the Leads sheet
// ============================================================
function setupSheet() {
  getSheet();
  Logger.log('✅ Sheet setup complete. Sheet name: ' + SHEET_NAME);
}

// ============================================================
// TEST — Run manually from the Apps Script editor
// ============================================================
function testDoPost() {
  var mockEvent = {
    postData: {
      contents: JSON.stringify({
        name:         'Test User',
        phone:        '9999999999',
        address:      '123 Test Street, Test City, India',
        rewardOption: 'solar'
      })
    }
  };
  var result = doPost(mockEvent);
  Logger.log(result.getContent());
}

const TIMEZONE = 'Africa/Lagos';
const MAX_BODY_BYTES = 20 * 1024;
const MAX_ANSWER_LENGTH = 2000;
const ADMIN_PASSWORDS = {
  'DrDavidOgbueli#pastor456': 'pastor',
  'DrDavidOgbueli#leadership123': 'leadership',
  'DrDavidOgbueli': 'team'
};

const HEADERS = {
  online: ['date', 'joined', 'rating', 'quality', 'length', 'clarity', 'favourite', 'again', 'fix', 'name'],
  anonymous: ['date', 'message', 'topic', 'audience', 'contact'],
  general: ['date', 'about', 'rating', 'working', 'improve', 'followup', 'contact']
};

/**
 * Health check endpoint.
 * @return {GoogleAppsScript.Content.TextOutput}
 */
function doGet() {
  return jsonResponse({ ok: true });
}

/**
 * Accepts feedback JSON payloads and appends one row to the matching sheet tab.
 * @param {GoogleAppsScript.Events.DoPost} e
 * @return {GoogleAppsScript.Content.TextOutput}
 */
function doPost(e) {
  const raw = e && e.postData && typeof e.postData.contents === 'string'
    ? e.postData.contents
    : '';

  if (!raw || Utilities.newBlob(raw).getBytes().length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Invalid or oversized request' });
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Invalid JSON' });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse({ ok: false, error: 'Invalid payload' });
  }

  if (payload.action === 'list') {
    return handleAdminList(payload.password);
  }

  // Honeypot: silently succeed without saving if filled
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ ok: true });
  }

  const formId = typeof payload.form === 'string' ? payload.form : '';
  if (!Object.prototype.hasOwnProperty.call(HEADERS, formId)) {
    return jsonResponse({ ok: false, error: 'Unknown form' });
  }

  const answers = payload.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return jsonResponse({ ok: false, error: 'Invalid answers' });
  }

  const headers = HEADERS[formId];
  const dateOnly = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const row = headers.map((col) => {
    if (col === 'date') {
      return dateOnly;
    }
    return sanitizeCell(answers[col]);
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(formId);
    if (!sheet) {
      sheet = ss.insertSheet(formId);
      sheet.appendRow(headers);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }

  return jsonResponse({ ok: true });
}

/**
 * Formats an answer value as a safe, bounded spreadsheet cell string.
 * @param {*} value
 * @return {string}
 */
function sanitizeCell(value) {
  if (value === undefined || value === null) {
    return '';
  }

  let str = Array.isArray(value)
    ? value.map((item) => (item === undefined || item === null ? '' : String(item))).join(', ')
    : String(value);

  if (str.length > MAX_ANSWER_LENGTH) {
    str = str.slice(0, MAX_ANSWER_LENGTH);
  }

  if (/^[=+\-@]/.test(str)) {
    str = "'" + str;
  }

  return str;
}

/**
 * Checks whether an anonymous submission's audience is visible to the caller's role.
 * @param {string} role
 * @param {string} audience
 * @return {boolean}
 */
function canViewAnonymous(role, audience) {
  if (role === 'pastor') {
    return true;
  }
  if (role === 'leadership') {
    return audience === 'Leadership team' || audience === 'Anyone on the team';
  }
  return audience === 'Anyone on the team';
}

/**
 * Returns saved submissions filtered by the caller's password role.
 * @param {*} password
 * @return {GoogleAppsScript.Content.TextOutput}
 */
function handleAdminList(password) {
  const role = typeof password === 'string' && Object.prototype.hasOwnProperty.call(ADMIN_PASSWORDS, password)
    ? ADMIN_PASSWORDS[password]
    : '';
  if (!role) {
    return jsonResponse({ ok: false, error: 'Incorrect password' });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const forms = {};

  Object.keys(HEADERS).forEach((formId) => {
    const headers = HEADERS[formId];
    const sheet = ss.getSheetByName(formId);
    if (!sheet || sheet.getLastRow() <= 1) {
      forms[formId] = [];
      return;
    }

    const values = sheet.getDataRange().getValues();
    const rows = [];
    // Skip header row (index 0); return newest first
    for (let r = values.length - 1; r >= 1; r--) {
      const item = {};
      headers.forEach((col, c) => {
        let cell = values[r][c];
        if (col === 'date' && cell instanceof Date) {
          cell = Utilities.formatDate(cell, TIMEZONE, 'yyyy-MM-dd');
        } else if (cell === undefined || cell === null) {
          cell = '';
        } else {
          cell = String(cell);
        }
        item[col] = cell;
      });
      if (formId === 'anonymous' && !canViewAnonymous(role, item.audience)) {
        continue;
      }
      rows.push(item);
    }
    forms[formId] = rows;
  });

  return jsonResponse({ ok: true, role: role, forms: forms });
}

/**
 * Builds a JSON ContentService response.
 * @param {Object} data
 * @return {GoogleAppsScript.Content.TextOutput}
 */
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

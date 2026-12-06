const TIMEZONE = 'Africa/Lagos';
const MAX_BODY_BYTES = 20 * 1024;
const MAX_ANSWER_LENGTH = 2000;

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
 * Builds a JSON ContentService response.
 * @param {Object} data
 * @return {GoogleAppsScript.Content.TextOutput}
 */
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

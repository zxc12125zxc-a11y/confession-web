/**
 * Google Apps Script Web App สำหรับรับคำตอบจากเว็บบอกชอบลง Google Sheet ส่วนตัว
 *
 * วิธีติดตั้ง: ดูไฟล์ GOOGLE_SHEETS_SETUP.md
 * ความปลอดภัย:
 * - ไม่มีการเปิด endpoint อ่านคำตอบสาธารณะ (doGet ส่งกลับแค่สถานะ ok)
 * - ตรวจสอบ enum คำตอบ (yes / maybe) และจำกัดความยาวข้อความ <= 280 ตัวอักษร
 * - ป้องกัน Formula Injection ใน Google Sheets (=, +, -, @ นำหน้า)
 */

const SHEET_NAME = 'Responses';
const MAX_NOTE_LENGTH = 280;
const ALLOWED_ANSWERS = { yes: 'ชอบเหมือนกัน', maybe: 'ขอคิดดูก่อนนะ' };

function sanitizeCell(value) {
  const str = String(value == null ? '' : value).trim();
  // ป้องกัน Spreadsheet Formula Injection
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['เวลา (ไทย)', 'Card ID', 'คำตอบ', 'ข้อความที่เขียน', 'รหัสคำตอบ']);
    sheet.getRange(1, 1, 1, 5).setFontWeight('bold');
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

// Healthcheck เท่านั้น — ห้ามส่งรายการคำตอบกลับออกไป เพื่อความเป็นส่วนตัวของเจ้าของ Sheet
function doGet() {
  return jsonResponse({ ok: true, service: 'confession-web-collector' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(rawBody);

    const cardId = sanitizeCell(data.card_id || 'default').slice(0, 64);
    const rawAnswer = String(data.answer || '').trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_ANSWERS, rawAnswer)) {
      return jsonResponse({ ok: false, error: 'invalid answer' });
    }

    const rawNote = String(data.reply_note || '').trim();
    if (rawNote.length > MAX_NOTE_LENGTH) {
      return jsonResponse({ ok: false, error: 'reply_note too long' });
    }

    const sheet = getOrCreateSheet();
    const timestamp = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');

    sheet.appendRow([
      timestamp,
      cardId,
      ALLOWED_ANSWERS[rawAnswer],
      sanitizeCell(rawNote),
      rawAnswer,
    ]);

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'bad request' });
  } finally {
    lock.releaseLock();
  }
}

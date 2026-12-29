PASS

# QA & Security Report — เว็บบอกชอบ (`confession-web`, Round 2)

- **QA Round:** 2 / 3
- **Verdict:** `PASS`
- **Changes Verified (Gate 2 Revision):**
  1. อัปเดตข้อความ/หัวข้อ/ชื่อผู้รับ-ผู้ส่งใน `backend/db.py`, `frontend/index.html`, `frontend/app.js` และ Preview
  2. อัปเกรดดีไซน์ซองจดหมาย (ริบบิ้นฟ้าพาสเทล + ตราประทับหัวใจ) และกรอบจดหมายด้านใน
  3. เพิ่มภาพประกอบสีน้ำกระต่ายน้อยที่ `/assets/bunny_letter.jpg` และฝังลง Preview HTML แบบ Self-contained
  4. ปรับลูกเล่นปุ่ม **"ขอคิดดูก่อนนะ"** ให้หนีเมาส์/นิ้วภายในกรอบอย่างสุภาพ 4 ครั้ง (พร้อมขยายปุ่มชมพูทีละนิด) แล้วหยุดนิ่งให้กดยืนยันได้จริง

## 1. Automated Tests & Syntax Checks
- `PYTHONPATH=. python3 -m unittest discover -s tests -v`: **4 / 4 PASS** (`2.259s`)
  - Including static binary check on `/assets/bunny_letter.jpg` (`200 OK`, `image/jpeg`)
  - Note: Fixed test helper `_request()` in Round 2 to safely decode JPEG bytes (`errors="replace"`).
- `node --check frontend/app.js`: **PASS**

## 2. Security Scan
- **XSS Protection:** `CLEAN` — zero `innerHTML`; strict `textContent` rendering
- **SQL Injection:** `CLEAN` — parameterized SQLite queries throughout
- **Secrets Scan:** `CLEAN` — no hardcoded keys, no `.env` file
- **CSP & Headers:** `PASS` — `img-src 'self' data:;`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`

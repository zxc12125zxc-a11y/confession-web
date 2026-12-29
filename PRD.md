# Product Requirements Document (PRD) — เว็บบอกชอบ (Rev 2)

> ปรับปรุงตามผล Gate 1 จากผู้ใช้ (Rev 2)

## 1. ภาพรวม (Overview)
เว็บไซต์บอกชอบสไตล์ **พาสเทลสดใส น่ารักขี้เล่น (ชมพูอ่อน + ฟ้าครีม)** แบบ Full-Stack เบาๆ ใช้ Frontend HTML/CSS/JS เชื่อมต่อ **Backend Python + SQLite** เพื่อบันทึกการ์ดและคำตอบจริง

## 2. ฟีเจอร์หลักที่อนุมัติขอบเขต (In Scope)
- **FR-1 ซองจดหมายเปิดตัวพร้อมอนิเมชัน:** หน้าแรกเป็นซองจดหมายพาสเทลน่ารัก กดแล้วฝาซองเปิดและการ์ดข้อความเลื่อนออกมาอย่างนุ่มนวล
- **FR-2 ข้อความบอกชอบ & ปุ่มคำตอบแบบขี้เล่นสุภาพ:**
  - ปุ่ม **"ชอบเหมือนกัน"** → ปล่อย Confetti/กลีบหัวใจ + บันทึกคำตอบ `yes` ลงฐานข้อมูล SQLite พร้อมหน้าสรุปคำตอบน่ารัก
  - ปุ่ม **"ขอคิดดูก่อนนะ"** → แสดงข้อความน่ารักสุภาพ ไม่กดดัน (และถ้ากดซ้ำหรือยืนยัน จะบันทึก `maybe` พร้อมข้อความตอบกลับเล็กๆ ได้)
- **FR-3 เพลงบรรเลงเบาๆ (Web Audio API):** สร้างทำนอง Music-box / Lo-fi เบาๆ ในเบราว์เซอร์โดยไม่ต้องใช้ไฟล์เสียงภายนอก มีปุ่มเปิด-ปิดชัดเจน (ค่าเริ่มต้นปิดจนกว่าผู้ใช้จะกด ตามนโยบาย Autoplay ของเบราว์เซอร์)
- **FR-4 Backend Python + SQLite:** เก็บข้อมูลการ์ดและบันทึกคำตอบลงไฟล์ SQLite ตาม `schema.sql` พร้อม Validation และ Parameterized Queries

## 3. สิ่งที่อยู่นอกขอบเขต (Out of Scope — ตัดออกตาม Gate 1)
- การ์ดเหตุผลแบบกดพลิกทีละใบ
- หน้าปรับแต่งสร้างลิงก์แชร์ผ่าน URL Query
- ระบบล็อกอิน สมาชิก หรือระบบชำระเงิน

## 4. ข้อกำหนดด้านคุณภาพและความปลอดภัย (NFRs)
- **NFR-1 XSS & SQLi Safety:** Escape ข้อมูลทั้งหมดด้วย `textContent` และใช้ Parameterized SQL (`?`) ทุก Query
- **NFR-2 Input Validation:** ตรวจชนิดคำตอบ (`yes` / `maybe`), จำกัดความยาว `reply_note` (ไม่เกิน 280 ตัวอักษร)
- **NFR-3 Responsive & Accessibility:** รองรับจอมือถือ 360px+, ปุ่มขนาดกดง่าย, รองรับคีย์บอร์ด และเคารพ `prefers-reduced-motion`
- **NFR-4 No Secrets:** ใช้ Environment Variable (`PORT`, `DATABASE_URL`) และให้ `.env.example` เท่านั้น

## 5. เกณฑ์การยอมรับงาน (Acceptance Criteria)
1. กดเปิดซองจดหมาย → เปิด/ปิดเพลง Web Audio API → กดตอบรับหรือขอคิดดูก่อนได้ไหลลื่น
2. API `GET /api/card`, `POST /api/responses`, `GET /api/responses` และ `GET /health` ทำงานจริงและบันทึกลง SQLite
3. Automated Tests ฝั่ง Backend + Security Check (XSS, SQLi, Secret scan) ผ่านทั้งหมด และ `QA_REPORT.md` ขึ้นต้นด้วย `PASS`

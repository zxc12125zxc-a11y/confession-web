# คู่มือส่งมอบโปรเจกต์ — เว็บบอกชอบ (`confession-web`)

สรุปผลการดำเนินงานครบสายพาน **Multi-Agent 6 ตำแหน่ง** พร้อม Gate 1 (Rev 2) และ Gate 2 (Rev 2) อนุมัติเรียบร้อยแล้ว

## 1. ภาพรวมไฟล์ส่งมอบ (Artifacts)
- `PRD.md` — ขอบเขตงานและเกณฑ์ยอมรับ (Rev 2)
- `tasks.json` — แผนงานครบทั้ง 6 บทบาท (สถานะ `completed`)
- `ARCHITECTURE.md` & `schema.sql` — สถาปัตยกรรม, API Contract และโครงสร้าง SQLite
- `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`, `frontend/assets/bunny_letter.jpg` — หน้าเว็บพาสเทลชมพูอ่อน-ฟ้าครีม พร้อมซองจดหมาย 3D, ภาพประกอบสีน้ำกระต่ายน้อย, เพลงบรรเลง Web Audio API และปุ่ม **"ขอคิดดูก่อนนะ"** ที่หนีเมาส์/นิ้วได้ 4 ครั้งก่อนหยุดให้กดจริง
- `backend/db.py`, `backend/app.py`, `.env.example` — REST API ด้วย Python 3.12 + SQLite (ไม่ต้องลงแพ็กเกจเพิ่ม)
- `tests/test_app.py` — Automated API & security tests
- `QA_REPORT.md` — รายงาน QA Round 2 (`PASS`)
- `Dockerfile` — Container สำหรับดีพอยจริง (non-root user)

## 2. วิธีรันใช้งานบนเครื่องตัวเอง
```bash
cd confession-web
python3 -m backend.app
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:8000` (ระบบจะสร้างไฟล์ SQLite ที่ `./data/confession.db` อัตโนมัติและ Seed การ์ดเริ่มต้นให้ทันที)

## 3. วิธีรันด้วย Docker
```bash
cd confession-web
docker build -t confession-web:2.0 .
docker run --rm -p 8000:8000 -v "$(pwd)/data:/app/data" confession-web:2.0
```

## 4. Environment Variables (ชื่อตัวแปรเท่านั้น)
| ตัวแปร | ค่าเริ่มต้น | หน้าที่ |
| :--- | :--- | :--- |
| `PORT` | `8000` | พอร์ตที่เซิร์ฟเวอร์เปิดรับการเชื่อมต่อ |
| `HOST` | `0.0.0.0` | Host interface |
| `DATABASE_URL` | `./data/confession.db` | พาธไฟล์ฐานข้อมูล SQLite |

## 5. วิธีแก้ข้อความบอกชอบเริ่มต้น
แก้ไขค่า `DEFAULT_CARD` ใน `backend/db.py` (หากเคยรันแล้ว ให้ลบ `data/confession.db` หรือรัน `UPDATE confession_cards` เพื่ออัปเดตข้อความในการ์ด `default`)

## 6. การทดสอบและ Smoke Test
```bash
PYTHONPATH=. python3 -m unittest discover -s tests -v
curl -fsS http://localhost:8000/health
curl -fsS http://localhost:8000/api/card
```

## 7. แผนย้อนกลับ (Rollback Plan)
- เก็บสำรองไฟล์ `data/confession.db` ก่อนอัปเดตเวอร์ชันใหม่ทุกครั้ง
- หากเวอร์ชันใหม่มีปัญหา ให้สลับกลับไปใช้ Docker Image แท็กเดิมและคืนไฟล์ฐานข้อมูลจากชุดสำรอง

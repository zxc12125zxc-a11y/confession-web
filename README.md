# เว็บบอกชอบ (`confession-web`)

เว็บไซต์บอกชอบโทนพาสเทลชมพูอ่อน-ฟ้าครีม สร้างด้วยสายพาน **Multi-Agent 6 ตำแหน่ง** (PM → Architect → Gate 1 → Frontend/Backend → QA → Gate 2 → DevOps)

- **ลิงก์เว็บออนไลน์ (GitHub Pages):** https://zxc12125zxc-a11y.github.io/confession-web/
- **ฟีเจอร์หลัก:**
  - ซองจดหมายพาสเทลพร้อมริบบิ้นและอนิเมชันเปิดอ่าน 3D
  - ภาพประกอบสีน้ำกระต่ายน้อยถือจดหมาย (`frontend/assets/bunny_letter.jpg`)
  - เพลงบรรเลงเบาๆ ด้วย Web Audio API (เปิด-ปิดได้)
  - ปุ่ม **"ชอบเหมือนกัน"** และปุ่ม **"ขอคิดดูก่อนนะ"** ที่กระโดดหนีอย่างสุภาพ 4 ครั้งก่อนหยุดให้กดจริง
  - รองรับทั้งโหมด **Static (GitHub Pages + Google Sheets Collector)** และโหมด **Full-Stack (Python 3.12 + SQLite)**

## ดูคำตอบที่คนอื่นเขียนมา (Google Sheets ฟรี)
ดูขั้นตอนตั้งค่าใน [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md) (ใช้ไฟล์ [`apps-script/Code.gs`](./apps-script/Code.gs)) เพื่อรับคำตอบเข้า Google Sheet ส่วนตัวของคุณคนเดียวได้ทันที

## วิธีรันแบบ Full-Stack (Python + SQLite)

```bash
python3 -m backend.app
```
เปิดเบราว์เซอร์ที่ `http://localhost:8000` (ดูรายละเอียดเพิ่มใน [HANDOVER.md](./HANDOVER.md))

## วิธีรันด้วย Docker

```bash
docker build -t confession-web:2.0 .
docker run --rm -p 8000:8000 -v "$(pwd)/data:/app/data" confession-web:2.0
```

## รันชุดทดสอบ

```bash
PYTHONPATH=. python3 -m unittest discover -s tests -v
```

# System Architecture — เว็บบอกชอบ (Rev 2)

## 1. Tech Stack
- **Frontend:** Vanilla HTML5 + CSS3 (Playful pastel palette: soft blush pink + sky cream, micro-animations) + Vanilla JS (ES2020) + **Web Audio API** (synthesized gentle music-box melody, toggleable)
- **Backend:** Python 3.12 standard library `http.server` / JSON REST API (zero external dependency required to run!) serving both `/api/*` and static `frontend/`
- **Database:** SQLite (`sqlite3`) initialized automatically from `schema.sql` with seed card `default`
- **Testing:** Python `unittest` (API CRUD, validation, SQLi prevention, static headers, healthcheck)
- **Delivery:** Self-contained HTML preview artifact (interactive client preview with local fallback) **plus** runnable full-stack app under `/home/antigravity/confession-web/`

## 2. โครงสร้างโฟลเดอร์
```text
confession-web/
├── PRD.md
├── tasks.json
├── ARCHITECTURE.md
├── schema.sql
├── .env.example
├── Dockerfile
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── backend/
│   ├── __init__.py
│   ├── db.py                # SQLite init + parameterized CRUD helpers
│   └── app.py               # REST API + static file server + security headers
├── tests/
│   └── test_app.py          # Backend API + security tests
├── QA_REPORT.md
└── HANDOVER.md
```

## 3. REST API Contract

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Healthcheck (`{"status": "ok"}`) |
| `GET` | `/api/card` | ดึงการ์ดบอกชอบเริ่มต้น (`id='default'`) + จำนวนคำตอบล่าสุด |
| `POST` | `/api/responses` | บันทึกคำตอบ `{"card_id": "default", "answer": "yes" \| "maybe", "reply_note": "..."}` (Validate enum & length ≤ 280) |
| `GET` | `/api/responses` | ดึงประวัติคำตอบล่าสุด (สูงสุด 20 รายการ) |

## 4. Visual Palette & Motion Tokens
- **Soft Blush Pink:** `hsl(345, 85%, 92%)` / Accent `hsl(342, 72%, 62%)`
- **Sky Cream:** `hsl(202, 72%, 94%)` / Soft Butter Cream `hsl(42, 88%, 96%)`
- **Ink Text:** `hsl(338, 28%, 24%)` (high contrast on pastel surfaces)
- **Typography:** `Mali` (playful warm Thai display) + `IBM Plex Sans Thai` (crisp readable body)
- **Motion:** Envelope flap 3D rotate + floating letter reveal + gentle confetti hearts + `prefers-reduced-motion` respected

## 5. Security & Environment Variables
- Parameterized SQL (`?`) ทุก Query + `CHECK (answer IN ('yes', 'maybe'))` ใน SQLite
- Escape ทุกข้อมูลด้วย `textContent` (ห้าม `innerHTML` กับ input จาก API/ผู้ใช้)
- Security Headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`
- Env Vars (`.env.example`): `PORT=8000`, `DATABASE_URL=./data/confession.db`

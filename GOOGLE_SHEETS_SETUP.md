# คู่มือเชื่อมต่อ Google Sheets เพื่อดูคำตอบจากคนอื่น (ฟรี 100%)

เมื่อตั้งค่าตามขั้นตอนนี้เสร็จ คำตอบและข้อความที่คนอื่นกดส่งจากลิงก์ **GitHub Pages** (`https://zxc12125zxc-a11y.github.io/confession-web/`) จะเด้งเข้ามาบันทึกใน **Google Sheet ส่วนตัวของคุณคนเดียว** อัตโนมัติครับ

> **ความปลอดภัย & ความเป็นส่วนตัว:** โค้ด `apps-script/Code.gs` เปิดให้เฉพาะ **เขียนเพิ่มคำตอบใหม่ (`doPost`)** เท่านั้น ไม่มี Endpoint สำหรับดึงคำตอบทั้งหมดกลับออกไป (`doGet` ส่งคืนแค่ `{"ok": true}`) ดังนั้น **มีแค่คุณคนเดียวที่เปิดอ่าน Sheet ได้**

---

## ขั้นตอนตั้งค่า (ใช้เวลาประมาณ 2 นาที)

### 1) สร้าง Google Sheet ใหม่
1. ไปที่ https://sheets.new (หรือสร้าง Spreadsheet ใหม่ใน Google Drive ของคุณ)
2. ตั้งชื่อไฟล์ตามต้องการ เช่น `คำตอบเว็บบอกชอบ` *(ไม่จำเป็นต้องพิมพ์หัวตารางเอง สคริปต์จะสร้างชีต `Responses` พร้อมหัวตารางให้อัตโนมัติ)*

### 2) วางโค้ด Apps Script
1. ในหน้า Google Sheet กดเมนูด้านบน **ส่วนขยาย (Extensions) → Apps Script**
2. ลบโค้ดตัวอย่างเดิม (`function myFunction() {}`) ออกให้หมด
3. คัดลอกโค้ดทั้งหมดจากไฟล์ [`apps-script/Code.gs`](./apps-script/Code.gs) ไปวางแทนที่
4. กดปุ่ม **บันทึก (Save / Ctrl+S)**

### 3) Deploy เป็น Web App
1. กดปุ่ม **Deploy → New deployment** (มุมขวาบน)
2. ตรง **Select type** (รูปเฟือง) เลือก **Web app**
3. ตั้งค่าดังนี้:
   - **Description:** `confession-web collector`
   - **Execute as:** `Me` *(บัญชีของคุณ)*
   - **Who has access:** `Anyone` *(เพื่อให้คนที่เปิดลิงก์เว็บบอกชอบส่งคำตอบเข้ามาได้)*
4. กด **Deploy**
5. หากมีหน้าต่างขอสิทธิ์ (Authorize access) → กดบัญชีของคุณ → หากขึ้นเตือน *Google hasn't verified this app* ให้กด **Advanced → Go to ... (unsafe) → Allow** *(เป็นสคริปต์ที่คุณสร้างเองในบัญชีตัวเอง)*
6. คัดลอก **Web app URL** ที่ลงท้ายด้วย `/exec` (ตัวอย่าง: `https://script.google.com/macros/s/AKfycb.../exec`)

### 4) นำ URL มาใส่ในเว็บ (เลือกทำได้ 2 แบบ)
- **แบบง่ายที่สุด:** ส่ง Web app URL นั้นมาในแชทนี้ได้เลย เดี๋ยวผมใส่ลง `frontend/app.js` และ Push ขึ้น GitHub Pages ให้ทันที!
- **แบบแก้เองบน GitHub:**
  1. เปิดไฟล์ `frontend/app.js` ใน GitHub Repo → กดไอคอนรูปดินสอแก้ไข
  2. นำ URL ไปวางในบรรทัด:
     ```js
     const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';
     ```
  3. กด **Commit changes** รอ GitHub Actions อัปเดตประมาณ 20 วินาทีก็พร้อมใช้งาน!

---

## วิธีเปิดดูคำตอบ
เปิดไฟล์ **Google Sheet** ของคุณ → เลือกแท็บ **`Responses`** จะเห็น:
- `เวลา (ไทย)`
- `Card ID`
- `คำตอบ` (`ชอบเหมือนกัน` / `ขอคิดดูก่อนนะ`)
- `ข้อความที่เขียน`
- `รหัสคำตอบ` (`yes` / `maybe`)

> **ทริกเพิ่มเติม:** ใน Google Sheet สามารถตั้งให้แจ้งเตือนเข้าอีเมลเมื่อมีคำตอบใหม่ได้ด้วย! ไปที่เมนู **Tools → Notification settings → Edit notifications → When: Any changes are made → Email - right away**

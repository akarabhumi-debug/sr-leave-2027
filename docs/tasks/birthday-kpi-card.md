# Task: แทนที่ KPI "พนักงานทั้งหมด" ด้วยการ์ดวันเกิดประจำเดือน (แบบ A: โชว์ชื่อเลย)

**Status:** Ready for Implement  
**Skill Reference:** `.agent/skills/ui-specialist/SKILL.md`  
**Rollback Backup (UI ปัจจุบัน v1.4):**
- Commit: `683a116` (`feat(ui): add dark mode and silent birthday cake G icon (v1.4)`)
- Backup Branch: `backup/ui-v1.4` (pushed to `origin`)
- Backup Tag: `backup/pre-birthday-kpi-v1.4` (pushed to `origin`)
- คำสั่ง Rollback กลับ UI เดิมทันที:
  ```bash
  git checkout main && git reset --hard backup/pre-birthday-kpi-v1.4
  ```

---

## 1. What (สิ่งที่ต้องการทำ)

แทนที่การ์ด KPI ใบที่ 1 (**`พนักงานทั้งหมด`**) ในแถบ KPI ด้านบน (`KpiStrip`) ให้แสดง **รายชื่อพนักงานที่เกิดในเดือนที่กำลังเลือกอยู่** โดยใช้รูปแบบ **แบบ A (โชว์ชื่อเลยในการ์ดเดียว)**

### ข้อกำหนดหลัก (Strict Requirements)
1. **รหัสพนักงานคงเดิมทุกตัว:** ห้ามแก้ไข `id` ของพนักงานคนใดใน `EMPLOYEES` โดยเฉพาะ `Natta N.` ต้องใช้รหัสเดิมในระบบคือ **`11329034`** (ห้ามเปลี่ยนเป็น `11320934`) และผูกวันเกิด `15 ก.ค.` เข้ากับ `11329034`
2. **รูปแบบการ์ด = แบบ A (โชว์ชื่อเลย):**
   - หัวการ์ดแสดงไอคอนเค้กขนาดเล็ก + ข้อความ **`วันเกิดเดือน{MONTHS_TH[currentMonth]}`** และป้ายจำนวน **`{count} คน`** มุมขวาบน
   - เนื้อหาด้านล่างแสดงรายชื่อพนักงานที่เกิดในเดือนนั้นทันทีแบบ inline pill chips เรียงตามวันที่เกิด (`birthDay` น้อย → มาก, หากวันเดียวกันเรียงตาม `sort_order`) เช่น `2 ม.ค. Taratep T.`, `4 ม.ค. Sittiroj K.`, `19 ม.ค. Wanna W.`
   - กรณีเดือนนั้นไม่มีใครเกิด (เช่น `ก.พ.`, `ธ.ค.` หรือเมื่อกรองทีมแล้วไม่มีคนเกิดในเดือนนั้น) ให้แสดงสถานะว่างแบบเรียบ: `ไม่มีวันเกิดในเดือน{MONTHS_TH[currentMonth]}` และป้ายจำนวน `0 คน`
   - กรองรายชื่อวันเกิดตาม `teamFilter` ที่เลือกอยู่ (`teamFilter === 'ALL' || e.team === teamFilter`) ให้สอดคล้องกับ KPI การ์ด 2 และ 3
   - รองรับทั้ง **Light Mode** และ **Dark Mode** (โทน Amber/Warm อ่อนสอดคล้องธีมเหลืองกรุงศรี เมื่อมีคนเกิด และโทน Slate เรียบเมื่อ `0 คน`)
   - รองรับ **Desktop (`1280×800`)** และ **Mobile (`390×844`)**: บนมือถือให้การ์ดวันเกิดขยายเต็มความกว้าง (`col-span-2 sm:col-span-1`) เพื่อไม่ให้ชื่อพนักงานเบียดหรือตัดคำ และจัดสมดุลกริดกับการ์ด 2 และ 3 โดยไม่มี Horizontal Overflow
3. **จำกัดขอบเขตอย่างเคร่งครัด (Out of Scope — ห้ามแตะต้องส่วนอื่น):**
   - **แก้เฉพาะส่วน KPI ด้านบน (Card 1 ใน `KpiStrip.tsx`) และข้อมูลวันเกิดใน `EMPLOYEES` เท่านั้น**
   - **ห้ามแตะต้อง** Header, KPI การ์ด 2 (`หยุดสูงสุด/วัน`), KPI การ์ด 3 (`วันที่ไม่มีคนลา` และแผงกางออก), TeamMatrixTable, MobilePersonalCalendar, AnnualSummaryView, LeavePopover, QuickRangeModal, LoginOverlay, CalendarSyncModal, Excel Export, ICS, LINE Notifications, Firebase/Firestore หรือ Business Logic อื่นๆ
   - ห้ามติดตั้ง UI Library หรือ Dependencies ภายนอกเพิ่ม

---

## 2. Birthday Mapping (ข้อมูลวันเกิดครบทั้ง 17 คน)

เพิ่มฟิลด์ `birthMonth` (`1–12`) และ `birthDay` (`1–31`) ให้พนักงานทั้ง 17 คนใน `EMPLOYEES` โดยคง `id`, `name`, `team`, `team_order`, `sort_order`, `quota_2027` เดิมทั้งหมด:

| ลำดับ | รหัสพนักงาน (คงเดิม) | ชื่อที่แสดงในแอป | ทีม | วันเกิด (`birthDay` / `birthMonth`) | เดือน |
| :---: | :---: | :--- | :---: | :---: | :---: |
| 1 | `11449774` | `Taratep T.` | Team 3 | `2` / `1` | ม.ค. |
| 2 | `30003468` | `Sittiroj K.` | Team 2 | `4` / `1` | ม.ค. |
| 3 | `11337557` | `Wanna W.` | Team 3 | `19` / `1` | ม.ค. |
| 4 | `11121464` | `Ruangsak N.` | Team 4 | `2` / `3` | มี.ค. |
| 5 | `30001207` | `Naraphat S.` | Team 2 | `24` / `4` | เม.ย. |
| 6 | `30001015` | `Vanida P.` | Team 3 | `23` / `5` | พ.ค. |
| 7 | `11359775` | `Thosathep P.` | Team 4 | `7` / `6` | มิ.ย. |
| 8 | `11451796` | `Kannika L.` | Team 1 | `9` / `6` | มิ.ย. |
| 9 | `11148780` | `Kridsada R.` | Lead | `8` / `7` | ก.ค. |
| 10 | `11329034` *(คงเดิม)* | `Natta N.` | Team 3 | `15` / `7` | ก.ค. |
| 11 | `11272085` | `Panida T.` | Team 2 | `6` / `8` | ส.ค. |
| 12 | `11389723` | `Sunisa N.` | Team 3 | `6` / `8` | ส.ค. |
| 13 | `11284338` | `Pavena Y.` | Team 1 | `9` / `9` | ก.ย. |
| 14 | `11314408` | `Akarabhumi K.` | Team 1 | `8` / `10` | ต.ค. |
| 15 | `30002582` | `Anucha S.` | Team 1 | `5` / `11` | พ.ย. |
| 16 | `11272804` | `Rattana M.` | Team 2 | `25` / `11` | พ.ย. |
| 17 | `11210754` | `Woramon P.` | Team 1 | `30` / `11` | พ.ย. |

*(เดือน ก.พ. และ ธ.ค. ไม่มีพนักงานเกิด — ใช้ทดสอบ Empty State)*

---

## 3. Where (ไฟล์และตำแหน่งที่ต้องแก้ไข)

1. **`src/types/leave.ts`**
   - เพิ่มฟิลด์ `birthMonth: number;` (1–12) และ `birthDay: number;` (1–31) ใน interface `Employee`
2. **`src/constants/leaveConfig.ts`**
   - เพิ่ม `birthMonth` และ `birthDay` ให้ทั้ง 17 รายการใน `EMPLOYEES` ตามตารางข้อ 2 (ตรวจสอบว่า `id` ของทุกคนไม่เปลี่ยน โดยเฉพาะ `Natta N.` = `'11329034'`)
   - เพิ่ม `APP_VERSION` จาก `'1.4'` เป็น `'1.5'` ตามกติกา `+0.1` ของโปรเจกต์
3. **`src/components/KpiStrip.tsx`**
   - Import `EMPLOYEES` จาก `@/constants/leaveConfig`
   - คำนวณ `monthlyBirthdays`:
     ```ts
     const monthlyBirthdays = EMPLOYEES.filter(
       (emp) =>
         emp.birthMonth === currentMonth + 1 &&
         (teamFilter === 'ALL' || emp.team === teamFilter)
     ).sort((a, b) => a.birthDay - b.birthDay || a.sort_order - b.sort_order);
     ```
   - แทนที่เฉพาะ **Card 1 (`Member Count` เดิม)** ด้วย **Birthday KPI Card (แบบ A)**:
     - ใช้ `col-span-2 sm:col-span-1` เพื่อให้บนมือถือ (`390px`) กว้างเต็มแถวและอ่านชื่อได้ครบทุก pill
     - หัวการ์ด: ไอคอนเค้ก SVG ขนาดเล็ก (`w-4 h-4`) + `วันเกิดเดือน${MONTHS_TH[currentMonth]}` + ป้าย `${monthlyBirthdays.length} คน`
     - เมื่อ `monthlyBirthdays.length > 0`:
       - ขอบ/สีโทน Amber ที่เข้ากับ Light และ Dark Mode (`border-amber-200 dark:border-amber-700/60`, ตัวอักษรหัวข้อ `text-amber-800 dark:text-amber-300`)
       - แสดง pill chips (`flex flex-wrap gap-1.5 mt-1.5`):
         ```tsx
         <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold leading-normal bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/70">
           <span className="font-bold tabular-nums">
             {emp.birthDay} {MONTHS_SHORT_TH[currentMonth]}
           </span>
           <span>{emp.name}</span>
         </span>
         ```
     - เมื่อ `monthlyBirthdays.length === 0`:
       - การ์ดโทนปกติ (`bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800`), ป้าย `0 คน` สี `slate`, ข้อความ `ไม่มีวันเกิดในเดือน${MONTHS_TH[currentMonth]}` สี `text-slate-400 dark:text-slate-500`
     - **Card 2 (`หยุดสูงสุด/วัน`) และ Card 3 (`วันที่ไม่มีคนลา`)**: คง Logic, ข้อความ, สี และพฤติกรรมเดิมทั้งหมด (ปรับเฉพาะ class grid mobile ของ Card 3 หากจำเป็นเพื่อไม่ให้เกิดช่องว่างแปลกตาเมื่อ Card 1 ใช้ `col-span-2` เช่น ให้ Card 2 และ Card 3 วางลงตัวบน `390px` โดยไม่ตัดคำหรือล้นจอ)
4. **`src/constants/changelog.ts` และ `CHANGELOG.md`**
   - เพิ่มรายการ `v1.5` ระบุการปรับ KPI การ์ดแรกเป็นแสดงวันเกิดพนักงานประจำเดือน

*(ไม่ต้องแก้ไข `LeaveApp.tsx` หรือ `MonthKpiStats` เพราะ `KpiStrip` รับ `currentMonth` และ `teamFilter` อยู่แล้ว)*

---

## 4. Acceptance Criteria (เกณฑ์การยอมรับ)

- [ ] รหัสพนักงานทั้ง 17 คนใน `EMPLOYEES` คงเดิมทุกตัว (ยืนยัน `Natta N.` ยังเป็น `11329034`)
- [ ] Mapping วันเกิดตรงครบทั้ง 17 คน:
  - ม.ค. (3): `2 ม.ค. Taratep T.`, `4 ม.ค. Sittiroj K.`, `19 ม.ค. Wanna W.`
  - ก.พ. (0): แสดง `0 คน` และ `ไม่มีวันเกิดในเดือนกุมภาพันธ์`
  - มี.ค. (1): `2 มี.ค. Ruangsak N.`
  - เม.ย. (1): `24 เม.ย. Naraphat S.`
  - พ.ค. (1): `23 พ.ค. Vanida P.`
  - มิ.ย. (2): `7 มิ.ย. Thosathep P.`, `9 มิ.ย. Kannika L.`
  - ก.ค. (2): `8 ก.ค. Kridsada R.`, `15 ก.ค. Natta N.`
  - ส.ค. (2): `6 ส.ค. Panida T.`, `6 ส.ค. Sunisa N.`
  - ก.ย. (1): `9 ก.ย. Pavena Y.`
  - ต.ค. (1): `8 ต.ค. Akarabhumi K.`
  - พ.ย. (3): `5 พ.ย. Anucha S.`, `25 พ.ย. Rattana M.`, `30 พ.ย. Woramon P.`
  - ธ.ค. (0): แสดง `0 คน` และ `ไม่มีวันเกิดในเดือนธันวาคม`
- [ ] แสดงชื่อและวันที่ทันทีในการ์ด KPI ใบที่ 1 (แบบ A) โดยไม่ต้องกดปุ่มเพิ่มเติม
- [ ] กรองตาม `teamFilter` ถูกต้องเมื่อสลับทีม
- [ ] ส่วน UI อื่นทั้งหมดนอกจาก KPI ด้านบนไม่ถูกแก้ไขหรือขยับผิดเพี้ยน
- [ ] อ่านง่ายและ Contrast ชัดเจนทั้ง **Light Mode** และ **Dark Mode** สระภาษาไทยไม่ถูกตัด
- [ ] รองรับทั้ง Desktop (`1280×800`) และ Mobile (`390×844`) โดยไม่มี Horizontal Overflow
- [ ] `npm run typecheck && npm run build` ผ่านโดยไม่มี Error

---

## 5. Verification (ขั้นตอนตรวจสอบหลัง Implement)

1. **ตรวจ Diff ขอบเขตไฟล์:**
   ```bash
   git status -s
   ```
   ต้องแก้ไขเฉพาะไฟล์ในหัวข้อ Where (`src/types/leave.ts`, `src/constants/leaveConfig.ts`, `src/components/KpiStrip.tsx`, `src/constants/changelog.ts`, `CHANGELOG.md`) เท่านั้น
2. **รัน Typecheck & Build:**
   ```bash
   npm run typecheck && npm run build
   ```
3. **ตรวจสอบหน้าจอจริงใน Browser — Desktop (`1280×800`) ทั้ง Light & Dark Mode:**
   - สลับเดือน **ม.ค.** (3 คน), **ก.พ.** (0 คน), **ก.ค.** (ตรวจชื่อ `Natta N.`), **ส.ค.** (2 คนเกิดวันเดียวกัน `6 ส.ค.`), **พ.ย.** (3 คน)
   - ทดสอบเปลี่ยนตัวกรองทีม (`Team 1`, `Team 3`, `Lead`) แล้วตรวจว่ารายชื่อวันเกิดกรองตามทีมถูกต้อง
   - ตรวจว่า KPI การ์ด 2 (`หยุดสูงสุด/วัน`), การ์ด 3 (`วันที่ไม่มีคนลา` + กดกางแผง) และตารางด้านล่างยังทำงานเหมือนเดิมทุกประการ
4. **ตรวจสอบหน้าจอจริงใน Browser — Mobile (`390×844`) ทั้ง Light & Dark Mode:**
   - ทดสอบเดือนที่มี 3 คน (**ม.ค.** / **พ.ย.**) และ 0 คน (**ก.พ.**)
   - ยืนยันชื่อไม่ล้น/ไม่ถูกตัด และ `document.documentElement.scrollWidth <= window.innerWidth`
5. **ตรวจ Browser Console:**
   - ไม่มี Console Error หรือ React/Hydration Warning ใหม่
6. **สรุปผลส่งงาน:**
   - แนบภาพหน้าจอ Desktop และ Mobile (Light/Dark) ใน Walkthrough ก่อน commit/push

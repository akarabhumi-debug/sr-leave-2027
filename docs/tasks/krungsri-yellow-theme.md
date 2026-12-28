# Task: เปลี่ยนธีมสีน้ำเงิน/ม่วง (Indigo) เป็นสีเหลืองกรุงศรี (คง UI เดิม)

**Status:** Ready for Implement  
**Skill Reference:** `.agent/skills/ui-specialist/SKILL.md`

---

## 1. What (สิ่งที่ต้องการทำ)

ปรับเปลี่ยนเฉพาะชุดสีธีมหลัก (Primary Accent Color) ของแอป **System Resolution — Leave 2027** จากชุดสีน้ำเงิน/ม่วง Tailwind `indigo-*` (`#4F46E5` / `#6366F1`) เดิม ให้เป็น **ชุดสีเหลืองกรุงศรี (`#FFD400`)** โดย **คงโครงสร้าง Layout, Component, Spacing, Border Radius และ UX เดิมทั้งหมด**

### หลักการเลือกเฉดสีและ Contrast (Accessibility)
เนื่องจากสีเหลืองสว่าง `#FFD400` ไม่สามารถวางคู่กับตัวอักษรสีขาว (`text-white`) ได้ จึงกำหนดสเกล `brand` ใน `tailwind.config.ts` ดังนี้:

| Token | Hex | การใช้งาน |
| --- | --- | --- |
| `brand-50` | `#FFFDF0` | พื้นหลังอ่อนพิเศษ (User Badge Box, Mobile Status Card, Quick Range Preview Box, Mobile Highlight Card) |
| `brand-100` | `#FFF6C2` | พื้นหลังไฮไลต์แถวผู้ใช้ปัจจุบัน (`isMe`) และ Badge พื้นอ่อน |
| `brand-200` | `#FFEB85` | ขอบอ่อนของ Badge/Box และพื้นวันหยุดสุดสัปดาห์ในแถวผู้ใช้ปัจจุบัน |
| `brand-300` | `#FFE047` | เฉดเหลืองรองสำหรับเส้นขอบหรือองค์ประกอบเสริม |
| `brand-400` | `#FFD400` | **สีเหลืองกรุงศรีหลัก** — โลโก้, ปุ่มหลัก (`ลงวันหยุด`, `เข้าสู่ระบบ`, `บันทึก`, `ยืนยันลงวันหยุด`), ป้าย `คุณ`, ขอบแถวผู้ใช้ปัจจุบัน |
| `brand-500` | `#F2C200` | สถานะ Hover ของปุ่มหลัก, ขอบซ้าย `border-l-4`, Focus border, เส้นประช่องว่างที่แก้ไขได้ |
| `brand-600` | `#C99700` | ตัวอักษร/สัญลักษณ์รองบนพื้น `brand-100` (เช่น `-` ในแถวของตัวเอง) |
| `brand-700` | `#8C6000` | ตัวเลข/ตัวหนังสือเน้นบนพื้นขาวและ `brand-50` (ผ่าน WCAG AA Contrast > 5.5:1) |
| `brand-800` | `#6B4800` | ตัวอักษร Active Tab และ Badge บนพื้นขาว/`brand-100` |
| `brand-900` | `#4A3300` | ตัวอักษรน้ำตาลเข้มสำรอง |
| `brand-950` | `#2B2623` | **สีเทาเข้มกรุงศรี (Charcoal)** — ตัวอักษรและไอคอนบนปุ่ม/โลโก้พื้น `#FFD400` และรหัสพนักงานในแถวที่ไฮไลต์ |

### สิ่งที่ต้องคงเดิม (Out of Scope)
- **ห้ามเปลี่ยนแปลงโครงสร้าง Layout / UX / Business Logic / Firestore / State Management**
- **ห้ามติดตั้ง UI Library ภายนอกเพิ่ม**
- คงสีประเภทวันลา (`V` เขียว Emerald, `S` ฟ้า Sky, `G` ส้ม Orange, `T` ม่วง Purple, `BOT` แดง Rose) และสีหมวดหมู่ทีม (`Lead`, `Team 1–4`) ใน `src/constants/leaveConfig.ts` ไว้ตามเดิม

---

## 2. Where (ไฟล์และตำแหน่งที่ต้องแก้ไข)

### 2.1 Theme Tokens, Global CSS & Favicon
1. **`tailwind.config.ts`**
   - แทนที่ `theme.extend.colors.brand` (เดิมเป็น `#eef2ff`–`#4338ca`) ด้วยสเกล `brand-50` ถึง `brand-950` ตามตารางด้านบน
2. **`src/app/globals.css`**
   - เปลี่ยน `.day-cell.editable-cell:hover` จาก `background-color: #c7d2fe;` เป็น `background-color: #ffe875;`
3. **`src/app/icon.svg`**
   - เปลี่ยนพื้นหลัง `<rect fill="#4F46E5">` เป็น `fill="#FFD400"` และเปลี่ยนเส้นไอคอน `stroke="white"` เป็น `stroke="#2B2623"`

### 2.2 React UI Components (`src/components/`)
4. **`src/components/Header.tsx`**
   - กล่องไอคอนโลโก้: `bg-indigo-600 text-white` → `bg-brand-400 text-brand-950`
   - User Badge Box (`#userBadgeBox`): `bg-indigo-50 border-indigo-200` → `bg-brand-50 border-brand-200`, ตัวอักษร `text-indigo-800` → `text-brand-950`, จุดสี `bg-indigo-600` → `bg-brand-400`, label `text-indigo-500` → `text-brand-700`, ปุ่ม `เปลี่ยน` `border-indigo-100` → `border-brand-200`
   - ปุ่มหลัก `+ ลงวันหยุด` (`#quickRangeBtn`): `bg-indigo-600 text-white hover:bg-indigo-700` → `bg-brand-400 text-brand-950 hover:bg-brand-500`
   - Active Tabs (`#tabCalendarBtn`, `#tabSummaryBtn`): `text-indigo-700` → `text-brand-800`
   - Focus ring ของ `#monthSelect` และ `#teamFilterSelect`: `focus:ring-indigo-500/30 focus:border-indigo-500` → `focus:ring-brand-400/40 focus:border-brand-500`
5. **`src/components/KpiStrip.tsx`**
   - ตัวเลข KPI `วันลารวม`: `text-indigo-600` → `text-brand-700`
6. **`src/components/LeaveApp.tsx`**
   - จุด Loading (`loadingData`): `bg-indigo-500` → `bg-brand-500`
   - ปุ่มสลับโหมด Mobile (`#mobModeGridBtn`, `#mobModeMatrixBtn`): `text-indigo-700` → `text-brand-800`
   - Badge `ตารางวันลารายเดือน 2027`: `bg-indigo-100 text-indigo-700` → `bg-brand-100 text-brand-800`
   - อัปเดตข้อความคำแนะนำ: `(ไฮไลต์สีม่วง)` → `(ไฮไลต์สีเหลือง)`
7. **`src/components/TeamMatrixTable.tsx`**
   - ไฮไลต์แถวผู้ใช้ปัจจุบัน (`isMe`): `rowBg` → `bg-brand-100/80`, `stickyBg` → `bg-brand-100 border-l-4 border-l-brand-500`, `rowBorderY` & `idBorderY` → `border-y-2 border-y-brand-400`
   - รหัสพนักงานในแถว `isMe`: `text-indigo-950` → `text-brand-950`
   - ป้าย `คุณ`: `bg-indigo-600 text-white` (dot `bg-indigo-200`) → `bg-brand-400 text-brand-950` (dot `bg-brand-950`)
   - คอลัมน์คงเหลือ (`isMe`): `bg-indigo-100/90` → `bg-brand-100/80`
   - ช่องวันหยุดสุดสัปดาห์ในแถว `isMe`: `bg-indigo-200/45` → `bg-brand-200/45`
   - ช่องว่างที่แก้ไขได้ (`isMe`): `border-indigo-300/90` → `border-brand-500/80`
   - คอลัมน์ `รวมเดือนนี้` และ Footer `รวมคนหยุด/วัน`: `bg-indigo-100/90` → `bg-brand-100/80`, `text-indigo-700` → `text-brand-700`, `text-indigo-400` → `text-brand-600`
8. **`src/components/AnnualSummaryView.tsx`**
   - Mobile Card (`isMe`): `bg-indigo-50 border-2 border-indigo-500 ring-2 ring-indigo-500/20` → `bg-brand-50 border-2 border-brand-400 ring-2 ring-brand-400/25`, รหัสพนักงาน `text-indigo-900` → `text-brand-950`, ป้าย `คุณ` `bg-indigo-600 text-white` → `bg-brand-400 text-brand-950`
   - Desktop Row (`isMe`): แทนที่ `indigo-*` ด้วย `bg-brand-100/80`, `bg-brand-100`, `border-l-brand-500`, `border-y-brand-400`, `text-brand-950`, ป้าย `คุณ` `bg-brand-400 text-brand-950` (dot `bg-brand-950`)
9. **`src/components/MobilePersonalCalendar.tsx`**
   - การ์ดสถานะผู้ใช้ด้านบน: `bg-indigo-50/90 border-indigo-200` → `bg-brand-50/90 border-brand-200`, ข้อความรอง `text-indigo-600` → `text-brand-700`, รหัส `text-indigo-950` → `text-brand-950`
   - ช่องวันที่ (active state): `active:bg-indigo-50` → `active:bg-brand-50`
   - ตัวนับจำนวนคนลาในแต่ละวัน: `text-indigo-600` → `text-brand-700`
   - Badge จำนวนคนลาในรายการรายวัน: `bg-indigo-100 text-indigo-700` → `bg-brand-100 text-brand-800`
   - Ring ไฮไลต์รายการของตนเอง (`isMe`): `ring-indigo-500/40` → `ring-brand-500/50`
10. **`src/components/LoginOverlay.tsx`**
    - กล่องไอคอน: `bg-indigo-600 text-white` → `bg-brand-400 text-brand-950`
    - ช่องกรอกรหัส 8 หลัก: `focus:ring-indigo-500/30 focus:border-indigo-600` → `focus:ring-brand-400/40 focus:border-brand-500`
    - ปุ่ม `เข้าสู่ระบบ` (`#loginSubmitBtn`): `text-white bg-indigo-600 hover:bg-indigo-700` → `text-brand-950 bg-brand-400 hover:bg-brand-500`
11. **`src/components/LeavePopover.tsx`**
    - ปุ่มระยะเวลาที่เลือก (`FULL`/`AM`/`PM`): `text-indigo-700` → `text-brand-800`
    - ช่อง Remark focus ring: `focus:ring-indigo-500/30 focus:border-indigo-500` → `focus:ring-brand-400/40 focus:border-brand-500`
    - ปุ่ม `บันทึก` (`#popSaveBtn`): `text-white bg-indigo-600 hover:bg-indigo-700` → `text-brand-950 bg-brand-400 hover:bg-brand-500`
12. **`src/components/QuickRangeModal.tsx`**
    - Input/Select focus rings ทั้งหมด: `focus:ring-indigo-500/30 focus:border-indigo-500` → `focus:ring-brand-400/40 focus:border-brand-500`
    - กล่อง Live Calculation Preview (`#rangePreviewBox`): `bg-indigo-50 border-indigo-100 text-indigo-900` → `bg-brand-50 border-brand-200 text-brand-950`
    - ปุ่ม `ยืนยันลงวันหยุด` (`#rangeSubmitBtn`): `text-white bg-indigo-600 hover:bg-indigo-700` → `text-brand-950 bg-brand-400 hover:bg-brand-500`

---

## 3. Acceptance Criteria (เกณฑ์การยอมรับ)

- [ ] ไม่มีคลาส `indigo-*`, รหัสสี `#4F46E5` / `#6366f1` / `#c7d2fe` หรือข้อความ `(ไฮไลต์สีม่วง)` หลงเหลือใน `src/` และ `tailwind.config.ts`
- [ ] ปุ่มหลัก โลโก้ ป้าย `คุณ` และ Favicon ใช้สีเหลืองกรุงศรี `#FFD400` คู่กับตัวอักษร/ไอคอนสีเข้ม `#2B2623` อ่านชัดเจนทุกจุด (ไม่มีตัวอักษรขาวบนพื้นเหลือง)
- [ ] ตัวอักษร/ตัวเลขเน้นบนพื้นขาว (Active Tab, KPI วันลารวม, ยอดรวมในตาราง) ใช้สีทองเข้ม (`brand-700` / `brand-800`) ที่อ่านง่ายและมี Contrast เพียงพอ
- [ ] ข้อความคำแนะนำบนตารางรายเดือนเปลี่ยนเป็น `(ไฮไลต์สีเหลือง)` สอดคล้องกับสีแถวที่แสดงจริง
- [ ] โครงสร้าง UI, Layout, Spacing, สีประเภทวันลา (`V`, `S`, `G`, `T`, `BOT`) และสีทีม (`Lead`, `Team 1–4`) คงเดิมทั้งหมด
- [ ] ไม่มีการแก้ไข Business Logic, Firebase, State Management หรือเพิ่ม Dependencies ใหม่ใน `package.json`
- [ ] รองรับการแสดงผลทั้ง Desktop (`1280×800`) และ Mobile (`390×844`) โดยไม่มี Horizontal Overflow ที่ไม่ตั้งใจ และสระภาษาไทยไม่ถูกตัด

---

## 4. Verification (ขั้นตอนตรวจสอบหลัง Implement)

1. **ตรวจเช็กคลาสสีตกค้าง:**
   ```bash
   rg -n "indigo|4[fF]46[eE]5|6366[fF]1|c7d2fe|สีม่วง" src tailwind.config.ts
   ```
   ผลลัพธ์ต้องไม่พบรายการหลงเหลือ
2. **รัน Typecheck & Build:**
   ```bash
   npm run typecheck && npm run build
   ```
   ต้องผ่านโดยไม่มี Type Error หรือ Build Error
3. **ตรวจสอบหน้าจอจริงใน Browser (Desktop `1280×800`):**
   - เปิดหน้าแรกตรวจ `LoginOverlay` (ไอคอนเหลือง, focus ring เหลือง, ปุ่มเข้าสู่ระบบเหลืองตัวอักษรเข้ม)
   - เข้าสู่ระบบด้วยรหัสพนักงานที่มีในระบบ (เช่น `11210754`)
   - ตรวจหน้า **ตารางรายเดือน**: Header, KPI Strip, ข้อความ `(ไฮไลต์สีเหลือง)`, แถวผู้ใช้ปัจจุบันสีเหลืองอ่อน + ป้าย `คุณ` + Hover ช่องแก้ไขเป็นสีเหลือง
   - ตรวจ **LeavePopover** (คลิกช่องวันทำงานในแถวตัวเอง) และ **QuickRangeModal** (คลิก `+ ลงวันหยุด`)
   - สลับไปแท็บ **สรุปทั้งปี 2027** ตรวจไฮไลต์แถวผู้ใช้ปัจจุบัน
4. **ตรวจสอบหน้าจอจริงใน Browser (Mobile `390×844`):**
   - ตรวจ Header, KPI 2×2, ปฏิทินของฉัน (Status Card สีเหลืองอ่อน + Grid 7 คอลัมน์) และสลับโหมด `ตารางทั้งทีม`
   - ยืนยันไม่มี Horizontal Overflow (`document.documentElement.scrollWidth <= window.innerWidth`)
5. **ตรวจ Browser Console:**
   - ยืนยันไม่มี Console Error หรือ Warning ใหม่เกิดขึ้น
6. **สรุปผลส่งงาน:**
   - แนบภาพหน้าจอ Desktop และ Mobile ใน Walkthrough เพื่อยืนยันผลลัพธ์ก่อนส่งงาน

export interface ChangelogEntry {
  version: string;
  date: string;
  highlights: string[];
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '1.1',
    date: '29 ธ.ค. 2026',
    highlights: [
      'เน้นช่อง "คงเหลือ" เป็นตัวหนาสีแดงทุกหน้าจอเมื่อใช้วันลาพักร้อนเกินโควต้าประจำปี',
      'เพิ่มประวัติการอัปเดต (Changelog) กดดูได้จากเลขเวอร์ชันมุมขวาล่าง พร้อมไฟล์ CHANGELOG.md',
      'ลบคำอธิบายข้างป้าย "ตารางวันลารายเดือน 2027" ให้หน้าจอกระชับขึ้น',
    ],
  },
  {
    version: '1.0',
    date: '29 ธ.ค. 2026',
    highlights: [
      'ปรับ KPI "หยุดสูงสุด/วัน" ให้ตัดวันอบรม (T) ออกจากการคำนวณ',
      'เพิ่มระบบแสดง Block Leave เป็น VB อัตโนมัติเมื่อหมายเหตุระบุ block leave (ทั้งหน้าเว็บ, Excel และ .ics)',
      'เพิ่มฟังก์ชัน Sync ปฏิทินมือถือแบบส่วนตัว (iOS / Android)',
      'ปรับธีมสีเหลืองกรุงศรี (#FFD400) และแสดงชื่อพนักงานแบบกระชับในตารางวันลา',
    ],
  },
];

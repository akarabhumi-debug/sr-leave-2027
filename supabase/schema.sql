-- ============================================================================
-- System Resolution — Leave Record 2027
-- Supabase PostgreSQL Schema, Realtime Setup, RLS Policies & Seed Data
-- ============================================================================

-- 1. ตารางพนักงาน (17 คน แยกตามทีม ไม่มีชื่อแสดงเพื่อความเป็นส่วนตัว)
CREATE TABLE IF NOT EXISTS employees (
  id VARCHAR(8) PRIMARY KEY,
  team VARCHAR(20) NOT NULL,
  team_order INT NOT NULL,
  sort_order INT NOT NULL,
  quota_2027 NUMERIC(4,1) NOT NULL
);

-- 2. ตารางวันหยุดสถาบันการเงิน (BOT) ปี 2027
CREATE TABLE IF NOT EXISTS bot_holidays (
  holiday_date DATE PRIMARY KEY,
  name_th TEXT NOT NULL
);

-- 3. ตารางบันทึกวันลา (1 รหัสพนักงาน มีได้ 1 รายการต่อวัน เฉพาะปี 2027)
CREATE TABLE IF NOT EXISTS leave_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  emp_id VARCHAR(8) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_date DATE NOT NULL CHECK (leave_date >= DATE '2027-01-01' AND leave_date <= DATE '2027-12-31'),
  leave_type VARCHAR(2) NOT NULL CHECK (leave_type IN ('V', 'S', 'G', 'T', 'P')),
  duration VARCHAR(4) NOT NULL CHECK (duration IN ('FULL', 'AM', 'PM')),
  remark TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (emp_id, leave_date)
);

-- สร้าง Index เพื่อช่วยให้ค้นหาตามพนักงานและวันที่ได้รวดเร็ว
CREATE INDEX IF NOT EXISTS idx_leave_entries_emp_id ON leave_entries (emp_id);
CREATE INDEX IF NOT EXISTS idx_leave_entries_leave_date ON leave_entries (leave_date);

-- ตั้งค่า REPLICA IDENTITY FULL เพื่อให้ Realtime DELETE event ส่ง emp_id และ leave_date กลับมาด้วย
ALTER TABLE leave_entries REPLICA IDENTITY FULL;

-- เปิดใช้งาน Realtime ให้หน้าเว็บอัปเดตอัตโนมัติเมื่อเพื่อนในทีมลงวันลา
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'leave_entries'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE leave_entries;
  END IF;
END $$;

-- ============================================================================
-- Row Level Security (RLS) Policies สำหรับการใช้งานร่วมกันภายในทีม 17 คน
-- ============================================================================
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_entries ENABLE ROW LEVEL SECURITY;

-- พนักงานทุกคนอ่านรายชื่อรหัสพนักงานและวันหยุด BOT ได้ (ไม่อนุญาตให้แก้ไขจากฝั่ง Client)
DROP POLICY IF EXISTS "Allow public read on employees" ON employees;
CREATE POLICY "Allow public read on employees"
  ON employees FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public read on bot_holidays" ON bot_holidays;
CREATE POLICY "Allow public read on bot_holidays"
  ON bot_holidays FOR SELECT
  USING (true);

-- พนักงานทุกคนดูตารางวันลาของทั้งทีมได้
DROP POLICY IF EXISTS "Allow team read on leave_entries" ON leave_entries;
CREATE POLICY "Allow team read on leave_entries"
  ON leave_entries FOR SELECT
  USING (true);

-- อนุญาตให้เพิ่ม/แก้ไข/ลบวันลาเฉพาะรหัสพนักงานที่มีอยู่จริง วันทำงานปี 2027 และไม่ใช่วันหยุด BOT / เสาร์-อาทิตย์
DROP POLICY IF EXISTS "Allow valid leave insert" ON leave_entries;
CREATE POLICY "Allow valid leave insert"
  ON leave_entries FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM employees e WHERE e.id = emp_id)
    AND leave_date >= DATE '2027-01-01'
    AND leave_date <= DATE '2027-12-31'
    AND EXTRACT(ISODOW FROM leave_date) NOT IN (6, 7)
    AND NOT EXISTS (SELECT 1 FROM bot_holidays h WHERE h.holiday_date = leave_date)
  );

DROP POLICY IF EXISTS "Allow valid leave update" ON leave_entries;
CREATE POLICY "Allow valid leave update"
  ON leave_entries FOR UPDATE
  USING (EXISTS (SELECT 1 FROM employees e WHERE e.id = emp_id))
  WITH CHECK (
    EXISTS (SELECT 1 FROM employees e WHERE e.id = emp_id)
    AND leave_date >= DATE '2027-01-01'
    AND leave_date <= DATE '2027-12-31'
    AND EXTRACT(ISODOW FROM leave_date) NOT IN (6, 7)
    AND NOT EXISTS (SELECT 1 FROM bot_holidays h WHERE h.holiday_date = leave_date)
  );

DROP POLICY IF EXISTS "Allow valid leave delete" ON leave_entries;
CREATE POLICY "Allow valid leave delete"
  ON leave_entries FOR DELETE
  USING (EXISTS (SELECT 1 FROM employees e WHERE e.id = emp_id));

-- ============================================================================
-- Seed ข้อมูลพนักงานทั้ง 17 รหัส (Lead + Team 1–4)
-- ============================================================================
INSERT INTO employees (id, team, team_order, sort_order, quota_2027) VALUES
  ('11148780', 'Lead',   0, 1,  20),
  ('11210754', 'Team 1', 1, 2,  15),
  ('11284338', 'Team 1', 1, 3,  15),
  ('11314408', 'Team 1', 1, 4,  15),
  ('30002582', 'Team 1', 1, 5,  20),
  ('11451796', 'Team 1', 1, 6,  10),
  ('30001015', 'Team 2', 2, 7,  20),
  ('11329034', 'Team 2', 2, 8,  20),
  ('11337557', 'Team 2', 2, 9,  15),
  ('11449774', 'Team 2', 2, 10, 15),
  ('11389723', 'Team 2', 2, 11, 15),
  ('30003468', 'Team 3', 3, 12, 20),
  ('11272085', 'Team 3', 3, 13, 15),
  ('30001207', 'Team 3', 3, 14, 20),
  ('11272804', 'Team 3', 3, 15, 15),
  ('11121464', 'Team 4', 4, 16, 20),
  ('11359775', 'Team 4', 4, 17, 15)
ON CONFLICT (id) DO UPDATE SET
  team = EXCLUDED.team,
  team_order = EXCLUDED.team_order,
  sort_order = EXCLUDED.sort_order,
  quota_2027 = EXCLUDED.quota_2027;

-- ============================================================================
-- Seed วันหยุด BOT ปี 2027 ทั้ง 18 วัน
-- ============================================================================
INSERT INTO bot_holidays (holiday_date, name_th) VALUES
  ('2027-01-01', 'วันขึ้นปีใหม่'),
  ('2027-02-22', 'ชดเชยวันมาฆบูชา (วันมาฆบูชาตรงกับอาทิตย์ที่ 21 ก.พ.)'),
  ('2027-04-06', 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราชฯ (วันจักรี)'),
  ('2027-04-13', 'วันสงกรานต์'),
  ('2027-04-14', 'วันสงกรานต์'),
  ('2027-04-15', 'วันสงกรานต์'),
  ('2027-05-03', 'ชดเชยวันแรงงานแห่งชาติ (วันเสาร์ที่ 1 พ.ค.)'),
  ('2027-05-04', 'วันฉัตรมงคล'),
  ('2027-05-20', 'วันวิสาขบูชา'),
  ('2027-06-03', 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี'),
  ('2027-07-19', 'วันอาสาฬหบูชา'),
  ('2027-07-28', 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว'),
  ('2027-08-12', 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ'),
  ('2027-10-13', 'วันนวมินทรมหาราช'),
  ('2027-10-25', 'ชดเชยวันปิยมหาราช (วันเสาร์ที่ 23 ต.ค.)'),
  ('2027-12-06', 'ชดเชยวันคล้ายวันพระบรมราชสมภพ ร.9 / วันชาติ / วันพ่อแห่งชาติ (วันอาทิตย์ที่ 5 ธ.ค.)'),
  ('2027-12-10', 'วันรัฐธรรมนูญ'),
  ('2027-12-31', 'วันสิ้นปี')
ON CONFLICT (holiday_date) DO UPDATE SET name_th = EXCLUDED.name_th;

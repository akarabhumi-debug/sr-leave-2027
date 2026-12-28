import type {
  BotHolidayMap,
  Employee,
  LeaveDataMap,
  LeaveType,
  TeamName,
} from '@/types/leave';

export const YEAR = 2027;
export const AUTH_STORAGE_KEY = 'sr_leave_record_2027_current_user';
export const LOCAL_FALLBACK_STORAGE_KEY = 'sr_leave_record_2027_v3_single';

export const MONTHS_TH = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

export const MONTHS_SHORT_TH = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export const DAYS_SHORT_TH = [
  'อา.',
  'จ.',
  'อ.',
  'พ.',
  'พฤ.',
  'ศ.',
  'ส.',
] as const;

export interface LeaveTypeMeta {
  code: LeaveType;
  label: string;
  shortTh: string;
  optionLabel: string;
  bg: string;
  text: string;
  border: string;
  active: string;
}

export const LEAVE_TYPE_LIST: LeaveType[] = ['V', 'S', 'G', 'T', 'P'];

export const LEAVE_TYPES: Record<LeaveType, LeaveTypeMeta> = {
  V: {
    code: 'V',
    label: 'Vacation (พักร้อน)',
    shortTh: 'พักร้อน',
    optionLabel: 'V — ลาพักร้อน (Vacation)',
    bg: 'bg-emerald-100',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    active: 'bg-emerald-600 text-white border-emerald-600',
  },
  S: {
    code: 'S',
    label: 'Sick (ลาป่วย)',
    shortTh: 'ป่วย',
    optionLabel: 'S — ลาป่วย (Sick)',
    bg: 'bg-sky-100',
    text: 'text-sky-800',
    border: 'border-sky-300',
    active: 'bg-sky-600 text-white border-sky-600',
  },
  G: {
    code: 'G',
    label: 'Gov (ลาราชการ)',
    shortTh: 'ราชการ',
    optionLabel: 'G — ลาราชการ (Gov)',
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    border: 'border-orange-300',
    active: 'bg-orange-500 text-white border-orange-500',
  },
  T: {
    code: 'T',
    label: 'Training (อบรม)',
    shortTh: 'อบรม',
    optionLabel: 'T — อบรม (Training)',
    bg: 'bg-purple-100',
    text: 'text-purple-800',
    border: 'border-purple-300',
    active: 'bg-purple-600 text-white border-purple-600',
  },
  P: {
    code: 'P',
    label: 'Personal (ลากิจ)',
    shortTh: 'ลากิจ',
    optionLabel: 'P — ลากิจ (Personal)',
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    border: 'border-amber-300',
    active: 'bg-amber-500 text-white border-amber-500',
  },
};

export const TEAM_ORDER: TeamName[] = [
  'Lead',
  'Team 1',
  'Team 2',
  'Team 3',
  'Team 4',
];

export interface TeamMeta {
  label: TeamName;
  badge: string;
  rowBg: string;
  dot: string;
}

export const TEAM_META: Record<TeamName, TeamMeta> = {
  Lead: {
    label: 'Lead',
    badge: 'bg-slate-200 text-slate-800 border-slate-300',
    rowBg: 'bg-slate-100/90',
    dot: 'bg-slate-600',
  },
  'Team 1': {
    label: 'Team 1',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    rowBg: 'bg-blue-50/70',
    dot: 'bg-blue-500',
  },
  'Team 2': {
    label: 'Team 2',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rowBg: 'bg-emerald-50/70',
    dot: 'bg-emerald-500',
  },
  'Team 3': {
    label: 'Team 3',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    rowBg: 'bg-amber-50/70',
    dot: 'bg-amber-500',
  },
  'Team 4': {
    label: 'Team 4',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    rowBg: 'bg-purple-50/70',
    dot: 'bg-purple-500',
  },
};

// Exact 17-member roster (Employee ID only — no personal names)
export const DEFAULT_EMPLOYEES: Employee[] = [
  // Lead (1)
  { id: '11148780', team: 'Lead', team_order: 0, sort_order: 1, quota_2027: 20 },
  // Team 1 (5)
  { id: '11210754', team: 'Team 1', team_order: 1, sort_order: 2, quota_2027: 15 },
  { id: '11284338', team: 'Team 1', team_order: 1, sort_order: 3, quota_2027: 15 },
  { id: '11314408', team: 'Team 1', team_order: 1, sort_order: 4, quota_2027: 15 },
  { id: '30002582', team: 'Team 1', team_order: 1, sort_order: 5, quota_2027: 20 },
  { id: '11451796', team: 'Team 1', team_order: 1, sort_order: 6, quota_2027: 10 },
  // Team 2 (5)
  { id: '30001015', team: 'Team 2', team_order: 2, sort_order: 7, quota_2027: 20 },
  { id: '11329034', team: 'Team 2', team_order: 2, sort_order: 8, quota_2027: 20 },
  { id: '11337557', team: 'Team 2', team_order: 2, sort_order: 9, quota_2027: 15 },
  { id: '11449774', team: 'Team 2', team_order: 2, sort_order: 10, quota_2027: 15 },
  { id: '11389723', team: 'Team 2', team_order: 2, sort_order: 11, quota_2027: 15 },
  // Team 3 (4)
  { id: '30003468', team: 'Team 3', team_order: 3, sort_order: 12, quota_2027: 20 },
  { id: '11272085', team: 'Team 3', team_order: 3, sort_order: 13, quota_2027: 15 },
  { id: '30001207', team: 'Team 3', team_order: 3, sort_order: 14, quota_2027: 20 },
  { id: '11272804', team: 'Team 3', team_order: 3, sort_order: 15, quota_2027: 15 },
  // Team 4 (2)
  { id: '11121464', team: 'Team 4', team_order: 4, sort_order: 16, quota_2027: 20 },
  { id: '11359775', team: 'Team 4', team_order: 4, sort_order: 17, quota_2027: 15 },
];

// วันหยุดประจำปีของสถาบันการเงิน (BOT) ปี 2027 (พ.ศ. 2570) — 18 วัน
export const DEFAULT_BOT_HOLIDAYS: BotHolidayMap = {
  '2027-01-01': 'วันขึ้นปีใหม่',
  '2027-02-22': 'ชดเชยวันมาฆบูชา (วันมาฆบูชาตรงกับอาทิตย์ที่ 21 ก.พ.)',
  '2027-04-06': 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราชฯ (วันจักรี)',
  '2027-04-13': 'วันสงกรานต์',
  '2027-04-14': 'วันสงกรานต์',
  '2027-04-15': 'วันสงกรานต์',
  '2027-05-03': 'ชดเชยวันแรงงานแห่งชาติ (วันเสาร์ที่ 1 พ.ค.)',
  '2027-05-04': 'วันฉัตรมงคล',
  '2027-05-20': 'วันวิสาขบูชา',
  '2027-06-03': 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี',
  '2027-07-19': 'วันอาสาฬหบูชา',
  '2027-07-28': 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว',
  '2027-08-12': 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ',
  '2027-10-13': 'วันนวมินทรมหาราช',
  '2027-10-25': 'ชดเชยวันปิยมหาราช (วันเสาร์ที่ 23 ต.ค.)',
  '2027-12-06': 'ชดเชยวันคล้ายวันพระบรมราชสมภพ ร.9 / วันชาติ / วันพ่อแห่งชาติ (วันอาทิตย์ที่ 5 ธ.ค.)',
  '2027-12-10': 'วันรัฐธรรมนูญ',
  '2027-12-31': 'วันสิ้นปี',
};

/** Used only when Supabase environment variables are not configured yet */
export function getLocalDemoSeedData(): LeaveDataMap {
  return {
    '11148780': {
      '2027-01-14': { type: 'V', duration: 'FULL', remark: '' },
      '2027-01-15': { type: 'V', duration: 'FULL', remark: '' },
      '2027-01-20': { type: 'V', duration: 'FULL', remark: '' },
      '2027-02-26': { type: 'V', duration: 'FULL', remark: '' },
    },
    '11337557': {
      '2027-01-05': { type: 'V', duration: 'FULL', remark: '' },
      '2027-01-06': { type: 'V', duration: 'FULL', remark: '' },
      '2027-01-14': { type: 'V', duration: 'FULL', remark: '' },
      '2027-01-26': { type: 'G', duration: 'FULL', remark: 'ติดต่อราชการ' },
    },
    '11210754': {
      '2027-01-15': { type: 'V', duration: 'AM', remark: 'ลาครึ่งเช้า' },
      '2027-12-01': { type: 'V', duration: 'FULL', remark: '' },
    },
    '11284338': {
      '2027-12-27': { type: 'V', duration: 'FULL', remark: '' },
      '2027-12-28': { type: 'V', duration: 'FULL', remark: '' },
      '2027-12-29': { type: 'V', duration: 'FULL', remark: '' },
      '2027-12-30': { type: 'V', duration: 'FULL', remark: '' },
    },
    '30002582': {
      '2027-01-29': { type: 'V', duration: 'FULL', remark: '' },
    },
  };
}

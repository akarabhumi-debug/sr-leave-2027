import type {
  BotHolidayMap,
  Employee,
  LeaveType,
  TeamName,
} from '@/types/leave';

export const YEAR = 2027;
// Increment by +0.1 on every subsequent change until instructed otherwise
export const APP_VERSION = '1.6';
export const AUTH_STORAGE_KEY = 'sr_leave_record_2027_current_user';
export const THEME_STORAGE_KEY = 'sr_leave_record_2027_theme';
export const LEAVE_COLLECTION_NAME = 'leave_entries_2027';
export const MAX_REMARK_LENGTH = 200;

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

export const LEAVE_TYPE_LIST: LeaveType[] = ['V', 'S', 'G', 'T'];

export const LEAVE_TYPES: Record<LeaveType, LeaveTypeMeta> = {
  V: {
    code: 'V',
    label: 'Vacation (พักร้อน)',
    shortTh: 'พักร้อน',
    optionLabel: 'V — ลาพักร้อน (Vacation)',
    bg: 'bg-emerald-100 dark:bg-emerald-950/80',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-700/80',
    active: 'bg-emerald-600 text-white border-emerald-600',
  },
  S: {
    code: 'S',
    label: 'Sick (ลาป่วย)',
    shortTh: 'ป่วย',
    optionLabel: 'S — ลาป่วย (Sick)',
    bg: 'bg-sky-100 dark:bg-sky-950/80',
    text: 'text-sky-800 dark:text-sky-300',
    border: 'border-sky-300 dark:border-sky-700/80',
    active: 'bg-sky-600 text-white border-sky-600',
  },
  G: {
    code: 'G',
    label: 'Personal (ลากิจ)',
    shortTh: 'ลากิจ',
    optionLabel: 'G — ลากิจ (Personal)',
    bg: 'bg-orange-100 dark:bg-orange-950/80',
    text: 'text-orange-800 dark:text-orange-300',
    border: 'border-orange-300 dark:border-orange-700/80',
    active: 'bg-orange-500 text-white border-orange-500',
  },
  T: {
    code: 'T',
    label: 'Training (อบรม)',
    shortTh: 'อบรม',
    optionLabel: 'T — อบรม (Training)',
    bg: 'bg-purple-100 dark:bg-purple-950/80',
    text: 'text-purple-800 dark:text-purple-300',
    border: 'border-purple-300 dark:border-purple-700/80',
    active: 'bg-purple-600 text-white border-purple-600',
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
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800/80',
    rowBg: 'bg-blue-50/70 dark:bg-blue-950/35',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
  'Team 1': {
    label: 'Team 1',
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800/80',
    rowBg: 'bg-blue-50/70 dark:bg-blue-950/35',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
  'Team 2': {
    label: 'Team 2',
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800/80',
    rowBg: 'bg-blue-50/70 dark:bg-blue-950/35',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
  'Team 3': {
    label: 'Team 3',
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800/80',
    rowBg: 'bg-blue-50/70 dark:bg-blue-950/35',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
  'Team 4': {
    label: 'Team 4',
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800/80',
    rowBg: 'bg-blue-50/70 dark:bg-blue-950/35',
    dot: 'bg-blue-500 dark:bg-blue-400',
  },
};

// Exact 17-member roster (ordered top-to-bottom by team)
export const EMPLOYEES: Employee[] = [
  // Lead (1)
  { id: '11148780', name: 'Kridsada R.', team: 'Lead', team_order: 0, sort_order: 1, quota_2027: 20, birthMonth: 7, birthDay: 8 },
  // Team 1 (5)
  { id: '11210754', name: 'Woramon P.', team: 'Team 1', team_order: 1, sort_order: 2, quota_2027: 15, birthMonth: 11, birthDay: 30 },
  { id: '11284338', name: 'Pavena Y.', team: 'Team 1', team_order: 1, sort_order: 3, quota_2027: 15, birthMonth: 9, birthDay: 9 },
  { id: '11314408', name: 'Akarabhumi K.', team: 'Team 1', team_order: 1, sort_order: 4, quota_2027: 15, birthMonth: 10, birthDay: 8 },
  { id: '30002582', name: 'Anucha S.', team: 'Team 1', team_order: 1, sort_order: 5, quota_2027: 20, birthMonth: 11, birthDay: 5 },
  { id: '11451796', name: 'Kannika L.', team: 'Team 1', team_order: 1, sort_order: 6, quota_2027: 10, birthMonth: 6, birthDay: 9 },
  // Team 2 (4)
  { id: '30003468', name: 'Sittiroj K.', team: 'Team 2', team_order: 2, sort_order: 7, quota_2027: 20, birthMonth: 1, birthDay: 4 },
  { id: '11272085', name: 'Panida T.', team: 'Team 2', team_order: 2, sort_order: 8, quota_2027: 15, birthMonth: 8, birthDay: 6 },
  { id: '30001207', name: 'Naraphat S.', team: 'Team 2', team_order: 2, sort_order: 9, quota_2027: 20, birthMonth: 4, birthDay: 24 },
  { id: '11272804', name: 'Rattana M.', team: 'Team 2', team_order: 2, sort_order: 10, quota_2027: 15, birthMonth: 11, birthDay: 25 },
  // Team 3 (5)
  { id: '30001015', name: 'Vanida P.', team: 'Team 3', team_order: 3, sort_order: 11, quota_2027: 20, birthMonth: 5, birthDay: 23 },
  { id: '11329034', name: 'Natta N.', team: 'Team 3', team_order: 3, sort_order: 12, quota_2027: 15, birthMonth: 7, birthDay: 15 },
  { id: '11337557', name: 'Wanna W.', team: 'Team 3', team_order: 3, sort_order: 13, quota_2027: 15, birthMonth: 1, birthDay: 19 },
  { id: '11449774', name: 'Taratep T.', team: 'Team 3', team_order: 3, sort_order: 14, quota_2027: 10, birthMonth: 1, birthDay: 2 },
  { id: '11389723', name: 'Sunisa N.', team: 'Team 3', team_order: 3, sort_order: 15, quota_2027: 15, birthMonth: 8, birthDay: 6 },
  // Team 4 (2)
  { id: '11121464', name: 'Ruangsak N.', team: 'Team 4', team_order: 4, sort_order: 16, quota_2027: 20, birthMonth: 3, birthDay: 2 },
  { id: '11359775', name: 'Thosathep P.', team: 'Team 4', team_order: 4, sort_order: 17, quota_2027: 15, birthMonth: 6, birthDay: 7 },
];

export const EMPLOYEE_ID_SET = new Set<string>(EMPLOYEES.map((e) => e.id));

export const EMPLOYEE_NAME_BY_ID: Record<string, string> = Object.fromEntries(
  EMPLOYEES.map((e) => [e.id, e.name])
);

export type NotifiableTeamName = 'Team 1' | 'Team 2' | 'Team 3' | 'Team 4';

export const NOTIFIABLE_TEAMS: NotifiableTeamName[] = [
  'Team 1',
  'Team 2',
  'Team 3',
  'Team 4',
];

/**
 * Top person (lowest sort_order) in each team is that team's Team Lead.
 * Overall Lead (11148780) is intentionally excluded from team notifications.
 */
export const TEAM_LEAD_BY_TEAM: Record<NotifiableTeamName, string> = {
  'Team 1': '11210754',
  'Team 2': '30003468',
  'Team 3': '30001015',
  'Team 4': '11121464',
};

/**
 * Returns the Team Lead who should be notified when `empId` takes leave.
 * Returns `null` for overall Lead (11148780) and for the 4 Team Leads themselves.
 */
export function getTeamLeadForMember(
  empId: string
): { team: NotifiableTeamName; leadId: string } | null {
  const emp = EMPLOYEES.find((e) => e.id === empId);
  if (!emp || emp.team === 'Lead') return null;
  const team = emp.team as NotifiableTeamName;
  const leadId = TEAM_LEAD_BY_TEAM[team];
  if (!leadId || leadId === empId) return null;
  return { team, leadId };
}

// วันหยุดประจำปีของสถาบันการเงิน (BOT) ปี 2027 (พ.ศ. 2570) — 18 วัน
export const BOT_HOLIDAYS_2027: BotHolidayMap = {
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

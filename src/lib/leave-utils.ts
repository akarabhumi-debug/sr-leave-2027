import type {
  BotHolidayMap,
  Employee,
  EmployeeStats,
  LeaveDataMap,
  LeaveDuration,
  LeaveType,
  MonthKpiStats,
  TeamFilter,
  TeamName,
} from '@/types/leave';
import {
  LEAVE_TYPES,
  MONTHS_SHORT_TH,
  TEAM_META,
  TEAM_ORDER,
  YEAR,
  type TeamMeta,
} from '@/constants/leaveConfig';

export const pad2 = (n: number): string => String(n).padStart(2, '0');

export const toDateStr = (y: number, mIdx: number, d: number): string =>
  `${y}-${pad2(mIdx + 1)}-${pad2(d)}`;

export const daysInMonth = (y: number, mIdx: number): number =>
  new Date(y, mIdx + 1, 0).getDate();

export const isWeekend = (y: number, mIdx: number, d: number): boolean => {
  const dow = new Date(y, mIdx, d).getDay();
  return dow === 0 || dow === 6;
};

export const durationWeight = (dur: LeaveDuration): number =>
  dur === 'FULL' ? 1 : 0.5;

export const formatDayCount = (n: number): string =>
  n % 1 === 0 ? String(n) : n.toFixed(1);

/**
 * Returns the default 0-based month index for the YEAR (2027) calendar:
 * - Before YEAR: 0 (January)
 * - During YEAR: real current month (0–11)
 * - After YEAR: 11 (December)
 */
export function getDefaultMonthIndex(now: Date = new Date()): number {
  const currentYear = now.getFullYear();
  if (currentYear < YEAR) return 0;
  if (currentYear > YEAR) return 11;
  return now.getMonth();
}

/**
 * Matches leave remarks indicating Block Leave (e.g. "block leave",
 * "Block Leave", "block-leave", "blockleave").
 */
export function isBlockLeaveRemark(remark?: string | null): boolean {
  if (!remark) return false;
  return /\bblock\s*-?\s*leave\b/i.test(remark) || /blockleave/i.test(remark);
}

/**
 * Syncs the Block Leave (VB) toggle switch with the remark string while
 * preserving any custom note entered by the employee.
 */
export function applyBlockLeaveToggleToRemark(
  remark: string,
  enable: boolean
): string {
  const trimmed = remark.trim();
  if (enable) {
    if (!trimmed) return 'Block Leave';
    if (isBlockLeaveRemark(trimmed)) return trimmed;
    return `Block Leave — ${trimmed}`;
  }
  return trimmed
    .replace(/^block\s*-?\s*leave\s*[—–\-:]*\s*/i, '')
    .replace(/\s*[—–\-:]*\s*block\s*-?\s*leave$/i, '')
    .replace(/\bblock\s*-?\s*leave\b/gi, '')
    .replace(/blockleave/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Matches leave remarks indicating Birthday leave (e.g. "birthday", "bd",
 * "bday", "hbd", "วันเกิด", "เบิร์ดเดย์").
 */
export function isBirthdayRemark(remark?: string | null): boolean {
  if (!remark) return false;
  return (
    /\b(birthday|b-?day|hbd|bd)\b/i.test(remark) ||
    /วันเกิด|เบิร์ดเดย์|เบิร์ธเดย์/.test(remark)
  );
}

/**
 * Returns true when Personal Leave (G) has a birthday-related remark
 * (excluding Block Leave remarks).
 */
export function isBirthdayLeave(
  type: LeaveType,
  remark?: string | null
): boolean {
  return (
    type === 'G' && !isBlockLeaveRemark(remark) && isBirthdayRemark(remark)
  );
}

/**
 * Display code for leave cells, lists, and Excel exports:
 * returns "VB" when remark indicates Block Leave.
 */
export function getLeaveDisplayCode(
  type: LeaveType,
  remark?: string | null
): string {
  return isBlockLeaveRemark(remark) ? 'VB' : type;
}

export function getLeaveDisplayStyle(
  type: LeaveType,
  remark?: string | null
): {
  code: string;
  label: string;
  bg: string;
  text: string;
  border: string;
  isBirthday: boolean;
} {
  if (isBlockLeaveRemark(remark)) {
    return {
      code: 'VB',
      label: 'Block Leave (VB)',
      bg: 'bg-emerald-200 dark:bg-emerald-900/90',
      text: 'text-emerald-900 dark:text-emerald-200',
      border: 'border-emerald-400 dark:border-emerald-600/80',
      isBirthday: false,
    };
  }
  if (isBirthdayLeave(type, remark)) {
    return {
      code: 'G',
      label: LEAVE_TYPES.G.label,
      bg: 'bg-orange-100 dark:bg-orange-950/75',
      text: 'text-orange-800 dark:text-orange-200',
      border: 'border-orange-300 dark:border-orange-600/80',
      isBirthday: true,
    };
  }
  const meta = LEAVE_TYPES[type] ?? LEAVE_TYPES.V;
  return {
    code: meta.code,
    label: meta.label,
    bg: meta.bg,
    text: meta.text,
    border: meta.border,
    isBirthday: false,
  };
}

export function getHolidayName(
  holidays: BotHolidayMap,
  dateStr: string
): string | null {
  return holidays[dateStr] ?? null;
}

export function getFilteredEmployees(
  employees: Employee[],
  teamFilter: TeamFilter
): Employee[] {
  if (teamFilter === 'ALL') return employees;
  return employees.filter((e) => e.team === teamFilter);
}

export interface TeamGroup {
  team: TeamName;
  meta: TeamMeta;
  members: Employee[];
}

export function getGroupedEmployees(employees: Employee[]): TeamGroup[] {
  const groups: TeamGroup[] = [];
  for (const team of TEAM_ORDER) {
    const members = employees.filter((e) => e.team === team);
    if (members.length > 0) {
      groups.push({ team, meta: TEAM_META[team], members });
    }
  }
  return groups;
}

/**
 * Computes 2027-only leave stats (No carry forward from 2026).
 * Remaining Vacation (Rest) = quota_2027 - total_V_used
 */
export function getEmpStats(
  emp: Employee,
  leaveData: LeaveDataMap,
  holidays: BotHolidayMap
): EmployeeStats {
  const recs = leaveData[emp.id] ?? {};
  let vTotal = 0;
  let sTotal = 0;
  let gTotal = 0;
  let tTotal = 0;
  let vH1 = 0;
  let vH2 = 0;

  for (const [dateStr, entry] of Object.entries(recs)) {
    if (!dateStr.startsWith(`${YEAR}-`)) continue;
    const [, mStr, dStr] = dateStr.split('-');
    const mIdx = parseInt(mStr, 10) - 1;
    const dNum = parseInt(dStr, 10);
    if (isWeekend(YEAR, mIdx, dNum) || getHolidayName(holidays, dateStr)) {
      continue;
    }

    const w = durationWeight(entry.duration);
    const effectiveType: LeaveType = isBlockLeaveRemark(entry.remark)
      ? 'V'
      : entry.type;
    if (effectiveType === 'V') {
      vTotal += w;
      if (mIdx < 6) vH1 += w;
      else vH2 += w;
    } else if (effectiveType === 'S') {
      sTotal += w;
    } else if (effectiveType === 'G') {
      gTotal += w;
    } else if (effectiveType === 'T') {
      tTotal += w;
    }
  }

  const eligible = emp.quota_2027;
  const restV = eligible - vTotal;
  const pctH1 = eligible > 0 ? Math.round((vH1 / eligible) * 100) : 0;

  return {
    eligible,
    vTotal,
    sTotal,
    gTotal,
    tTotal,
    vH1,
    vH2,
    restV,
    pctH1,
  };
}

export function getWorkingDatesInRange(
  startStr: string,
  endStr: string,
  holidays: BotHolidayMap
): string[] {
  if (!startStr || !endStr || endStr < startStr) return [];
  const dates: string[] = [];
  const cur = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);

  if (Number.isNaN(cur.getTime()) || Number.isNaN(end.getTime())) return [];

  while (cur <= end) {
    const y = cur.getFullYear();
    const mIdx = cur.getMonth();
    const d = cur.getDate();
    const dStr = toDateStr(y, mIdx, d);
    if (y === YEAR && !isWeekend(y, mIdx, d) && !getHolidayName(holidays, dStr)) {
      dates.push(dStr);
    }
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

/**
 * Returns true if the entry counts as an actual leave/absence in totals,
 * headcounts, KPIs, and zero-leave-day checks.
 * Training ('T') is shown for visibility only and is never summed into any total.
 */
export function isCountableLeave(entry: {
  type: LeaveType;
  remark?: string | null;
}): boolean {
  const effectiveType: LeaveType = isBlockLeaveRemark(entry.remark)
    ? 'V'
    : entry.type;
  return effectiveType !== 'T';
}

export function computeMonthKpi(
  empList: Employee[],
  monthIdx: number,
  leaveData: LeaveDataMap,
  holidays: BotHolidayMap
): MonthKpiStats {
  const totalDays = daysInMonth(YEAR, monthIdx);
  let monthLeaves = 0;
  let peakDayCount = 0;
  let peakDayLabel = '-';
  let workingDaysCount = 0;
  const zeroLeaveDays: MonthKpiStats['zeroLeaveDays'] = [];

  for (let d = 1; d <= totalDays; d++) {
    const dStr = toDateStr(YEAR, monthIdx, d);
    if (isWeekend(YEAR, monthIdx, d) || getHolidayName(holidays, dStr)) {
      continue;
    }
    workingDaysCount++;
    let dayLeaveCount = 0;
    for (const emp of empList) {
      const entry = leaveData[emp.id]?.[dStr];
      if (!entry || !isCountableLeave(entry)) continue;
      dayLeaveCount++;
      monthLeaves += durationWeight(entry.duration);
    }
    if (dayLeaveCount === 0) {
      const dow = new Date(YEAR, monthIdx, d).getDay();
      zeroLeaveDays.push({ day: d, dow, dateStr: dStr });
    }
    if (dayLeaveCount > peakDayCount) {
      peakDayCount = dayLeaveCount;
      peakDayLabel = `${d} ${MONTHS_SHORT_TH[monthIdx]}`;
    }
  }

  return {
    memberCount: empList.length,
    monthLeaves,
    peakDayCount,
    peakDayLabel,
    workingDaysCount,
    zeroLeaveDays,
  };
}

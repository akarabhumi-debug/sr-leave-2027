import type {
  BotHolidayMap,
  Employee,
  EmployeeStats,
  LeaveDataMap,
  LeaveDuration,
  LeaveEntryRow,
  MonthKpiStats,
  TeamFilter,
  TeamName,
} from '@/types/leave';
import {
  MONTHS_SHORT_TH,
  TEAM_META,
  TEAM_ORDER,
  YEAR,
  type TeamMeta,
} from '@/lib/constants';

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

export function getHolidayName(
  holidays: BotHolidayMap,
  dateStr: string
): string | null {
  return holidays[dateStr] ?? null;
}

export function rowsToLeaveDataMap(rows: LeaveEntryRow[]): LeaveDataMap {
  const map: LeaveDataMap = {};
  for (const row of rows) {
    const dateKey = String(row.leave_date).slice(0, 10);
    if (!dateKey.startsWith(`${YEAR}-`)) continue;
    if (!map[row.emp_id]) {
      map[row.emp_id] = {};
    }
    map[row.emp_id][dateKey] = {
      id: row.id,
      type: row.leave_type,
      duration: row.duration,
      remark: row.remark ?? '',
    };
  }
  return map;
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
  let pTotal = 0;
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
    if (entry.type === 'V') {
      vTotal += w;
      if (mIdx < 6) vH1 += w;
      else vH2 += w;
    } else if (entry.type === 'S') {
      sTotal += w;
    } else if (entry.type === 'G') {
      gTotal += w;
    } else if (entry.type === 'T') {
      tTotal += w;
    } else if (entry.type === 'P') {
      pTotal += w;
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
    pTotal,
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

  for (let d = 1; d <= totalDays; d++) {
    const dStr = toDateStr(YEAR, monthIdx, d);
    if (isWeekend(YEAR, monthIdx, d) || getHolidayName(holidays, dStr)) {
      continue;
    }
    let dayCount = 0;
    for (const emp of empList) {
      const entry = leaveData[emp.id]?.[dStr];
      if (entry) {
        dayCount++;
        monthLeaves += durationWeight(entry.duration);
      }
    }
    if (dayCount > peakDayCount) {
      peakDayCount = dayCount;
      peakDayLabel = `${d} ${MONTHS_SHORT_TH[monthIdx]}`;
    }
  }

  return {
    memberCount: empList.length,
    monthLeaves,
    peakDayCount,
    peakDayLabel,
  };
}

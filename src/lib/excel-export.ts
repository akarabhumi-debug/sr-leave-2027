import * as XLSX from 'xlsx';
import type { BotHolidayMap, Employee, LeaveDataMap } from '@/types/leave';
import {
  DAYS_SHORT_TH,
  MONTHS_SHORT_TH,
  MONTHS_TH,
  YEAR,
} from '@/constants/leaveConfig';
import {
  daysInMonth,
  durationWeight,
  getEmpStats,
  getHolidayName,
  getLeaveDisplayCode,
  isBlockLeaveRemark,
  isCountableLeave,
  isWeekend,
  toDateStr,
} from '@/lib/leave-utils';

/**
 * Exports Leave_Record_System_Resolution_2027.xlsx with 3 sheets:
 * 1. Leave Record 2027 (12 months stacked, Employee ID only, BOT markers, Daily Headcount)
 * 2. Annual Summary 2027 (Quota 2027, V/S/G/T, Rest 2027, Jan-Jun V, Jan-Jun %, Jul-Dec V)
 * 3. BOT Holidays 2027 (Date, BOT Holiday 2027)
 */
export function exportLeaveRecordToExcel(
  employees: Employee[],
  leaveData: LeaveDataMap,
  holidays: BotHolidayMap
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Leave Record 2027 (All 12 months stacked, with Team column)
  const recordRows: (string | number)[][] = [];

  for (let m = 0; m < 12; m++) {
    const totalDays = daysInMonth(YEAR, m);
    const header1: (string | number)[] = [
      `${MONTHS_TH[m]} ${YEAR}`,
      'Team',
      'Employee ID',
    ];
    const header2: (string | number)[] = ['', '', 'Day'];

    for (let d = 1; d <= 31; d++) {
      if (d <= totalDays) {
        const dow = new Date(YEAR, m, d).getDay();
        header1.push(d);
        header2.push(DAYS_SHORT_TH[dow]);
      } else {
        header1.push('');
        header2.push('');
      }
    }

    header1.push('V', 'S', 'G', 'T', 'Total', 'Remarks');
    header2.push('', '', '', '', '', '');
    recordRows.push(header1, header2);

    const dailyCnt = new Array<number>(32).fill(0);

    for (const emp of employees) {
      const recs = leaveData[emp.id] ?? {};
      const row: (string | number)[] = [MONTHS_SHORT_TH[m], emp.team, emp.id];
      let v = 0;
      let s = 0;
      let g = 0;
      let t = 0;
      const remarks: string[] = [];

      for (let d = 1; d <= 31; d++) {
        if (d > totalDays) {
          row.push('');
          continue;
        }
        const dStr = toDateStr(YEAR, m, d);
        if (getHolidayName(holidays, dStr)) {
          row.push('BOT');
        } else if (isWeekend(YEAR, m, d)) {
          row.push('');
        } else if (recs[dStr]) {
          const entry = recs[dStr];
          const w = durationWeight(entry.duration);
          const displayCode = getLeaveDisplayCode(entry.type, entry.remark);
          const effectiveType = isBlockLeaveRemark(entry.remark)
            ? 'V'
            : entry.type;
          if (isCountableLeave(entry)) {
            dailyCnt[d]++;
          }
          row.push(
            entry.duration === 'FULL' ? displayCode : `${displayCode} .5`
          );
          if (effectiveType === 'V') v += w;
          else if (effectiveType === 'S') s += w;
          else if (effectiveType === 'G') g += w;
          else if (effectiveType === 'T') t += w;
          if (entry.remark) {
            remarks.push(`${d}/${m + 1}: ${entry.remark}`);
          }
        } else {
          row.push('');
        }
      }

      // Total excludes Training (T)
      row.push(v, s, g, t, v + s + g, remarks.join('; '));
      recordRows.push(row);
    }

    const cntRow: (string | number)[] = ['', '', 'Daily Headcount'];
    for (let d = 1; d <= 31; d++) {
      cntRow.push(d <= totalDays ? dailyCnt[d] : '');
    }
    recordRows.push(cntRow, []);
  }

  const wsRecord = XLSX.utils.aoa_to_sheet(recordRows);
  wsRecord['!cols'] = [
    { wch: 16 },
    { wch: 10 },
    { wch: 15 },
    ...Array.from({ length: 31 }, () => ({ wch: 6 })),
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 7 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, wsRecord, 'Leave Record 2027');

  // Sheet 2: Annual Summary 2027
  const summaryRows: (string | number)[][] = [
    [
      'Team',
      'Employee ID',
      'Quota 2027',
      'V (Vacation)',
      'S (Sick)',
      'G (Personal)',
      'T (Training)',
      'Rest 2027',
      'Jan-Jun (V)',
      'Jan-Jun (%)',
      'Jul-Dec (V)',
    ],
  ];

  for (const emp of employees) {
    const s = getEmpStats(emp, leaveData, holidays);
    summaryRows.push([
      emp.team,
      emp.id,
      s.eligible,
      s.vTotal,
      s.sTotal,
      s.gTotal,
      s.tTotal,
      s.restV,
      s.vH1,
      `${s.pctH1}%`,
      s.vH2,
    ]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 10 },
    { wch: 14 },
    { wch: 12 },
    { wch: 13 },
    { wch: 10 },
    { wch: 13 },
    { wch: 13 },
    { wch: 11 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Annual Summary 2027');

  // Sheet 3: BOT Holidays 2027
  const holRows: (string | number)[][] = [['Date', 'BOT Holiday 2027']];
  const sortedHolidays = Object.entries(holidays).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  for (const [dt, name] of sortedHolidays) {
    holRows.push([dt, name]);
  }

  const wsHol = XLSX.utils.aoa_to_sheet(holRows);
  wsHol['!cols'] = [{ wch: 14 }, { wch: 68 }];
  XLSX.utils.book_append_sheet(wb, wsHol, 'BOT Holidays 2027');

  XLSX.writeFile(wb, `Leave_Record_System_Resolution_${YEAR}.xlsx`);
}

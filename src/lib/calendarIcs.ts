import { LEAVE_TYPES, YEAR } from '@/constants/leaveConfig';
import { isBlockLeaveRemark } from '@/lib/leave-utils';
import type { LeaveDuration, LeaveRecord, LeaveType } from '@/types/leave';

export interface CalendarLeaveEventInput {
  leaveDate: string; // YYYY-MM-DD
  type: LeaveType;
  duration: LeaveDuration;
  remark?: string;
  updatedAt?: string; // ISO timestamp (optional)
}

const LEAVE_TITLE_TH: Record<LeaveType, string> = {
  V: 'ลาพักร้อน',
  S: 'ลาป่วย',
  G: 'ลากิจ',
  T: 'อบรม',
};

const DURATION_LABEL_TH: Record<LeaveDuration, string> = {
  FULL: 'เต็มวัน (1.0 วัน)',
  AM: 'ครึ่งเช้า (08:30 – 12:00)',
  PM: 'ครึ่งบ่าย (13:00 – 17:30)',
};

/**
 * Escape text according to RFC 5545 section 3.3.11.
 */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Fold an iCalendar content line at <= 75 UTF-8 octets without splitting
 * multi-byte UTF-8 characters (such as Thai script).
 */
function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const parts: string[] = [];
  let current = '';
  let currentBytes = 0;
  let limit = 75;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > limit && current.length > 0) {
      parts.push(current);
      current = ` ${ch}`;
      currentBytes = 1 + chBytes;
      limit = 75;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }

  if (current.length > 0) {
    parts.push(current);
  }

  return parts.join('\r\n');
}

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function toCompactDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

function addOneCalendarDayCompact(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
}

/**
 * Build an RFC 5545 iCalendar (.ics) string strictly scoped to a single
 * employee's 2027 leave entries. Never includes other employees or real names.
 */
export function buildPersonalLeaveIcs(
  empId: string,
  entries: CalendarLeaveEventInput[],
  now: Date = new Date()
): string {
  const dtstamp = formatUtcTimestamp(now);
  const sorted = [...entries]
    .filter((e) => e.leaveDate.startsWith(`${YEAR}-`))
    .sort((a, b) => a.leaveDate.localeCompare(b.leaveDate));

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//System Resolution//Leave Record 2027//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`วันลา ${YEAR} — ${empId}`)}`,
    `X-WR-CALDESC:${escapeIcsText(`ปฏิทินวันลาส่วนตัวปี ${YEAR} เฉพาะรหัสพนักงาน ${empId}`)}`,
    'X-WR-TIMEZONE:Asia/Bangkok',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Bangkok',
    'X-LIC-LOCATION:Asia/Bangkok',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:+07',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const entry of sorted) {
    const isBlock = isBlockLeaveRemark(entry.remark);
    const meta = LEAVE_TYPES[entry.type] ?? LEAVE_TYPES.V;
    const code = isBlock ? 'VB' : meta.code;
    const titleTh = isBlock
      ? 'Block Leave'
      : (LEAVE_TITLE_TH[entry.type] ?? meta.shortTh);
    const suffix =
      entry.duration === 'AM'
        ? ' (ครึ่งเช้า)'
        : entry.duration === 'PM'
          ? ' (ครึ่งบ่าย)'
          : '';
    const summary = `[${code}] ${titleTh}${suffix}`;

    const descParts = [
      `รหัสพนักงาน: ${empId}`,
      `ประเภท: ${isBlock ? 'Block Leave (VB)' : meta.label}`,
      `ระยะเวลา: ${DURATION_LABEL_TH[entry.duration]}`,
    ];
    const cleanRemark = entry.remark?.trim();
    if (cleanRemark) {
      descParts.push(`หมายเหตุ: ${cleanRemark}`);
    }
    descParts.push('แหล่งข้อมูล: System Resolution — Leave Record 2027');

    const compactDate = toCompactDate(entry.leaveDate);
    const uid = `sr-leave-${YEAR}-${empId}-${entry.leaveDate}@sr-leave-2027.vercel.app`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${dtstamp}`);

    if (entry.updatedAt) {
      const parsed = new Date(entry.updatedAt);
      if (!Number.isNaN(parsed.getTime())) {
        lines.push(`LAST-MODIFIED:${formatUtcTimestamp(parsed)}`);
      }
    }

    if (entry.duration === 'FULL') {
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      lines.push(`DTEND;VALUE=DATE:${addOneCalendarDayCompact(entry.leaveDate)}`);
    } else if (entry.duration === 'AM') {
      lines.push(`DTSTART;TZID=Asia/Bangkok:${compactDate}T083000`);
      lines.push(`DTEND;TZID=Asia/Bangkok:${compactDate}T120000`);
    } else {
      lines.push(`DTSTART;TZID=Asia/Bangkok:${compactDate}T130000`);
      lines.push(`DTEND;TZID=Asia/Bangkok:${compactDate}T173000`);
    }

    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    lines.push('STATUS:CONFIRMED');
    lines.push('TRANSP:OPAQUE');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

/**
 * Convert a single employee's in-memory record map into CalendarLeaveEventInput[].
 */
export function toCalendarEvents(
  records: Record<string, LeaveRecord> | undefined
): CalendarLeaveEventInput[] {
  if (!records) return [];
  return Object.entries(records).map(([leaveDate, rec]) => ({
    leaveDate,
    type: rec.type,
    duration: rec.duration,
    remark: rec.remark,
  }));
}

/**
 * Trigger a browser download of a personal .ics file for immediate mobile/desktop import.
 */
export function downloadPersonalIcsFile(
  empId: string,
  records: Record<string, LeaveRecord> | undefined
): number {
  const events = toCalendarEvents(records);
  const icsContent = buildPersonalLeaveIcs(empId, events);
  const blob = new Blob([icsContent], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Leave_${YEAR}_${empId}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return events.length;
}

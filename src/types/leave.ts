export type LeaveType = 'V' | 'S' | 'G' | 'T';

export type LeaveDuration = 'FULL' | 'AM' | 'PM';

export type TeamName = 'Lead' | 'Team 1' | 'Team 2' | 'Team 3' | 'Team 4';

export type TeamFilter = 'ALL' | TeamName;

export type TabMode = 'calendar' | 'summary';

export type MobileCalendarMode = 'grid' | 'matrix';

export type RealtimeStatus = 'connecting' | 'live' | 'offline' | 'unconfigured';

export interface Employee {
  id: string;
  name: string;
  team: TeamName;
  team_order: number;
  sort_order: number;
  quota_2027: number;
  birthMonth: number;
  birthDay: number;
}

export type BotHolidayMap = Record<string, string>;

export interface LeaveRecord {
  id?: string;
  type: LeaveType;
  duration: LeaveDuration;
  remark: string;
}

/** Map of emp_id -> (YYYY-MM-DD -> LeaveRecord) */
export type LeaveDataMap = Record<string, Record<string, LeaveRecord>>;

export interface EmployeeStats {
  eligible: number;
  vTotal: number;
  sTotal: number;
  gTotal: number;
  tTotal: number;
  vH1: number;
  vH2: number;
  restV: number;
  pctH1: number;
}

export interface ZeroLeaveDay {
  day: number;
  dow: number;
  dateStr: string;
}

export interface MonthKpiStats {
  memberCount: number;
  monthLeaves: number;
  peakDayCount: number;
  peakDayLabel: string;
  workingDaysCount: number;
  zeroLeaveDays: ZeroLeaveDay[];
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

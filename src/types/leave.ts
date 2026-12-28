export type LeaveType = 'V' | 'S' | 'G' | 'T' | 'P';

export type LeaveDuration = 'FULL' | 'AM' | 'PM';

export type TeamName = 'Lead' | 'Team 1' | 'Team 2' | 'Team 3' | 'Team 4';

export type TeamFilter = 'ALL' | TeamName;

export type TabMode = 'calendar' | 'summary';

export type MobileCalendarMode = 'grid' | 'matrix';

export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected' | 'local';

export interface Employee {
  id: string;
  team: TeamName;
  team_order: number;
  sort_order: number;
  quota_2027: number;
}

export interface BotHoliday {
  holiday_date: string;
  name_th: string;
}

export type BotHolidayMap = Record<string, string>;

export interface LeaveEntryRow {
  id?: string;
  emp_id: string;
  leave_date: string;
  leave_type: LeaveType;
  duration: LeaveDuration;
  remark: string | null;
  updated_at?: string;
}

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
  pTotal: number;
  vH1: number;
  vH2: number;
  restV: number;
  pctH1: number;
}

export interface MonthKpiStats {
  memberCount: number;
  monthLeaves: number;
  peakDayCount: number;
  peakDayLabel: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

'use client';

import React from 'react';
import type {
  Employee,
  RealtimeStatus,
  TabMode,
  TeamFilter,
} from '@/types/leave';
import { MONTHS_TH, TEAM_ORDER, YEAR } from '@/constants/leaveConfig';

interface HeaderProps {
  employees: Employee[];
  currentUser: Employee | null;
  currentTab: TabMode;
  currentMonth: number;
  teamFilter: TeamFilter;
  realtimeStatus: RealtimeStatus;
  onLogout: () => void;
  onOpenRangeModal: () => void;
  onOpenSyncModal: () => void;
  onExportExcel: () => void;
  onSwitchTab: (tab: TabMode) => void;
  onChangeMonth: (delta: number) => void;
  onSelectMonth: (monthIdx: number) => void;
  onTeamFilterChange: (team: TeamFilter) => void;
}

export function Header({
  employees,
  currentUser,
  currentTab,
  currentMonth,
  teamFilter,
  realtimeStatus,
  onLogout,
  onOpenRangeModal,
  onOpenSyncModal,
  onExportExcel,
  onSwitchTab,
  onChangeMonth,
  onSelectMonth,
  onTeamFilterChange,
}: HeaderProps) {
  const isCalendarTab = currentTab === 'calendar';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 md:sticky md:top-0 z-30 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-3 sm:py-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Brand / Title */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-brand-400 text-brand-950 flex items-center justify-center shadow-sm shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-snug tracking-tight">
                    System Resolution — Leave 2027
                  </h1>
                  {realtimeStatus === 'live' && (
                    <span
                      id="liveSyncBadge"
                      title="ซิงค์ข้อมูลอัตโนมัติแบบเรียลไทม์ทั้งทีม"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold leading-normal bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Sync
                    </span>
                  )}
                  {realtimeStatus === 'connecting' && (
                    <span
                      id="liveSyncBadge"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold leading-normal bg-amber-50 text-amber-700 border border-amber-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Syncing
                    </span>
                  )}
                  {realtimeStatus === 'offline' && (
                    <span
                      id="liveSyncBadge"
                      title="ออฟไลน์ — ระบบจะซิงค์ข้อมูลอัตโนมัติเมื่อกลับมาออนไลน์"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold leading-normal bg-rose-50 text-rose-700 border border-rose-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Offline
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Logged-in User Badge & Switch User */}
            {currentUser && (
              <div
                id="userBadgeBox"
                className="inline-flex items-center justify-between gap-2 pl-3 pr-1.5 py-1 rounded-xl bg-brand-50 border border-brand-200 text-xs leading-normal w-full sm:w-auto"
              >
                <div className="flex items-center gap-1.5 text-brand-950 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-brand-400 shrink-0" />
                  <span
                    id="currentUserLabel"
                    className="truncate"
                  >
                    <span className="font-bold font-mono tabular-nums">
                      {currentUser.id}
                    </span>{' '}
                    <span className="font-semibold text-brand-900">
                      {currentUser.name}
                    </span>{' '}
                    <span className="text-brand-700 font-medium">
                      ({currentUser.team})
                    </span>
                  </span>
                </div>
                <button
                  id="switchUserBtn"
                  type="button"
                  onClick={onLogout}
                  title="ออกจากระบบ / เปลี่ยนรหัสพนักงาน"
                  className="min-h-[40px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded-lg bg-white text-slate-700 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 border border-brand-200 font-semibold leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 active:scale-[0.98] shrink-0"
                >
                  เปลี่ยน
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              {/* Quick Add Range Button */}
              <button
                id="quickRangeBtn"
                type="button"
                onClick={onOpenRangeModal}
                disabled={!currentUser}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold leading-normal bg-brand-400 text-brand-950 hover:bg-brand-500 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span>ลงวันหยุด</span>
              </button>

              {/* Personal Calendar Sync Button */}
              <button
                id="syncCalendarBtn"
                type="button"
                onClick={onOpenSyncModal}
                disabled={!currentUser}
                title="ซิงค์วันลาส่วนตัวเข้าปฏิทินมือถือ (iOS / Android)"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium leading-normal bg-white text-slate-700 border border-slate-200 hover:bg-brand-50 hover:text-brand-800 hover:border-brand-300 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-brand-700 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span>Sync ปฏิทิน</span>
              </button>

              {/* Export to Excel Button */}
              <button
                id="exportExcelBtn"
                type="button"
                onClick={onExportExcel}
                title="ส่งออกข้อมูลเป็นไฟล์ Excel (.xlsx)"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium leading-normal bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-emerald-700 hover:border-emerald-300 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-offset-1"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-emerald-600 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span>Export Excel</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub Toolbar: Tabs + Month Selector + Team Filter + Legend */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5">
            {/* Main Navigation Tabs */}
            <div
              role="tablist"
              aria-label="มุมมองตารางวันลา"
              className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 w-full sm:w-auto"
            >
              <button
                id="tabCalendarBtn"
                role="tab"
                aria-selected={isCalendarTab}
                type="button"
                onClick={() => onSwitchTab('calendar')}
                className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold leading-normal transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                  isCalendarTab
                    ? 'bg-white text-brand-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ตารางรายเดือน
              </button>
              <button
                id="tabSummaryBtn"
                role="tab"
                aria-selected={!isCalendarTab}
                type="button"
                onClick={() => onSwitchTab('summary')}
                className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold leading-normal transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                  !isCalendarTab
                    ? 'bg-white text-brand-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                สรุปทั้งปี 2027
              </button>
            </div>

            {/* Month Selector (Shown only on Calendar Tab) */}
            {isCalendarTab && (
              <div
                id="monthControls"
                className="flex items-center gap-1.5 w-full sm:w-auto"
              >
                <button
                  id="prevMonthBtn"
                  type="button"
                  onClick={() => onChangeMonth(-1)}
                  className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 shrink-0"
                  aria-label="เดือนก่อนหน้า"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <select
                  id="monthSelect"
                  value={currentMonth}
                  onChange={(e) => onSelectMonth(parseInt(e.target.value, 10))}
                  aria-label="เลือกเดือน"
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] text-sm font-semibold leading-normal bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
                >
                  {MONTHS_TH.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m} {YEAR}
                    </option>
                  ))}
                </select>
                <button
                  id="nextMonthBtn"
                  type="button"
                  onClick={() => onChangeMonth(1)}
                  className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 shrink-0"
                  aria-label="เดือนถัดไป"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            )}

            {/* Team Filter */}
            <select
              id="teamFilterSelect"
              value={teamFilter}
              onChange={(e) => onTeamFilterChange(e.target.value as TeamFilter)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] text-xs sm:text-sm font-semibold leading-normal bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
              aria-label="กรองตามทีม"
            >
              <option value="ALL">ทุกทีม ({employees.length} คน)</option>
              {TEAM_ORDER.map((team) => {
                const count = employees.filter((e) => e.team === team).length;
                return (
                  <option key={team} value={team}>
                    {team} ({count} คน)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Leave Type Legend */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 py-0.5 sm:py-0 text-xs font-medium leading-normal text-slate-600">
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="font-bold">V</span> พักร้อน
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-200/80 text-emerald-900 border border-emerald-400">
              <span className="font-bold">VB</span> Block Leave
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
              <span className="font-bold">S</span> ลาป่วย
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200">
              <span className="font-bold">G</span> ลากิจ
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
              <span className="font-bold">T</span> อบรม
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> วันหยุด BOT
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

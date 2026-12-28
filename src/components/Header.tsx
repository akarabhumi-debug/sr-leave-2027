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
  onExportExcel,
  onSwitchTab,
  onChangeMonth,
  onSelectMonth,
  onTeamFilterChange,
}: HeaderProps) {
  const isCalendarTab = currentTab === 'calendar';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
          {/* Brand / Title */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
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
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-lg font-bold text-slate-900 leading-tight truncate">
                    System Resolution — Leave 2027
                  </h1>
                  {realtimeStatus === 'live' && (
                    <span
                      id="liveSyncBadge"
                      title="ซิงค์ข้อมูลอัตโนมัติแบบเรียลไทม์ทั้งทีม"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Sync
                    </span>
                  )}
                  {realtimeStatus === 'connecting' && (
                    <span
                      id="liveSyncBadge"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Syncing
                    </span>
                  )}
                  {realtimeStatus === 'offline' && (
                    <span
                      id="liveSyncBadge"
                      title="ออฟไลน์ — ระบบจะซิงค์ข้อมูลอัตโนมัติเมื่อกลับมาออนไลน์"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Offline
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                  Team {employees.length} คน • วันหยุด BOT 2027 • กฎ 50% ครึ่งปีแรก
                </p>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Logged-in User Badge & Switch User */}
            {currentUser && (
              <div
                id="userBadgeBox"
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-xs"
              >
                <div className="flex items-center gap-1.5 text-indigo-800">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  <span className="text-indigo-500 font-medium hidden sm:inline">
                    รหัส:
                  </span>
                  <span id="currentUserLabel" className="font-bold font-mono">
                    {currentUser.id} ({currentUser.team})
                  </span>
                </div>
                <button
                  id="switchUserBtn"
                  type="button"
                  onClick={onLogout}
                  title="ออกจากระบบ / เปลี่ยนรหัสพนักงาน"
                  className="px-2 py-1 rounded-lg bg-white text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-indigo-100 font-medium transition-colors"
                >
                  เปลี่ยน
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              {/* Quick Add Range Button */}
              <button
                id="quickRangeBtn"
                type="button"
                onClick={onOpenRangeModal}
                disabled={!currentUser}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-sm disabled:opacity-50"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4"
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

              {/* Export to Excel Button */}
              <button
                id="exportExcelBtn"
                type="button"
                onClick={onExportExcel}
                title="ส่งออกข้อมูลเป็นไฟล์ Excel (.xlsx)"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-emerald-700 hover:border-emerald-300 active:scale-[0.98] transition-all shadow-sm"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-emerald-600"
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
                <span className="hidden sm:inline">Export Excel</span>
                <span className="sm:hidden">Excel</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub Toolbar: Tabs + Month Selector + Team Filter + Legend */}
        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5">
            {/* Main Navigation Tabs */}
            <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 w-full sm:w-auto">
              <button
                id="tabCalendarBtn"
                type="button"
                onClick={() => onSwitchTab('calendar')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isCalendarTab
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ตารางรายเดือน
              </button>
              <button
                id="tabSummaryBtn"
                type="button"
                onClick={() => onSwitchTab('summary')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !isCalendarTab
                    ? 'bg-white text-indigo-700 shadow-sm'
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
                  className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors shrink-0"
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
                  className="flex-1 sm:flex-none text-sm font-semibold bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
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
                  className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors shrink-0"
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
              className="w-full sm:w-auto text-xs sm:text-sm font-semibold bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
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

          {/* Leave Type Legend (Horizontally scrollable on mobile) */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap text-[11px] font-medium text-slate-600">
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="font-bold">V</span> พักร้อน
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
              <span className="font-bold">S</span> ลาป่วย
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200">
              <span className="font-bold">G</span> ลาราชการ
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
              <span className="font-bold">T</span> อบรม
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              <span className="font-bold">P</span> ลากิจ
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> วันหยุด BOT
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

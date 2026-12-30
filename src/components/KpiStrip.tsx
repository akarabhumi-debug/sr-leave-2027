'use client';

import React, { useState } from 'react';
import type { MonthKpiStats, TeamFilter } from '@/types/leave';
import {
  DAYS_SHORT_TH,
  EMPLOYEES,
  MONTHS_SHORT_TH,
  MONTHS_TH,
  YEAR,
} from '@/constants/leaveConfig';

interface KpiStripProps {
  kpi: MonthKpiStats;
  currentMonth: number;
  teamFilter: TeamFilter;
  canQuickAdd: boolean;
  onSelectZeroLeaveDate?: (dateStr: string, anchorRect: DOMRect) => void;
}

export function KpiStrip({
  kpi,
  currentMonth,
  teamFilter,
  canQuickAdd,
  onSelectZeroLeaveDate,
}: KpiStripProps) {
  const [showZeroLeavePanel, setShowZeroLeavePanel] = useState(false);

  const teamScopeText = teamFilter === 'ALL' ? 'ทั้งทีม' : teamFilter;
  const zeroCount = kpi.zeroLeaveDays.length;

  const monthlyBirthdays = EMPLOYEES.filter(
    (emp) =>
      emp.birthMonth === currentMonth + 1 &&
      (teamFilter === 'ALL' || emp.team === teamFilter)
  ).sort((a, b) => a.birthDay - b.birthDay || a.sort_order - b.sort_order);
  const hasBirthdays = monthlyBirthdays.length > 0;

  return (
    <div id="kpiStrip" className="space-y-2.5">
      <div className="grid grid-cols-5 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {/* Card 1: Monthly Birthdays (Style A — inline pills) */}
        <div
          id="birthdayKpiCard"
          className={`col-span-5 sm:col-span-1 rounded-2xl border p-3 sm:p-4 shadow-sm transition-colors ${
            hasBirthdays
              ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-700/60'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 ${
                  hasBirthdays
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <path
                  d="M10 2.2c.8.9 1.1 1.6.9 2.3-.1.5-.5.8-.9.8s-.8-.3-.9-.8c-.2-.7.1-1.4.9-2.3Z"
                  fill="currentColor"
                />
                <rect
                  x="9.2"
                  y="5.8"
                  width="1.6"
                  height="2.6"
                  rx="0.5"
                  fill="currentColor"
                  opacity="0.85"
                />
                <rect
                  x="3"
                  y="8.8"
                  width="14"
                  height="8.4"
                  rx="2.2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M3.3 12.1c1 .9 2 .9 3 0 1 .9 2.2.9 3.2 0 1 .9 2.2.9 3.2 0 1 .9 2 .9 3 0"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </svg>
              <span
                className={`text-xs leading-normal truncate ${
                  hasBirthdays
                    ? 'font-semibold text-amber-800 dark:text-amber-300'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                วันเกิดเดือน{MONTHS_TH[currentMonth]}
              </span>
            </div>
            <span
              className={`shrink-0 text-[11px] font-semibold rounded-md px-2 py-0.5 leading-normal tabular-nums border ${
                hasBirthdays
                  ? 'text-amber-800 dark:text-amber-200 bg-amber-100/90 dark:bg-amber-950/80 border-amber-300/80 dark:border-amber-700/70'
                  : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {monthlyBirthdays.length} คน
            </span>
          </div>

          {hasBirthdays ? (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {monthlyBirthdays.map((emp) => (
                <span
                  key={emp.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold leading-normal bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/70"
                >
                  <span className="font-bold tabular-nums">
                    {emp.birthDay} {MONTHS_SHORT_TH[currentMonth]}
                  </span>
                  <span>{emp.name}</span>
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-2 text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
              ไม่มีวันเกิดในเดือน{MONTHS_TH[currentMonth]}
            </div>
          )}
        </div>

        {/* Card 2: Peak Daily Off Count (excludes Training T) */}
        <div
          title="ไม่นับวันอบรม (T)"
          className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-sm"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-normal truncate">
            หยุดสูงสุด/วัน
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {kpi.peakDayCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 leading-normal truncate">
              {kpi.peakDayLabel !== '-' ? `(${kpi.peakDayLabel})` : 'คน'}
            </span>
          </div>
        </div>

        {/* Card 3: Days with No Leave (Expandable) */}
        <button
          id="zeroLeaveKpiCard"
          type="button"
          onClick={() => setShowZeroLeavePanel((prev) => !prev)}
          aria-expanded={showZeroLeavePanel}
          className={`col-span-3 sm:col-span-1 text-left rounded-2xl border p-3 sm:p-4 shadow-sm transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-950 ${
            showZeroLeavePanel
              ? 'bg-emerald-50/70 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 ring-2 ring-emerald-500/15'
              : 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/80 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/30'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 leading-normal truncate">
              วันที่ไม่มีคนลา ({MONTHS_SHORT_TH[currentMonth]})
            </span>
            <span className="shrink-0 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 rounded-md px-2 py-0.5 leading-normal">
              {showZeroLeavePanel ? 'ซ่อน ▴' : 'ดูวันที่ ▾'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {zeroCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 leading-normal truncate">
              / {kpi.workingDaysCount} วันทำงาน
            </span>
          </div>
        </button>
      </div>

      {/* Expandable Zero-Leave Dates Panel */}
      {showZeroLeavePanel && (
        <div
          id="zeroLeavePanel"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/80 p-3.5 sm:p-4 shadow-sm animate-pop space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                วันทำงานที่ไม่มีคนลา ({teamScopeText} — {MONTHS_TH[currentMonth]}{' '}
                {YEAR})
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                ({zeroCount} / {kpi.workingDaysCount} วันทำงาน)
              </span>
            </div>
            {canQuickAdd && zeroCount > 0 && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                คลิกวันที่เพื่อลงวันลาของตนเองได้ทันที
              </span>
            )}
          </div>

          {zeroCount === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 py-4 px-3 text-center">
              ทุกวันทำงานในเดือน{MONTHS_TH[currentMonth]}มีผู้ลาอย่างน้อย 1 คน
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {kpi.zeroLeaveDays.map(({ day, dow, dateStr }) => (
                <button
                  key={dateStr}
                  type="button"
                  disabled={!canQuickAdd}
                  onClick={(e) => {
                    if (!canQuickAdd || !onSelectZeroLeaveDate) return;
                    e.stopPropagation();
                    onSelectZeroLeaveDate(
                      dateStr,
                      e.currentTarget.getBoundingClientRect()
                    );
                  }}
                  title={
                    canQuickAdd
                      ? `คลิกเพื่อลงวันลาวันที่ ${day} ${MONTHS_TH[currentMonth]} ${YEAR}`
                      : undefined
                  }
                  className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-xl sm:rounded-lg text-xs font-medium leading-normal bg-emerald-50/80 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 hover:border-emerald-400 dark:hover:border-emerald-600 active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:cursor-default disabled:hover:bg-emerald-50/80 dark:disabled:hover:bg-emerald-950/70"
                >
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {DAYS_SHORT_TH[dow]}
                  </span>
                  <span className="font-bold tabular-nums">{day}</span>
                  <span className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    {MONTHS_SHORT_TH[currentMonth]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

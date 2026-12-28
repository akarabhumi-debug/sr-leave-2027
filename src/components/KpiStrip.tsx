'use client';

import React, { useState } from 'react';
import type { MonthKpiStats, TeamFilter } from '@/types/leave';
import {
  DAYS_SHORT_TH,
  MONTHS_SHORT_TH,
  MONTHS_TH,
  YEAR,
} from '@/constants/leaveConfig';
import { formatDayCount } from '@/lib/leave-utils';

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

  const scopeLabel =
    teamFilter === 'ALL' ? 'พนักงานทั้งหมด' : `สมาชิก (${teamFilter})`;
  const teamScopeText = teamFilter === 'ALL' ? 'ทั้งทีม' : teamFilter;
  const zeroCount = kpi.zeroLeaveDays.length;

  return (
    <div id="kpiStrip" className="space-y-2.5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        {/* Card 1: Member Count */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2.5 sm:p-3.5 shadow-sm">
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate">
            {scopeLabel}
          </div>
          <div className="mt-0.5 sm:mt-1 flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold text-slate-900">
              {kpi.memberCount}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500">คน</span>
          </div>
        </div>

        {/* Card 2: Total Leave Days in Selected Month */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2.5 sm:p-3.5 shadow-sm">
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate">
            วันลารวม ({MONTHS_SHORT_TH[currentMonth]})
          </div>
          <div className="mt-0.5 sm:mt-1 flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold text-indigo-600">
              {formatDayCount(kpi.monthLeaves)}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500">วัน</span>
          </div>
        </div>

        {/* Card 3: Peak Daily Off Count */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2.5 sm:p-3.5 shadow-sm">
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate">
            หยุดสูงสุด/วัน
          </div>
          <div className="mt-0.5 sm:mt-1 flex items-baseline gap-1 flex-wrap">
            <span className="text-lg sm:text-xl font-bold text-slate-900">
              {kpi.peakDayCount}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 truncate">
              {kpi.peakDayLabel !== '-' ? `(${kpi.peakDayLabel})` : 'คน'}
            </span>
          </div>
        </div>

        {/* Card 4: Days with No Leave (Expandable) */}
        <button
          id="zeroLeaveKpiCard"
          type="button"
          onClick={() => setShowZeroLeavePanel((prev) => !prev)}
          aria-expanded={showZeroLeavePanel}
          className={`text-left rounded-2xl border p-2.5 sm:p-3.5 shadow-sm transition-all ${
            showZeroLeavePanel
              ? 'bg-emerald-50/60 border-emerald-400 ring-2 ring-emerald-500/15'
              : 'bg-white border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/30'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 truncate">
              วันที่ไม่มีคนลา ({MONTHS_SHORT_TH[currentMonth]})
            </span>
            <span className="shrink-0 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-md px-1.5 py-0.5 leading-none">
              {showZeroLeavePanel ? 'ซ่อน ▴' : 'ดูวันที่ ▾'}
            </span>
          </div>
          <div className="mt-0.5 sm:mt-1 flex items-baseline gap-1 flex-wrap">
            <span className="text-lg sm:text-xl font-bold text-emerald-700">
              {zeroCount}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-500 truncate">
              / {kpi.workingDaysCount} วันทำงาน
            </span>
          </div>
        </button>
      </div>

      {/* Expandable Zero-Leave Dates Panel */}
      {showZeroLeavePanel && (
        <div
          id="zeroLeavePanel"
          className="bg-white rounded-2xl border border-emerald-200 p-3 sm:p-3.5 shadow-sm animate-pop space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-bold text-emerald-900">
                วันทำงานที่ไม่มีคนลา ({teamScopeText} — {MONTHS_TH[currentMonth]}{' '}
                {YEAR})
              </span>
              <span className="text-[11px] text-slate-500">
                ({zeroCount} / {kpi.workingDaysCount} วันทำงาน)
              </span>
            </div>
            {canQuickAdd && zeroCount > 0 && (
              <span className="text-[11px] text-slate-500">
                คลิกวันที่เพื่อลงวันลาของตนเองได้ทันที
              </span>
            )}
          </div>

          {zeroCount === 0 ? (
            <div className="text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200 py-3 px-3 text-center">
              ทุกวันทำงานในเดือน{MONTHS_TH[currentMonth]}มีผู้ลาอย่างน้อย 1 คน
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50/70 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-400 active:scale-[0.98] transition-all disabled:cursor-default disabled:hover:bg-emerald-50/70"
                >
                  <span className="text-emerald-600 font-semibold">
                    {DAYS_SHORT_TH[dow]}
                  </span>
                  <span className="font-bold">{day}</span>
                  <span className="text-[11px] text-emerald-700/80">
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

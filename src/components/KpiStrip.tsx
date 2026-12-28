'use client';

import React from 'react';
import type { MonthKpiStats, TeamFilter } from '@/types/leave';
import { MONTHS_SHORT_TH } from '@/constants/leaveConfig';
import { formatDayCount } from '@/lib/leave-utils';

interface KpiStripProps {
  kpi: MonthKpiStats;
  currentMonth: number;
  teamFilter: TeamFilter;
}

export function KpiStrip({ kpi, currentMonth, teamFilter }: KpiStripProps) {
  const scopeLabel =
    teamFilter === 'ALL' ? 'พนักงานทั้งหมด' : `สมาชิก (${teamFilter})`;

  return (
    <div id="kpiStrip" className="grid grid-cols-3 gap-2 sm:gap-3">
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
    </div>
  );
}

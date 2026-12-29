'use client';

import React from 'react';
import type { BotHolidayMap, Employee, LeaveDataMap } from '@/types/leave';
import { DAYS_SHORT_TH, YEAR } from '@/constants/leaveConfig';
import {
  daysInMonth,
  durationWeight,
  formatDayCount,
  getEmpStats,
  getGroupedEmployees,
  getHolidayName,
  getLeaveDisplayStyle,
  isCountableLeave,
  toDateStr,
} from '@/lib/leave-utils';

interface TeamMatrixTableProps {
  employees: Employee[];
  currentMonth: number;
  currentUserId: string | null;
  leaveData: LeaveDataMap;
  holidays: BotHolidayMap;
  onCellClick: (
    empId: string,
    dateStr: string,
    anchorRect: DOMRect
  ) => void;
}

export function TeamMatrixTable({
  employees,
  currentMonth,
  currentUserId,
  leaveData,
  holidays,
  onCellClick,
}: TeamMatrixTableProps) {
  const groups = getGroupedEmployees(employees);
  const totalDays = daysInMonth(YEAR, currentMonth);
  const totalCols = totalDays + 3; // ID + Rest + Days + Month Total

  const dayList = Array.from({ length: totalDays }, (_, idx) => {
    const d = idx + 1;
    const dow = new Date(YEAR, currentMonth, d).getDay();
    const wk = dow === 0 || dow === 6;
    const dateStr = toDateStr(YEAR, currentMonth, d);
    const holiday = getHolidayName(holidays, dateStr);
    return { d, dow, wk, dateStr, holiday };
  });

  // Compute daily headcounts across all displayed employees (excludes Training T)
  const dailyHeadcount = new Array<number>(totalDays + 1).fill(0);
  for (const emp of employees) {
    const recs = leaveData[emp.id] ?? {};
    for (const dayInfo of dayList) {
      if (dayInfo.holiday || dayInfo.wk) continue;
      const entry = recs[dayInfo.dateStr];
      if (entry && isCountableLeave(entry)) {
        dailyHeadcount[dayInfo.d]++;
      }
    }
  }

  const totalMonthHeadcount = dailyHeadcount.reduce((acc, n) => acc + n, 0);

  return (
    <table
      id="matrixTable"
      className="w-full border-separate border-spacing-0 text-xs select-none"
    >
      <thead>
        <tr className="text-slate-600">
          <th className="sticky top-0 left-0 z-30 bg-slate-50 sticky-col-shadow text-left px-2.5 sm:px-3 py-2.5 min-w-[118px] sm:min-w-[144px] font-semibold border-r border-b border-slate-200">
            พนักงาน
          </th>
          <th
            className="sticky top-0 z-20 text-center px-1.5 sm:px-2 py-2.5 min-w-[52px] sm:min-w-[60px] font-semibold border-r border-b border-slate-200 bg-slate-50"
            title="วันลาพักร้อนคงเหลือทั้งปี"
          >
            คงเหลือ
            <br />
            <span className="text-[10px] font-normal text-slate-400">(Rest)</span>
          </th>
          {dayList.map(({ d, dow, wk, holiday }) => {
            let thClass = 'bg-slate-50 text-slate-700';
            if (holiday) thClass = 'bg-rose-50 text-rose-700';
            else if (wk) thClass = 'bg-slate-100 text-slate-400';

            return (
              <th
                key={d}
                className={`sticky top-0 z-20 text-center px-1 py-2 min-w-[36px] sm:min-w-[38px] border-r border-b border-slate-200/80 ${thClass}`}
                title={holiday ?? undefined}
              >
                <div className="font-bold text-xs tabular-nums leading-snug">{d}</div>
                <div className="text-[11px] font-medium opacity-80 leading-normal">
                  {DAYS_SHORT_TH[dow]}
                </div>
              </th>
            );
          })}
          <th className="sticky top-0 z-20 text-center px-2.5 py-2.5 min-w-[64px] font-semibold leading-normal bg-slate-50 text-slate-600 border-b border-slate-200">
            รวมเดือนนี้
          </th>
        </tr>
      </thead>
      <tbody>
        {groups.map((group) => (
          <React.Fragment key={group.team}>
            {/* Team Divider Header Row */}
            <tr className={group.meta.rowBg}>
              <td
                colSpan={totalCols}
                className={`px-3 py-1.5 border-y border-slate-200 ${group.meta.rowBg}`}
              >
                <div className="sticky left-3 inline-flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${group.meta.badge}`}
                  >
                    {group.meta.label}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {group.members.length} คน
                  </span>
                </div>
              </td>
            </tr>

            {group.members.map((emp) => {
              const stats = getEmpStats(emp, leaveData, holidays);
              const recs = leaveData[emp.id] ?? {};
              const isMe = emp.id === currentUserId;
              let monthSum = 0;

              for (const dayInfo of dayList) {
                if (dayInfo.holiday || dayInfo.wk) continue;
                const entry = recs[dayInfo.dateStr];
                if (entry && isCountableLeave(entry)) {
                  monthSum += durationWeight(entry.duration);
                }
              }

              const rowBg = isMe
                ? 'bg-brand-100/80'
                : 'bg-white hover:bg-slate-50/60';
              const stickyBg = isMe
                ? 'bg-brand-100 border-l-4 border-l-brand-500'
                : 'bg-white';
              const rowBorderY = isMe
                ? 'border-y-2 border-y-brand-400'
                : 'border-b border-slate-100';
              const idBorderY = isMe
                ? 'border-y-2 border-y-brand-400'
                : 'border-b border-slate-200';

              return (
                <tr key={emp.id} className={`${rowBg} transition-colors`}>
                  <td
                    className={`sticky left-0 z-10 ${stickyBg} sticky-col-shadow px-2.5 sm:px-3 py-1.5 border-r border-slate-200 ${idBorderY}`}
                  >
                    <div className="flex items-center gap-1.5 leading-tight">
                      <span
                        className={`font-mono font-bold text-xs tabular-nums ${
                          isMe ? 'text-brand-950' : 'text-slate-800'
                        }`}
                      >
                        {emp.id}
                      </span>
                      {isMe && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-400 text-brand-950 text-[10px] font-bold shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-950" />
                          คุณ
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[11px] leading-tight truncate mt-0.5 ${
                        isMe ? 'text-brand-800 font-semibold' : 'text-slate-500 font-medium'
                      }`}
                    >
                      {emp.name}
                    </div>
                  </td>

                  <td
                    title={
                      stats.restV < 0
                        ? 'ใช้สิทธิ์พักร้อนเกินโควต้าประจำปี 2027'
                        : undefined
                    }
                    className={`text-center px-1.5 py-2 border-r border-slate-200 tabular-nums ${idBorderY} ${
                      stats.restV < 0
                        ? 'bg-rose-50/90 font-extrabold text-red-600'
                        : isMe
                          ? 'bg-brand-100/80 font-bold text-emerald-700'
                          : 'font-semibold text-emerald-700'
                    }`}
                  >
                    {formatDayCount(stats.restV)}
                    <span
                      className={`text-[10px] ${
                        stats.restV < 0
                          ? 'font-bold text-red-500'
                          : 'font-normal text-slate-500'
                      }`}
                    >
                      /{stats.eligible}
                    </span>
                  </td>

                  {dayList.map(({ d, wk, dateStr, holiday }) => {
                    if (holiday) {
                      return (
                        <td
                          key={d}
                          className={`text-center p-0.5 border-r border-slate-100 ${rowBorderY} ${
                            isMe ? 'bg-rose-100/80 text-rose-500' : 'bg-rose-50/70 text-rose-400'
                          } text-[9px] font-bold`}
                          title={holiday}
                        >
                          BOT
                        </td>
                      );
                    }
                    if (wk) {
                      return (
                        <td
                          key={d}
                          className={`border-r border-slate-100 ${rowBorderY} ${
                            isMe ? 'bg-brand-200/45' : 'bg-slate-100/70'
                          }`}
                        />
                      );
                    }

                    const entry = recs[dateStr];
                    const editClass = isMe ? 'editable-cell' : 'readonly-cell';

                    if (entry) {
                      const display = getLeaveDisplayStyle(
                        entry.type,
                        entry.remark
                      );
                      const halfTag = entry.duration === 'FULL' ? '' : '.5';
                      const tip = `${display.label}${
                        entry.duration !== 'FULL' ? ` (${entry.duration})` : ''
                      }${entry.remark ? ` — ${entry.remark}` : ''}`;

                      return (
                        <td
                          key={d}
                          title={tip}
                          onClick={(e) => {
                            if (!isMe) return;
                            e.stopPropagation();
                            onCellClick(
                              emp.id,
                              dateStr,
                              e.currentTarget.getBoundingClientRect()
                            );
                          }}
                          className={`day-cell ${editClass} text-center p-0.5 border-r border-slate-100 ${rowBorderY}`}
                        >
                          <div
                            className={`mx-auto w-7 h-6 rounded-md border flex items-center justify-center text-[10px] font-bold shadow-xs ${display.bg} ${display.text} ${display.border}`}
                          >
                            {display.code}
                            {halfTag}
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={d}
                        onClick={(e) => {
                          if (!isMe) return;
                          e.stopPropagation();
                          onCellClick(
                            emp.id,
                            dateStr,
                            e.currentTarget.getBoundingClientRect()
                          );
                        }}
                        className={`day-cell ${editClass} text-center p-0.5 border-r border-slate-100 ${rowBorderY}`}
                      >
                        <div
                          className={`mx-auto w-7 h-6 rounded-md ${
                            isMe
                              ? 'border border-dashed border-brand-500/80 bg-white/75'
                              : ''
                          }`}
                        />
                      </td>
                    );
                  })}

                  <td
                    className={`text-center px-2 py-2 ${rowBorderY} ${
                      isMe ? 'bg-brand-100/80' : ''
                    } font-bold ${
                      monthSum > 0
                        ? 'text-brand-700'
                        : isMe
                          ? 'text-brand-600'
                          : 'text-slate-300'
                    }`}
                  >
                    {monthSum > 0 ? formatDayCount(monthSum) : '-'}
                  </td>
                </tr>
              );
            })}
          </React.Fragment>
        ))}
      </tbody>
      <tfoot>
        {/* Daily Headcount Footer Row (Frozen at bottom, no red threshold warning per business rules) */}
        <tr className="font-semibold">
          <td className="sticky bottom-0 left-0 z-30 bg-slate-50 sticky-col-shadow px-3 py-2.5 text-slate-700 border-t-2 border-r border-slate-200">
            รวมคนหยุด/วัน
          </td>
          <td className="sticky bottom-0 z-20 bg-slate-50 text-center px-1.5 py-2.5 border-t-2 border-r border-slate-200 text-slate-400 text-[10px]">
            {employees.length} คน
          </td>
          {dayList.map(({ d, wk, holiday }) => {
            const cnt = dailyHeadcount[d];
            if (holiday) {
              return (
                <td
                  key={d}
                  className="sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 bg-rose-50 text-rose-300"
                >
                  -
                </td>
              );
            }
            if (wk) {
              return (
                <td
                  key={d}
                  className="sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 bg-slate-100 text-slate-300"
                >
                  -
                </td>
              );
            }
            return (
              <td
                key={d}
                className={`sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 bg-slate-50 ${
                  cnt > 0 ? 'text-brand-700 font-bold' : 'text-slate-300'
                }`}
              >
                {cnt > 0 ? cnt : '-'}
              </td>
            );
          })}
          <td className="sticky bottom-0 z-20 bg-slate-50 text-center px-2 py-2.5 border-t-2 border-slate-200 text-slate-700 font-bold">
            {totalMonthHeadcount}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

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
import { BirthdayCakeGIcon } from '@/components/BirthdayCakeGIcon';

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
        <tr className="text-slate-600 dark:text-slate-300">
          <th className="sticky top-0 left-0 z-30 bg-slate-50 dark:bg-slate-800 sticky-col-shadow text-left px-2.5 sm:px-3 py-2.5 min-w-[118px] sm:min-w-[144px] font-semibold border-r border-b border-slate-200 dark:border-slate-700">
            พนักงาน
          </th>
          <th
            className="sticky top-0 z-20 text-center px-1.5 sm:px-2 py-2.5 min-w-[52px] sm:min-w-[60px] font-semibold border-r border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            title="วันลาพักร้อนคงเหลือทั้งปี"
          >
            คงเหลือ
            <br />
            <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">(Rest)</span>
          </th>
          {dayList.map(({ d, dow, wk, holiday }) => {
            let thClass = 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200';
            if (holiday) thClass = 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300';
            else if (wk) thClass = 'bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500';

            return (
              <th
                key={d}
                className={`sticky top-0 z-20 text-center px-1 py-2 min-w-[36px] sm:min-w-[38px] border-r border-b border-slate-200/80 dark:border-slate-700/80 ${thClass}`}
                title={holiday ?? undefined}
              >
                <div className="font-bold text-xs tabular-nums leading-snug">{d}</div>
                <div className="text-[11px] font-medium opacity-80 leading-normal">
                  {DAYS_SHORT_TH[dow]}
                </div>
              </th>
            );
          })}
          <th className="sticky top-0 z-20 text-center px-2.5 py-2.5 min-w-[64px] font-semibold leading-normal bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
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
                className={`px-3 py-1.5 border-y border-slate-200 dark:border-slate-800 ${group.meta.rowBg}`}
              >
                <div className="sticky left-3 inline-flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${group.meta.badge}`}
                  >
                    {group.meta.label}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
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
                ? 'bg-brand-100/80 dark:bg-brand-400/15'
                : 'bg-white dark:bg-slate-900 hover:bg-slate-50/60 dark:hover:bg-slate-800/60';
              const stickyBg = isMe
                ? 'bg-brand-100 dark:bg-[#2a2414] border-l-4 border-l-brand-500 dark:border-l-brand-400'
                : 'bg-white dark:bg-slate-900';
              const rowBorderY = isMe
                ? 'border-y-2 border-y-brand-400 dark:border-y-brand-400/75'
                : 'border-b border-slate-100 dark:border-slate-800/80';
              const idBorderY = isMe
                ? 'border-y-2 border-y-brand-400 dark:border-y-brand-400/75'
                : 'border-b border-slate-200 dark:border-slate-800';

              return (
                <tr key={emp.id} className={`${rowBg} transition-colors`}>
                  <td
                    className={`sticky left-0 z-10 ${stickyBg} sticky-col-shadow px-2.5 sm:px-3 py-1.5 border-r border-slate-200 dark:border-slate-800 ${idBorderY}`}
                  >
                    <div className="flex items-center gap-1.5 leading-tight">
                      <span
                        className={`font-mono font-bold text-xs tabular-nums ${
                          isMe ? 'text-brand-950 dark:text-brand-200' : 'text-slate-800 dark:text-slate-100'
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
                        isMe ? 'text-brand-800 dark:text-brand-300 font-semibold' : 'text-slate-500 dark:text-slate-400 font-medium'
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
                    className={`text-center px-1.5 py-2 border-r border-slate-200 dark:border-slate-800 tabular-nums ${idBorderY} ${
                      stats.restV < 0
                        ? 'bg-rose-50/90 dark:bg-rose-950/60 font-extrabold text-red-600 dark:text-rose-400'
                        : isMe
                          ? 'bg-brand-100/80 dark:bg-brand-400/15 font-bold text-emerald-700 dark:text-emerald-400'
                          : 'font-semibold text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {formatDayCount(stats.restV)}
                    <span
                      className={`text-[10px] ${
                        stats.restV < 0
                          ? 'font-bold text-red-500 dark:text-rose-400'
                          : 'font-normal text-slate-500 dark:text-slate-400'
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
                          className={`text-center p-0.5 border-r border-slate-100 dark:border-slate-800/70 ${rowBorderY} ${
                            isMe
                              ? 'bg-rose-100/80 dark:bg-rose-950/65 text-rose-500 dark:text-rose-300'
                              : 'bg-rose-50/70 dark:bg-rose-950/40 text-rose-400 dark:text-rose-400/90'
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
                          className={`border-r border-slate-100 dark:border-slate-800/70 ${rowBorderY} ${
                            isMe
                              ? 'bg-brand-200/45 dark:bg-brand-400/10'
                              : 'bg-slate-100/70 dark:bg-slate-800/45'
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
                          className={`day-cell ${editClass} text-center p-0.5 border-r border-slate-100 dark:border-slate-800/70 ${rowBorderY}`}
                        >
                          {display.isBirthday ? (
                            <div className="mx-auto w-7 h-6 flex items-center justify-center">
                              <BirthdayCakeGIcon
                                halfTag={halfTag}
                                className="w-7 h-6 drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]"
                              />
                            </div>
                          ) : (
                            <div
                              className={`mx-auto w-7 h-6 rounded-md border flex items-center justify-center text-[10px] font-bold shadow-xs ${display.bg} ${display.text} ${display.border}`}
                            >
                              {display.code}
                              {halfTag}
                            </div>
                          )}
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
                        className={`day-cell ${editClass} text-center p-0.5 border-r border-slate-100 dark:border-slate-800/70 ${rowBorderY}`}
                      >
                        <div
                          className={`mx-auto w-7 h-6 rounded-md ${
                            isMe
                              ? 'border border-dashed border-brand-500/80 dark:border-brand-400/55 bg-white/75 dark:bg-slate-900/55'
                              : ''
                          }`}
                        />
                      </td>
                    );
                  })}

                  <td
                    className={`text-center px-2 py-2 ${rowBorderY} ${
                      isMe ? 'bg-brand-100/80 dark:bg-brand-400/15' : ''
                    } font-bold ${
                      monthSum > 0
                        ? 'text-brand-700 dark:text-brand-300'
                        : isMe
                          ? 'text-brand-600 dark:text-brand-400/70'
                          : 'text-slate-300 dark:text-slate-600'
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
          <td className="sticky bottom-0 left-0 z-30 bg-slate-50 dark:bg-slate-800 sticky-col-shadow px-3 py-2.5 text-slate-700 dark:text-slate-200 border-t-2 border-r border-slate-200 dark:border-slate-700">
            รวมคนหยุด/วัน
          </td>
          <td className="sticky bottom-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-1.5 py-2.5 border-t-2 border-r border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 text-[10px]">
            {employees.length} คน
          </td>
          {dayList.map(({ d, wk, holiday }) => {
            const cnt = dailyHeadcount[d];
            if (holiday) {
              return (
                <td
                  key={d}
                  className="sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 dark:border-slate-700 bg-rose-50 dark:bg-rose-950/60 text-rose-300 dark:text-rose-500/70"
                >
                  -
                </td>
              );
            }
            if (wk) {
              return (
                <td
                  key={d}
                  className="sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-300 dark:text-slate-600"
                >
                  -
                </td>
              );
            }
            return (
              <td
                key={d}
                className={`sticky bottom-0 z-20 text-center py-2 border-t-2 border-r border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 ${
                  cnt > 0 ? 'text-brand-700 dark:text-brand-300 font-bold' : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                {cnt > 0 ? cnt : '-'}
              </td>
            );
          })}
          <td className="sticky bottom-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2 py-2.5 border-t-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold">
            {totalMonthHeadcount}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

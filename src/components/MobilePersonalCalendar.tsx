'use client';

import React from 'react';
import type {
  BotHolidayMap,
  Employee,
  LeaveDataMap,
  LeaveRecord,
  TeamFilter,
  TeamName,
} from '@/types/leave';
import {
  DAYS_SHORT_TH,
  MONTHS_SHORT_TH,
  MONTHS_TH,
  TEAM_META,
  YEAR,
} from '@/constants/leaveConfig';
import {
  daysInMonth,
  formatDayCount,
  getEmpStats,
  getHolidayName,
  getLeaveDisplayStyle,
  isCountableLeave,
  isWeekend,
  pad2,
  toDateStr,
} from '@/lib/leave-utils';
import { BirthdayCakeGIcon } from '@/components/BirthdayCakeGIcon';

interface MobilePersonalCalendarProps {
  allEmployees: Employee[];
  filteredEmployees: Employee[];
  currentMonth: number;
  currentUserId: string | null;
  teamFilter: TeamFilter;
  leaveData: LeaveDataMap;
  holidays: BotHolidayMap;
  onCellClick: (
    empId: string,
    dateStr: string,
    anchorRect: DOMRect
  ) => void;
}

interface DailyTeamItem {
  empId: string;
  name: string;
  team: TeamName;
  entry: LeaveRecord;
}

export function MobilePersonalCalendar({
  allEmployees,
  filteredEmployees,
  currentMonth,
  currentUserId,
  teamFilter,
  leaveData,
  holidays,
  onCellClick,
}: MobilePersonalCalendarProps) {
  const totalDays = daysInMonth(YEAR, currentMonth);
  const firstDow = new Date(YEAR, currentMonth, 1).getDay();
  const myEmp = allEmployees.find((e) => e.id === currentUserId) ?? null;
  const myStats = myEmp ? getEmpStats(myEmp, leaveData, holidays) : null;
  const myRecords = currentUserId ? leaveData[currentUserId] ?? {} : {};

  // Group daily leaves within the current team filter
  const dailyTeam: Record<number, DailyTeamItem[]> = {};
  for (const emp of filteredEmployees) {
    const recs = leaveData[emp.id] ?? {};
    for (let d = 1; d <= totalDays; d++) {
      const dStr = toDateStr(YEAR, currentMonth, d);
      const entry = recs[dStr];
      if (
        entry &&
        !isWeekend(YEAR, currentMonth, d) &&
        !getHolidayName(holidays, dStr)
      ) {
        if (!dailyTeam[d]) dailyTeam[d] = [];
        dailyTeam[d].push({ empId: emp.id, name: emp.name, team: emp.team, entry });
      }
    }
  }

  const activeDays = Object.keys(dailyTeam)
    .map(Number)
    .sort((a, b) => a - b);

  // Count only days where at least one person has a non-Training (non-T) leave
  const leaveActiveDaysCount = activeDays.filter((d) =>
    dailyTeam[d].some((item) => isCountableLeave(item.entry))
  ).length;

  const teamScopeText = teamFilter === 'ALL' ? 'ทั้งทีม' : teamFilter;
  const monthPrefix = `${YEAR}-${pad2(currentMonth + 1)}-`;
  const monthHolidays = Object.entries(holidays)
    .filter(([dt]) => dt.startsWith(monthPrefix))
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <div id="mobileCalendarWrapper" className="md:hidden p-3 space-y-4">
      {/* Logged-in User Quick Status Card */}
      {myEmp && myStats && (
        <div className="rounded-2xl bg-brand-50/90 dark:bg-brand-400/10 border border-brand-200 dark:border-brand-400/30 p-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-brand-700 dark:text-brand-300 font-medium leading-normal">
              แตะที่วันทำงานเพื่อลง/แก้ไขวันลา
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-sm font-bold text-brand-950 dark:text-brand-100 font-mono tabular-nums">
                {myEmp.id}
              </span>
              <span className="text-xs font-semibold text-brand-900 dark:text-brand-200 truncate">
                {myEmp.name}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border text-[11px] font-bold leading-normal ${
                  TEAM_META[myEmp.team].badge
                }`}
              >
                {TEAM_META[myEmp.team].label}
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div
              className={`text-[11px] leading-normal ${
                myStats.restV < 0
                  ? 'text-red-600 dark:text-rose-400 font-bold'
                  : 'text-brand-700 dark:text-brand-300 font-medium'
              }`}
            >
              พักร้อนคงเหลือ
            </div>
            <div
              className={`text-lg tabular-nums leading-snug ${
                myStats.restV < 0
                  ? 'font-extrabold text-red-600 dark:text-rose-400'
                  : 'font-bold text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {formatDayCount(myStats.restV)}
              <span
                className={`text-xs ${
                  myStats.restV < 0
                    ? 'font-bold text-red-500 dark:text-rose-400'
                    : 'font-normal text-slate-500 dark:text-slate-400'
                }`}
              >
                /{myStats.eligible} วัน
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 7-Column Personal Calendar Grid */}
      <div>
        <div className="grid grid-cols-7 gap-1 mb-1.5 text-center text-xs font-semibold leading-normal">
          {DAYS_SHORT_TH.map((dLabel, idx) => (
            <div
              key={dLabel}
              className={`py-1 ${
                idx === 0
                  ? 'text-rose-500 dark:text-rose-400'
                  : idx === 6
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {dLabel}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDow }, (_, idx) => (
            <div key={`pad-${idx}`} className="h-16 rounded-xl bg-slate-50/50 dark:bg-slate-800/30" />
          ))}

          {Array.from({ length: totalDays }, (_, idx) => {
            const d = idx + 1;
            const wk = isWeekend(YEAR, currentMonth, d);
            const dateStr = toDateStr(YEAR, currentMonth, d);
            const holiday = getHolidayName(holidays, dateStr);
            const myEntry = myRecords[dateStr];
            const teamOffCount = (dailyTeam[d] ?? []).filter((item) =>
              isCountableLeave(item.entry)
            ).length;

            if (holiday) {
              return (
                <div
                  key={d}
                  className="h-16 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/70 p-1.5 flex flex-col items-center justify-between"
                  title={holiday}
                >
                  <span className="text-xs font-bold tabular-nums text-rose-600 dark:text-rose-300 leading-snug">
                    {d}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/80 text-rose-600 dark:text-rose-200 leading-normal">
                    BOT
                  </span>
                </div>
              );
            }

            if (wk) {
              return (
                <div
                  key={d}
                  className="h-16 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-800 p-1.5 flex flex-col items-center justify-start"
                >
                  <span className="text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500 leading-snug">
                    {d}
                  </span>
                </div>
              );
            }

            const display = myEntry
              ? getLeaveDisplayStyle(myEntry.type, myEntry.remark)
              : null;
            const halfTag = myEntry && myEntry.duration !== 'FULL' ? '.5' : '';
            const cellBg =
              myEntry && display
                ? `${display.bg} ${display.border}`
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/90 hover:border-brand-400 dark:hover:border-brand-400 active:bg-brand-50 dark:active:bg-brand-400/15';

            return (
              <button
                key={d}
                type="button"
                onClick={(e) => {
                  if (!currentUserId) return;
                  e.stopPropagation();
                  onCellClick(
                    currentUserId,
                    dateStr,
                    e.currentTarget.getBoundingClientRect()
                  );
                }}
                className={`day-cell h-16 rounded-xl border ${cellBg} p-1 flex flex-col items-center justify-between transition-all text-center active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50`}
              >
                <span
                  className={`text-xs font-bold tabular-nums ${
                    myEntry && display ? display.text : 'text-slate-700 dark:text-slate-200'
                  } leading-snug`}
                >
                  {d}
                </span>
                {myEntry && display ? (
                  display.isBirthday ? (
                    <BirthdayCakeGIcon
                      halfTag={halfTag}
                      className="w-7 h-5"
                    />
                  ) : (
                    <span
                      className={`text-[11px] font-extrabold ${display.text} leading-snug`}
                    >
                      {display.code}
                      {halfTag}
                    </span>
                  )
                ) : (
                  <span className="text-[10px] text-slate-300 dark:text-slate-600 leading-snug">
                    -
                  </span>
                )}
                <span
                  className={`text-[10px] leading-snug ${
                    teamOffCount > 0
                      ? 'text-brand-700 dark:text-brand-300 font-semibold'
                      : 'text-transparent'
                  }`}
                >
                  {teamOffCount > 0 ? `${teamOffCount} คน` : '.'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Team Leave List for This Month (Grouped by Date) */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            รายการวันลา{teamScopeText} ({MONTHS_TH[currentMonth]} {YEAR})
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {leaveActiveDaysCount} วันที่มีคนลา
          </span>
        </div>

        {activeDays.length === 0 ? (
          <div className="text-center py-5 text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
            ยังไม่มีรายการวันลาในเดือนนี้
          </div>
        ) : (
          <div className="space-y-2">
            {activeDays.map((d) => {
              const dow = new Date(YEAR, currentMonth, d).getDay();
              const list = dailyTeam[d];
              const leaveOffCount = list.filter((item) =>
                isCountableLeave(item.entry)
              ).length;
              return (
                <div
                  key={d}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-2.5"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {DAYS_SHORT_TH[dow]} {d} {MONTHS_SHORT_TH[currentMonth]}{' '}
                      {YEAR}
                    </span>
                    {leaveOffCount > 0 ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-400/20 text-brand-800 dark:text-brand-300">
                        {leaveOffCount} คน
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300">
                        อบรม
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map(({ empId, name, team, entry }) => {
                      const itemDisplay = getLeaveDisplayStyle(
                        entry.type,
                        entry.remark
                      );
                      const tMeta = TEAM_META[team];
                      const isMe = empId === currentUserId;
                      const durLabel =
                        entry.duration === 'FULL' ? '' : ` (${entry.duration})`;
                      const halfTag = entry.duration === 'FULL' ? '' : '.5';

                      return (
                        <span
                          key={empId}
                          title={entry.remark || undefined}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] ${itemDisplay.bg} ${itemDisplay.text} ${itemDisplay.border} ${
                            isMe ? 'ring-2 ring-brand-500/50 font-bold' : ''
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${tMeta.dot}`}
                          />
                          <span className="font-mono">{empId}</span>
                          <span className="font-medium">{name}</span>
                          <span className="text-[9px] opacity-75">
                            ({tMeta.label})
                          </span>
                          {itemDisplay.isBirthday ? (
                            <span className="inline-flex items-center gap-0.5 font-bold">
                              <BirthdayCakeGIcon
                                halfTag={halfTag}
                                className="w-5 h-4 shrink-0"
                              />
                              {durLabel && <span>{durLabel}</span>}
                            </span>
                          ) : (
                            <span className="font-bold">
                              {itemDisplay.code}
                              {durLabel}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* BOT Holidays in this month */}
        {monthHolidays.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
            <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300 mb-1.5">
              วันหยุด BOT ประจำเดือน{MONTHS_TH[currentMonth]}
            </div>
            <div className="space-y-1">
              {monthHolidays.map(([dt, name]) => {
                const dNum = parseInt(dt.split('-')[2], 10);
                return (
                  <div
                    key={dt}
                    className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/45 border border-rose-100 dark:border-rose-900/70 rounded-lg px-2.5 py-1.5"
                  >
                    <span className="font-bold">
                      {dNum} {MONTHS_SHORT_TH[currentMonth]}:
                    </span>{' '}
                    {name}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

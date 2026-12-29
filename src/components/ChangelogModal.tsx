'use client';

import React, { useEffect } from 'react';
import { CHANGELOG_ENTRIES } from '@/constants/changelog';
import { APP_VERSION } from '@/constants/leaveConfig';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangelogModal({ isOpen, onClose }: ChangelogModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="changelogModal"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelogModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-md max-h-[85vh] overflow-y-auto animate-pop">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-brand-400 text-brand-950 font-mono text-xs font-bold tabular-nums shrink-0">
              v{APP_VERSION}
            </span>
            <h3
              id="changelogModalTitle"
              className="text-sm sm:text-base font-bold text-slate-900 leading-snug truncate"
            >
              ประวัติการอัปเดต (Changelog)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 sm:w-4 sm:h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Version Timeline */}
        <div className="p-5 space-y-4">
          {CHANGELOG_ENTRIES.map((entry, idx) => (
            <div
              key={entry.version}
              className={`rounded-xl border p-3.5 ${
                idx === 0
                  ? 'bg-brand-50/80 border-brand-200'
                  : 'bg-slate-50/70 border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold tabular-nums ${
                      idx === 0
                        ? 'bg-brand-400 text-brand-950'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    v{entry.version}
                  </span>
                  {idx === 0 && (
                    <span className="text-[11px] font-semibold text-brand-800 leading-normal">
                      ล่าสุด
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 leading-normal">
                  {entry.date}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                {entry.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-semibold leading-normal text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
            >
              ปิด
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

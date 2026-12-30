'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LoginOverlayProps {
  isOpen: boolean;
  onLogin: (empId: string) => Promise<{ ok: boolean; error?: string }>;
}

const DIGIT_COUNT = 8;

export function LoginOverlay({ isOpen, onLogin }: LoginOverlayProps) {
  const [digits, setDigits] = useState<string[]>(Array(DIGIT_COUNT).fill(''));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setDigits(Array(DIGIT_COUNT).fill(''));
      setErrorMsg(null);
      setSubmitting(false);
      const timer = window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigitChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    const char = cleaned.slice(-1);
    setErrorMsg(null);

    setDigits((prev) => {
      const next = [...prev];
      next[idx] = char;
      return next;
    });

    if (char && idx < DIGIT_COUNT - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      if (!digits[idx] && idx > 0) {
        e.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = '';
          return next;
        });
        inputRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < DIGIT_COUNT - 1) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, DIGIT_COUNT);
    if (!pasted) return;

    const next = Array(DIGIT_COUNT).fill('');
    for (let i = 0; i < DIGIT_COUNT; i++) {
      next[i] = pasted[i] ?? '';
    }
    setDigits(next);
    setErrorMsg(null);

    const focusIdx = Math.min(pasted.length, DIGIT_COUNT - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = digits.map((d) => d.trim()).join('');
    if (id.length !== DIGIT_COUNT) {
      setErrorMsg('กรุณากรอกรหัสพนักงานให้ครบ 8 หลัก');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const result = await onLogin(id);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(
        result.error ?? 'ไม่พบรหัสพนักงานนี้ในระบบ กรุณาตรวจสอบอีกครั้ง'
      );
    }
  };

  return (
    <div
      id="loginOverlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loginDialogTitle"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 w-full max-w-md overflow-hidden animate-pop">
        <div className="px-6 pt-7 pb-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-400 text-brand-950 flex items-center justify-center shadow-md mx-auto mb-3.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <h2
            id="loginDialogTitle"
            className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug"
          >
            เข้าสู่ระบบลงวันหยุด 2027
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1.5">
            กรอกรหัสพนักงาน 8 หลัก (Employee ID) เพื่อดูตารางทีมและจัดการวันลาของตนเอง
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-2.5 text-center">
              รหัสพนักงาน 8 หลัก (Employee ID)
            </label>
            <div id="empIdBoxes" className="grid grid-cols-8 gap-1.5 sm:gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  id={`emp-digit-${idx + 1}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  autoComplete="off"
                  value={digit}
                  disabled={submitting}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  aria-label={`รหัสพนักงาน หลักที่ ${idx + 1}`}
                  className="emp-digit-box w-full h-11 sm:h-12 text-center text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-all disabled:opacity-60"
                />
              ))}
            </div>
            {errorMsg && (
              <p
                id="loginError"
                role="alert"
                className="mt-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2 font-medium leading-relaxed text-center"
              >
                {errorMsg}
              </p>
            )}
          </div>

          <button
            id="loginSubmitBtn"
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] py-2.5 rounded-xl text-sm font-semibold leading-normal text-brand-950 bg-brand-400 hover:bg-brand-500 active:scale-[0.99] shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? 'กำลังตรวจสอบรหัสพนักงาน...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import type { ToastMessage } from '@/types/leave';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

const VARIANT_CLASSES: Record<ToastMessage['variant'], string> = {
  success: 'bg-emerald-600 text-white',
  error: 'bg-rose-600 text-white',
  info: 'bg-slate-800 text-white',
};

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      id="toastContainer"
      aria-live="polite"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 z-50 flex flex-col items-center sm:items-end gap-2 pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto animate-toast px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-medium ${VARIANT_CLASSES[t.variant]}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

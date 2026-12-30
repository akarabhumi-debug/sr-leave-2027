'use client';

import React from 'react';

interface BirthdayCakeGIconProps {
  /** Optional suffix for half-day leaves (e.g. ".5") */
  halfTag?: string;
  className?: string;
}

/**
 * Custom crisp birthday cake icon with the letter "G" (or "G.5") on the cake body.
 * Used when Personal Leave (G) has a birthday-related remark (e.g. birthday, bd, วันเกิด).
 */
export function BirthdayCakeGIcon({
  halfTag = '',
  className = 'w-7 h-6',
}: BirthdayCakeGIconProps) {
  const label = halfTag ? `G${halfTag}` : 'G';
  const fontSize = halfTag ? 7.2 : 9.4;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 24"
      fill="none"
      aria-label={`ลากิจ (${label})`}
      className={className}
    >
      {/* Candle flame */}
      <path
        d="M14 1.1C15.1 2.3 15.6 3.3 15.3 4.3C15.1 5 14.6 5.4 14 5.4C13.4 5.4 12.9 5 12.7 4.3C12.4 3.3 12.9 2.3 14 1.1Z"
        fill="#FACC15"
        stroke="#D97706"
        strokeWidth="0.6"
      />
      {/* Candle body */}
      <rect
        x="12.6"
        y="5.3"
        width="2.8"
        height="3.4"
        rx="0.8"
        fill="#FB7185"
      />
      {/* Cake base body (warm orange tied to Personal Leave G) */}
      <rect
        x="2.2"
        y="9"
        width="23.6"
        height="13.8"
        rx="3"
        fill="#EA580C"
        stroke="#C2410C"
        strokeWidth="0.9"
      />
      {/* Cream/pink scalloped frosting top */}
      <path
        d="M2.6 11.4V10.6C2.6 9.5 3.5 8.7 4.6 8.7H23.4C24.5 8.7 25.4 9.5 25.4 10.6V11.4C24.5 12.4 23.2 12.4 22.3 11.4C21.4 12.4 20.1 12.4 19.2 11.4C18.3 12.4 17 12.4 16.1 11.4C15.2 12.4 13.9 12.4 13 11.4C12.1 12.4 10.8 12.4 9.9 11.4C9 12.4 7.7 12.4 6.8 11.4C5.9 12.4 4.6 12.4 3.7 11.4C3.3 11.8 2.9 11.8 2.6 11.4Z"
        fill="#FDE68A"
      />
      {/* Letter G (or G.5) prominently on cake body */}
      <text
        x="14"
        y="20.1"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize={fontSize}
        letterSpacing={halfTag ? '-0.3' : '0'}
      >
        {label}
      </text>
    </svg>
  );
}

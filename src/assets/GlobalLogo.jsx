import React from 'react';

/**
 * Logo SVG corporativo de Global MVM.
 * Acepta `size` en px (default 32) y un `id` suffix para aislar gradientes
 * cuando hay múltiples instancias en la misma página.
 */
export default function GlobalLogo({ size = 32, idSuffix = '' }) {
  const oId  = `lg-o${idSuffix}`;
  const arcId = `lg-arc${idSuffix}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Global MVM logo"
    >
      <defs>
        <linearGradient id={oId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#4fd3cd" />
          <stop offset="50%"  stopColor="#0c00ff" />
          <stop offset="100%" stopColor="#cd00ff" />
        </linearGradient>
        <linearGradient id={arcId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"   stopColor="#4fd3cd" />
          <stop offset="100%" stopColor="#0c00ff" />
        </linearGradient>
      </defs>
      <circle cx="26" cy="28" r="9" stroke={`url(#${oId})`}  strokeWidth="4" fill="none" />
      <path
        d="M8 20 Q18 6 34 10"
        stroke={`url(#${arcId})`}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

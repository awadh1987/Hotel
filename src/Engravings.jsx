import React from "react";

export function NordicEngraving({ kind = 0, className = "engraving" }) {
  const variant = kind % 4;
  if (variant === 0) {
    // Pine & lingonberry botanical sprig
    return (
      <svg
        aria-hidden="true"
        className={className}
        viewBox="0 0 180 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 102 C56 82, 102 52, 158 20" />
        <path d="M54 80 C44 62, 46 46, 56 36 C65 48, 66 64, 54 80 Z" />
        <path d="M88 61 C78 44, 82 28, 94 20 C102 34, 100 50, 88 61 Z" />
        <path d="M118 43 C112 28, 118 16, 130 12 C134 24, 130 36, 118 43 Z" />
        <path d="M74 70 C90 66, 106 72, 116 82 C100 88, 84 82, 74 70 Z" />
        <path d="M108 50 C124 46, 138 52, 148 62 C132 68, 118 62, 108 50 Z" />
        <circle cx="72" cy="90" r="4.2" fill="var(--vermilion, #b83b28)" stroke="none" />
        <circle cx="84" cy="96" r="3.6" fill="var(--vermilion, #b83b28)" stroke="none" />
        <circle cx="94" cy="88" r="3.2" fill="var(--vermilion, #b83b28)" stroke="none" />
      </svg>
    );
  }
  if (variant === 1) {
    // Timber launch hull profile
    return (
      <svg
        aria-hidden="true"
        className={className}
        viewBox="0 0 180 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 58 Q90 66 162 52 L148 72 Q90 78 32 72 Z" />
        <path d="M44 58 L54 40 L108 40 L118 56" />
        <path d="M62 40 L62 56 M86 40 L86 56" />
        <path d="M148 53 L154 30" />
        <path d="M154 32 L166 36 L154 41 Z" fill="var(--vermilion, #b83b28)" stroke="none" />
        <path d="M12 82 Q36 77 60 82 T108 82 T156 82" strokeOpacity="0.45" />
      </svg>
    );
  }
  if (variant === 2) {
    // Fjord mountain elevation contours
    return (
      <svg
        aria-hidden="true"
        className={className}
        viewBox="0 0 180 105"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 82 L52 30 L84 62 L118 22 L170 82" />
        <path d="M24 82 L52 48 L76 72 L118 38 L154 82" strokeOpacity="0.45" />
        <line x1="12" y1="88" x2="168" y2="88" strokeOpacity="0.5" />
        <line x1="34" y1="95" x2="146" y2="95" strokeOpacity="0.3" />
        <circle cx="140" cy="24" r="6" stroke="var(--vermilion, #b83b28)" />
      </svg>
    );
  }
  // Stoneware vessel & hearth flame
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 160 110"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M56 36 H104 L112 84 Q80 94 48 84 Z" />
      <path d="M104 46 C122 46, 122 72, 108 74" />
      <path d="M68 24 C66 16, 72 12, 70 6" strokeOpacity="0.5" />
      <path d="M84 22 C82 14, 88 10, 86 4" strokeOpacity="0.5" />
      <line x1="28" y1="92" x2="132" y2="92" strokeOpacity="0.4" />
    </svg>
  );
}

export function KeyKeepsake({ className = "keepsake" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 140 90"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="34" cy="45" r="18" />
      <circle cx="34" cy="45" r="7" />
      <path d="M52 45 H122" />
      <path d="M98 45 V59 M110 45 V55 M120 45 V61" />
      <path d="M34 27 C34 12, 66 10, 82 24" strokeDasharray="3 4" strokeOpacity="0.55" />
      <rect x="74" y="18" width="44" height="18" rx="3" fill="var(--paper, #f7f6f2)" />
      <text
        x="96"
        y="30"
        textAnchor="middle"
        fontSize="8.5"
        fontFamily="'Syne Variable', sans-serif"
        fill="currentColor"
        stroke="none"
        letterSpacing="1.4"
      >
        KALDRA
      </text>
    </svg>
  );
}

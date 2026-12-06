import { palette } from '../palette.js';

/** El regalo de la marca. */
export function GiftMark({ className = 'h-[26px] w-[26px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="5" y="12" width="22" height="16" rx="2" fill={palette.cranberry.DEFAULT} />
      <rect x="3" y="8" width="26" height="6" rx="1.5" fill={palette.pine.DEFAULT} />
      <rect x="14" y="8" width="4" height="20" fill={palette.foil.DEFAULT} />
      <path d="M16 8c-3-6-9-4-6 0M16 8c3-6 9-4 6 0" fill="none" stroke={palette.foil.DEFAULT} strokeWidth="2" />
    </svg>
  );
}

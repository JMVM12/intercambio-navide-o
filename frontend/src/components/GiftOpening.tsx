import { palette } from '../palette.js';

/** Regalo grande que cae, se sacude y se abre; de adentro salen destellos y papelitos dorados. */
export function GiftOpening({ className = '' }: { className?: string }) {
  const { cranberry, foil } = palette;
  return (
    <svg viewBox="0 0 220 240" className={`gift overflow-visible ${className}`} role="img" aria-label="Un regalo que se abre">
      <defs>
        <radialGradient id="gift-glow">
          <stop offset="0%" stopColor="#FFF4D6" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#F3D28B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F3D28B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Luz que sale de la caja */}
      <circle className="gift-glow" cx="110" cy="110" r="105" fill="url(#gift-glow)" />

      {/* Destellos y papelitos que salen volando */}
      <g className="gift-burst">
        <path className="gift-spark s1" d="M110 40 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z" fill="#FFF4D6" />
        <path className="gift-spark s2" d="M60 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#F3D28B" />
        <path className="gift-spark s3" d="M165 64 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z" fill="#FFF4D6" />
        <rect className="gift-slip p1" x="78" y="88" width="22" height="14" rx="2" fill="#E6C574" />
        <rect className="gift-slip p2" x="122" y="84" width="20" height="13" rx="2" fill="#FFFFFF" />
        <rect className="gift-slip p3" x="100" y="80" width="18" height="12" rx="2" fill="#F6E3E6" />
      </g>

      <g className="gift-body">
        {/* Caja */}
        <rect x="35" y="118" width="150" height="110" rx="12" fill={cranberry.DEFAULT} />
        <rect x="35" y="118" width="150" height="20" fill={cranberry.dark} opacity="0.5" />
        <rect x="99" y="118" width="22" height="110" fill={foil.DEFAULT} />
        {/* Tapa */}
        <g className="gift-lid">
          <rect x="25" y="88" width="170" height="36" rx="10" fill="#B3233D" />
          <rect x="99" y="88" width="22" height="36" fill="#CFA040" />
          {/* Moño */}
          <ellipse cx="88" cy="78" rx="24" ry="14" fill={foil.DEFAULT} transform="rotate(-20 88 78)" />
          <ellipse cx="132" cy="78" rx="24" ry="14" fill={foil.DEFAULT} transform="rotate(20 132 78)" />
          <ellipse cx="88" cy="78" rx="12" ry="6" fill={foil.dark} opacity="0.45" transform="rotate(-20 88 78)" />
          <ellipse cx="132" cy="78" rx="12" ry="6" fill={foil.dark} opacity="0.45" transform="rotate(20 132 78)" />
          <circle cx="110" cy="84" r="10" fill="#CFA040" />
        </g>
      </g>
    </svg>
  );
}

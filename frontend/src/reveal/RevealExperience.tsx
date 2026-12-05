import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Wishlist } from '../lib/types';
import type { GlobePhase } from './SnowGlobe';

const SnowGlobe = lazy(() => import('./SnowGlobe'));

type Phase = GlobePhase | 'revealed';

interface Props {
  receiverName: string;
  priceLabel: string;
  wishlist: Wishlist | null;
  /** Si ya lo había visto, empieza revelado. */
  alreadyRevealed?: boolean;
  onRevealed?: () => void;
  footer?: ReactNode;
}

function canUse3D() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

const SIZE_LABELS: [keyof Wishlist, string][] = [
  ['size_shirt', 'Camisa o playera'],
  ['size_pants', 'Pantalón'],
  ['size_shoes_socks', 'Calzado o calcetines'],
  ['size_other', 'Otra'],
];

function WishlistDetails({ wishlist }: { wishlist: Wishlist | null }) {
  if (!wishlist) {
    return <p className="text-ink-soft">Todavía no pone sus gustos. Vuelve a revisar en unos días.</p>;
  }
  const sizes = SIZE_LABELS.filter(([k]) => wishlist[k]);
  return (
    <div className="space-y-6">
      {wishlist.likes && (
        <div>
          <h3 className="text-xl font-bold">Le gusta</h3>
          <p className="mt-1 whitespace-pre-line">{wishlist.likes}</p>
        </div>
      )}
      {sizes.length > 0 && (
        <div>
          <h3 className="text-xl font-bold">Sus tallas</h3>
          <dl className="mt-2 grid grid-cols-2 gap-3">
            {sizes.map(([k, label]) => (
              <div key={k} className="rounded-xl bg-snow px-4 py-3">
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="font-display text-xl font-bold text-pine">{wishlist[k]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {wishlist.dislikes && (
        <div>
          <h3 className="text-xl font-bold">Mejor no le regales</h3>
          <p className="mt-1 whitespace-pre-line">{wishlist.dislikes}</p>
        </div>
      )}
      {wishlist.notes && (
        <div>
          <h3 className="text-xl font-bold">Además</h3>
          <p className="mt-1 whitespace-pre-line">{wishlist.notes}</p>
        </div>
      )}
    </div>
  );
}

export function RevealExperience({ receiverName, priceLabel, wishlist, alreadyRevealed, onRevealed, footer }: Props) {
  const [phase, setPhase] = useState<Phase>(alreadyRevealed ? 'revealed' : 'idle');
  const [use3D] = useState(canUse3D);
  const timer = useRef<number | undefined>(undefined);
  const announced = useRef(Boolean(alreadyRevealed));

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function reveal() {
    window.clearTimeout(timer.current);
    setPhase('revealed');
    if (!announced.current) {
      announced.current = true;
      onRevealed?.();
    }
  }

  function start() {
    if (!use3D) return reveal();
    setPhase('mixing');
    timer.current = window.setTimeout(() => setPhase('drawing'), 2800);
  }

  function replay() {
    setPhase('idle');
  }

  if (phase !== 'revealed') {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="relative aspect-square w-full max-w-md">
          {use3D ? (
            <Suspense fallback={<div className="h-full w-full animate-pulse rounded-full bg-pine-soft/60" />}>
              <SnowGlobe phase={phase} onDrawn={reveal} />
            </Suspense>
          ) : (
            <div className="flex h-full items-center justify-center text-8xl" aria-hidden>🎁</div>
          )}
        </div>
        {phase === 'idle' ? (
          <>
            <h1 className="mt-2 text-4xl font-extrabold">Tu papelito está aquí dentro</h1>
            <p className="mt-2 text-ink-soft">Mezcla la esfera para sacarlo.</p>
            <button onClick={start} className="btn-primary mt-6 px-10 text-lg">Mezclar y sacar mi papelito</button>
          </>
        ) : (
          <>
            <p className="mt-2 font-display text-2xl font-bold text-pine" role="status">
              {phase === 'mixing' ? 'Mezclando…' : 'Sacando tu papelito…'}
            </p>
            <button onClick={reveal} className="mt-4 text-[15px] font-semibold text-ink-soft hover:text-cranberry">Saltar</button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="animate-unfold gift-tag px-6 py-10 pl-14 text-center">
        <p className="text-lg text-ink-soft">Le regalas a</p>
        <p className="mt-1 font-display text-5xl font-extrabold text-cranberry sm:text-6xl">{receiverName}</p>
        <p className="mt-4 font-semibold text-pine">{priceLabel}</p>
      </div>
      <p className="text-center text-[15px] text-ink-soft">Shhh. Nadie más puede ver esto, ni quien organiza.</p>
      <WishlistDetails wishlist={wishlist} />
      {footer}
      {use3D && (
        <button onClick={replay} className="btn-link text-[15px]">Ver la animación otra vez</button>
      )}
    </div>
  );
}

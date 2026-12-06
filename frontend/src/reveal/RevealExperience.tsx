import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Wishlist } from '../lib/types';
import type { GlobePhase } from './SnowGlobe';
import { Avatar } from '../components/ui';
import { GiftMark } from '../components/GiftMark';

const SnowGlobe = lazy(() => import('./SnowGlobe'));

type Phase = GlobePhase | 'revealed';

/** Cuánto se sacude la esfera antes de sacar el papelito (ms). */
const MIX_MS = 950;

interface Props {
  receiverName: string;
  receiverAvatar?: string | null;
  priceLabel: string;
  /** undefined = cargando, null = no ha puesto gustos. */
  wishlist: Wishlist | null;
  wishlistError?: boolean;
  onRetryWishlist?: () => void;
  /** Si ya lo había visto, empieza revelado y sin animación. */
  alreadyRevealed?: boolean;
  onRevealed?: () => void;
  footer?: ReactNode;
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function canUse3D() {
  if (reducedMotion()) return false;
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

function WishlistDetails({ wishlist, error, onRetry }: { wishlist: Wishlist | null; error?: boolean; onRetry?: () => void }) {
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-cranberry/30 bg-cranberry-soft px-4 py-3 text-cranberry-dark">
        <p className="py-1">No pudimos cargar sus gustos.</p>
        {onRetry && <button onClick={onRetry} className="btn-text text-cranberry-dark">Reintentar</button>}
      </div>
    );
  }
  if (!wishlist) {
    return <p className="text-ink-soft">Todavía no pone sus gustos. Vuelve a revisar en unos días.</p>;
  }
  const sizes = SIZE_LABELS.filter(([k]) => wishlist[k]);
  return (
    <div className="space-y-7">
      {wishlist.likes && (
        <section>
          <h2 className="text-2xl">Le gusta</h2>
          <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{wishlist.likes}</p>
        </section>
      )}
      {sizes.length > 0 && (
        <section>
          <h2 className="text-2xl">Sus tallas</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {sizes.map(([k, label]) => (
              <div key={k} className={`card min-w-0 px-4 py-3 ${wishlist[k].length > 14 ? 'col-span-2' : ''}`}>
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold text-pine [overflow-wrap:anywhere]">{wishlist[k]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {wishlist.dislikes && (
        <section>
          <h2 className="text-2xl">Mejor no le regales</h2>
          <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{wishlist.dislikes}</p>
        </section>
      )}
      {wishlist.notes && (
        <section>
          <h2 className="text-2xl">Además</h2>
          <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{wishlist.notes}</p>
        </section>
      )}
    </div>
  );
}

export function RevealExperience({
  receiverName, receiverAvatar, priceLabel, wishlist, wishlistError, onRetryWishlist, alreadyRevealed, onRevealed, footer,
}: Props) {
  const [phase, setPhase] = useState<Phase>(alreadyRevealed ? 'revealed' : 'idle');
  const [fresh, setFresh] = useState(false); // se acaba de revelar: con animación y en el lugar de la esfera
  const [use3D] = useState(canUse3D);
  const [announce, setAnnounce] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const announced = useRef(Boolean(alreadyRevealed));
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === 'revealed' && fresh) title.current?.focus();
  }, [phase, fresh]);

  function reveal() {
    window.clearTimeout(timer.current);
    setFresh(true);
    setPhase('revealed');
    setAnnounce(`Le regalas a ${receiverName}`);
    navigator.vibrate?.(18);
    if (!announced.current) {
      announced.current = true;
      onRevealed?.();
    }
  }

  function start() {
    if (!use3D) return reveal();
    setAnnounce('Mezclando los papelitos');
    setPhase('mixing');
    timer.current = window.setTimeout(() => setPhase('drawing'), MIX_MS);
  }

  return (
    <>
      {/* Siempre presente, para que el lector de pantalla anuncie cada cambio. */}
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {phase !== 'revealed' ? (
        <div className="flex flex-col items-center text-center">
          <div className="relative aspect-square w-full max-w-md">
            {use3D ? (
              <Suspense fallback={<div className="h-full w-full rounded-full bg-pine-soft/50" />}>
                <SnowGlobe phase={phase} onDrawn={reveal} />
              </Suspense>
            ) : (
              <div className="flex h-full items-center justify-center"><GiftMark className="h-28 w-28" /></div>
            )}
          </div>
          {phase === 'idle' ? (
            <>
              <h1 className="mt-2 text-4xl sm:text-5xl">Tu papelito está aquí dentro</h1>
              <button onClick={start} className="btn-primary mt-6 w-full max-w-sm text-lg">Sacar mi papelito</button>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-2xl font-bold text-pine" aria-hidden>
                {phase === 'mixing' ? 'Mezclando…' : 'Sacando tu papelito…'}
              </p>
              <button onClick={reveal} className="btn-text-quiet mt-2 px-3">Saltar</button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {/* Recién revelado ocupa el lugar de la esfera, así nada brinca. */}
          <div className={fresh ? 'mx-auto flex aspect-square w-full max-w-md flex-col items-center justify-center' : ''}>
            <div className={`paper w-full px-6 pb-8 pt-7 text-center ${fresh ? 'animate-unfold' : ''}`}>
              {fresh && <span className="glint" aria-hidden />}
              <div className="flex justify-center"><Avatar name={receiverName} url={receiverAvatar} size={56} /></div>
              <h1 ref={title} tabIndex={-1} className={`mt-3 outline-none ${fresh ? 'animate-rise [animation-delay:160ms]' : ''}`}>
                <span className="block font-sans text-sm font-semibold text-ink-soft">Le regalas a</span>
                <span className="mt-1 block text-5xl text-cranberry [overflow-wrap:anywhere] sm:text-6xl">{receiverName}</span>
              </h1>
              <p className={`mt-4 font-semibold text-pine ${fresh ? 'animate-rise [animation-delay:240ms]' : ''}`}>{priceLabel}</p>
            </div>
            <p className={`mt-4 text-center text-sm font-semibold text-pine ${fresh ? 'animate-rise [animation-delay:360ms]' : ''}`}>
              Solo tú ves esto.
            </p>
          </div>
          <div className={fresh ? 'animate-rise [animation-delay:420ms]' : ''}>
            <WishlistDetails wishlist={wishlist} error={wishlistError} onRetry={onRetryWishlist} />
          </div>
          {footer}
          {use3D && (
            <button onClick={() => { setFresh(false); setPhase('idle'); setAnnounce(''); }} className="btn-text-quiet -ml-1 px-1">
              Ver la animación otra vez
            </button>
          )}
        </div>
      )}
    </>
  );
}

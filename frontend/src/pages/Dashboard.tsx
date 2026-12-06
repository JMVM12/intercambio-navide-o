import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { eventDate, priceRange } from '../lib/format';
import type { Exchange, MyAssignment } from '../lib/types';
import { useAuth } from '../auth/AuthProvider';
import { ErrorNote } from '../components/ui';

type Row = Exchange & { participants: { count: number }[] };
type Step = { text: string; turn: boolean };

/** Lo que te toca hacer a ti en cada intercambio. */
function nextStep(ex: Row, hasWishlist: boolean, revealed: boolean | undefined): Step {
  if (ex.status === 'drawn') {
    return revealed === false
      ? { text: 'Tu papelito te espera', turn: true }
      : { text: 'Ya sabes a quién le regalas', turn: false };
  }
  if (!hasWishlist) return { text: 'Te faltan tus gustos', turn: true };
  const n = ex.participants[0]?.count ?? 0;
  return { text: `Esperando el sorteo, ${n} ${n === 1 ? 'persona' : 'personas'}`, turn: false };
}

function CardSkeleton() {
  return (
    <li aria-hidden className="card h-[158px] animate-pulse bg-snow/60 motion-reduce:animate-none" />
  );
}

export function Dashboard() {
  const { userId } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [mine, setMine] = useState<Map<string, boolean>>(new Map());
  const [revealed, setRevealed] = useState<Map<string, boolean>>(new Map());
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [ex, parts] = await Promise.all([
      supabase.from('exchanges').select('*, participants(count)').order('created_at', { ascending: false }),
      supabase.from('participants').select('exchange_id, has_wishlist').eq('user_id', userId!),
    ]);
    if (ex.error) return setError('No pudimos cargar tus intercambios.');
    const list = ex.data as Row[];
    setMine(new Map(((parts.data ?? []) as { exchange_id: string; has_wishlist: boolean }[]).map((p) => [p.exchange_id, p.has_wishlist])));
    // Para los ya sorteados: ¿ya abriste tu papelito? (sin saber a quién te tocó aquí)
    const drawn = list.filter((r) => r.status === 'drawn');
    const states = await Promise.all(
      drawn.map((r) => supabase.rpc('my_assignment', { p_exchange: r.id }).then(({ data }) => {
        const a = ((data as MyAssignment[] | null) ?? [])[0];
        return [r.id, a ? Boolean(a.revealed_at) : true] as const;
      })),
    );
    setRevealed(new Map(states));
    setRows(list);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const empty = rows?.length === 0;

  return (
    <div>
      <h1 className="text-4xl sm:text-5xl">Mis intercambios</h1>

      <div className="mt-8">
        <ErrorNote onRetry={load}>{error}</ErrorNote>
        {empty && (
          <div className="card px-6 py-8 text-center">
            <h2 className="text-2xl">Aún no estás en ningún intercambio</h2>
            <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
              <Link to="/crear" className="btn-primary">Crear intercambio</Link>
              <Link to="/unirse" className="btn-ghost">Unirme con código</Link>
            </div>
          </div>
        )}
        {!empty && !error && (
          <ul className="space-y-4" aria-busy={!rows}>
            {!rows && <CardSkeleton />}
            {rows?.map((ex) => {
              const step = nextStep(ex, mine.get(ex.id) ?? true, revealed.get(ex.id));
              const date = eventDate(ex.event_at);
              return (
                <li key={ex.id}>
                  <Link
                    to={`/i/${ex.id}`}
                    className={`group block px-5 py-5 transition-[transform,box-shadow,border-color] duration-200 ease-out sm:px-6 ${step.turn ? 'card-turn' : 'card'} [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-lift active:scale-[0.99] motion-reduce:transform-none`}
                  >
                    <h2 className="break-words text-2xl [overflow-wrap:anywhere]">{ex.name}</h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      {priceRange(ex.min_price, ex.max_price)}
                      {ex.admin_id === userId && <span className="whitespace-nowrap">, tú organizas</span>}
                    </p>
                    {date && <p className="mt-0.5 text-sm text-ink-soft first-letter:uppercase">{date}</p>}
                    <p className={`mt-3 flex items-center justify-between gap-3 font-semibold ${step.turn ? 'text-foil-dark' : 'text-pine'}`}>
                      <span>{step.text}</span>
                      <span aria-hidden className="text-xl leading-none transition-transform duration-200 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5">›</span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Solo cuando ya llegó la lista: así estos botones no se mueven mientras los quieres tocar. */}
      {rows && !empty && (
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link to="/crear" className="btn-ghost">Crear intercambio</Link>
          <Link to="/unirse" className="btn-ghost">Unirme con código</Link>
        </div>
      )}
    </div>
  );
}

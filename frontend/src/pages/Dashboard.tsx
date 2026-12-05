import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { eventDate, priceRange } from '../lib/format';
import type { Exchange } from '../lib/types';
import { useAuth } from '../auth/AuthProvider';
import { ErrorNote, Loading } from '../components/ui';

type Row = Exchange & { participants: { count: number }[] };

export function Dashboard() {
  const { userId } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('exchanges')
      .select('*, participants(count)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError('No pudimos cargar tus intercambios. Recarga la página.');
        else setRows(data as Row[]);
      });
  }, []);

  return (
    <div>
      <h1 className="text-4xl font-extrabold">Mis intercambios</h1>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link to="/crear" className="btn-primary">Crear intercambio</Link>
        <Link to="/unirse" className="btn-ghost">Unirme con código</Link>
      </div>

      <div className="mt-10">
        <ErrorNote>{error}</ErrorNote>
        {!rows && !error && <Loading />}
        {rows?.length === 0 && (
          <p className="max-w-md text-ink-soft">
            Todavía no estás en ningún intercambio. Crea uno para tu grupo o pide el código a quien lo organiza.
          </p>
        )}
        <ul className="space-y-4">
          {rows?.map((ex) => (
            <li key={ex.id}>
              <Link to={`/i/${ex.id}`} className="gift-tag block py-5 pl-12 pr-6 transition-transform hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-2xl font-bold">{ex.name}</h2>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${ex.status === 'drawn' ? 'bg-cranberry-soft text-cranberry-dark' : 'bg-pine-soft text-pine'}`}>
                    {ex.status === 'drawn' ? 'Ya se sorteó' : 'Esperando gente'}
                  </span>
                </div>
                <p className="mt-2 text-[15px] text-ink-soft">
                  {priceRange(ex.min_price, ex.max_price)}, {ex.participants[0]?.count ?? 0} personas
                  {ex.admin_id === userId && ', tú organizas'}
                </p>
                {ex.event_at && <p className="mt-1 text-[15px] first-letter:uppercase">{eventDate(ex.event_at)}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

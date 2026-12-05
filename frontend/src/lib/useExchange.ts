import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Exchange, MyAssignment, Participant } from './types';

export interface ExchangeData {
  exchange: Exchange;
  participants: Participant[];
  assignment: MyAssignment | null;
  /** Solo después del sorteo: quién ya vio su resultado (sin decir a quién le tocó). */
  revealed: Set<string>;
}

/** Lee el intercambio directo de Supabase (las reglas RLS filtran lo que puedes ver). */
export function useExchange(id: string) {
  const [data, setData] = useState<ExchangeData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const ex = await supabase.from('exchanges').select().eq('id', id).maybeSingle();
    if (ex.error) return setError('No pudimos cargar el intercambio. Recarga la página.');
    if (!ex.data) return setError('Este intercambio no existe o no participas en él.');
    const exchange = ex.data as Exchange;

    const [parts, mine, status] = await Promise.all([
      supabase
        .from('participants')
        .select('user_id, has_wishlist, joined_at, profiles(display_name, avatar_url)')
        .eq('exchange_id', id)
        .order('joined_at'),
      exchange.status === 'drawn' ? supabase.rpc('my_assignment', { p_exchange: id }) : Promise.resolve({ data: [] }),
      exchange.status === 'drawn' ? supabase.rpc('exchange_reveal_status', { p_exchange: id }) : Promise.resolve({ data: [] }),
    ]);

    setError('');
    setData({
      exchange,
      participants: (parts.data ?? []) as unknown as Participant[],
      assignment: ((mine.data as MyAssignment[] | null) ?? [])[0] ?? null,
      revealed: new Set(
        ((status.data as { user_id: string; has_revealed: boolean }[] | null) ?? [])
          .filter((r) => r.has_revealed)
          .map((r) => r.user_id),
      ),
    });
  }, [id]);

  useEffect(() => {
    load();
    // Al volver a la pestaña (ej. después de compartir por WhatsApp) se actualiza.
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  return { data, error, reload: load };
}

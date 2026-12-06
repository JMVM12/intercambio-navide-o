import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import { EMPTY_WISHLIST, type Wishlist } from '../lib/types';
import { BackLink, ErrorNote, Field, Loading, TextArea } from '../components/ui';

const FIELDS = Object.keys(EMPTY_WISHLIST) as (keyof Wishlist)[];

export function WishlistPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const isNew = params.get('nuevo') === '1';
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<Wishlist | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const draftKey = `gustos-borrador:${id}`;
  const saved = useRef<string>('');

  useEffect(() => {
    // Mis gustos en este intercambio; si no hay, los últimos que llené en otro.
    (async () => {
      const own = await supabase.from('wishlists').select().eq('exchange_id', id).eq('user_id', userId!).maybeSingle();
      const draft = readDraft(draftKey);
      if (own.data) saved.current = JSON.stringify(pick(own.data));
      if (draft && JSON.stringify(draft) !== saved.current) {
        setRestored(true);
        return setForm(draft);
      }
      if (own.data) return setForm(pick(own.data));
      const last = await supabase.from('wishlists').select().eq('user_id', userId!)
        .order('updated_at', { ascending: false }).limit(1).maybeSingle();
      if (last.data) setPrefilled(true);
      setForm(last.data ? pick(last.data) : { ...EMPTY_WISHLIST });
    })();
  }, [id, userId]);

  // Borrador: si sales sin guardar, lo recuperas al volver.
  useEffect(() => {
    if (!form) return;
    const dirty = JSON.stringify(form) !== saved.current;
    if (dirty) localStorage.setItem(draftKey, JSON.stringify(form));
    else localStorage.removeItem(draftKey);
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [form, draftKey]);

  if (!form) return <Loading />;
  const set = (k: keyof Wishlist) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/exchanges/${id}/wishlist`, { method: 'PUT', body: JSON.stringify(form) });
      saved.current = JSON.stringify(form);
      localStorage.removeItem(draftKey);
      navigate(`/i/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div>
      <BackLink to={`/i/${id}`}>Volver al intercambio</BackLink>
      <h1 className="text-4xl sm:text-5xl">{isNew ? 'Listo, ahora tus gustos' : 'Mis gustos'}</h1>
      <p className="mt-2 text-sm font-semibold text-pine">Solo los verá quien te toque.</p>
      {(prefilled || restored) && (
        <p className="mt-4 rounded-xl bg-pine-soft px-4 py-3 text-sm text-pine" role="status">
          {restored ? 'Recuperamos lo que no habías guardado.' : 'Los llenamos con lo que pusiste en otro intercambio. Cámbialos si quieres.'}
        </p>
      )}

      <form onSubmit={submit} className="mt-8 space-y-8">
        <fieldset className="space-y-4">
          <legend className="sr-only">Lo que te gusta</legend>
          <TextArea label="Me gusta" name="likes" value={form.likes} onChange={set('likes')} maxLength={1000} rows={5}
            placeholder="Ej. carros, café de olla, Star Wars…" />
          <TextArea label="Mejor no me regalen" name="dislikes" value={form.dislikes} onChange={set('dislikes')} maxLength={500} rows={2}
            placeholder="Ej. perfumes, tazas" />
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-1 font-display text-2xl font-bold text-pine">Tus tallas</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Camisa o playera" name="size_shirt" value={form.size_shirt} onChange={set('size_shirt')} maxLength={40} placeholder="Ej. M" />
            <Field label="Pantalón" name="size_pants" value={form.size_pants} onChange={set('size_pants')} maxLength={40} placeholder="Ej. 32" />
            <Field label="Calzado o calcetines" name="size_shoes_socks" value={form.size_shoes_socks} onChange={set('size_shoes_socks')} maxLength={40} placeholder="Ej. 27 MX" />
            <Field label="Otra talla" name="size_other" value={form.size_other} onChange={set('size_other')} maxLength={200} placeholder="Ej. anillo 7" />
          </div>
        </fieldset>

        <TextArea label="Algo más que deban saber" name="notes" value={form.notes} onChange={set('notes')} maxLength={1000}
          placeholder="Ej. colores favoritos, alergias…" />

        <ErrorNote>{error}</ErrorNote>
        <div className="sticky bottom-0 z-10 -mx-5 bg-gradient-to-t from-frost from-70% to-frost/0 px-5 pt-6 sm:static sm:mx-0 sm:bg-none sm:px-0 sm:pt-0" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Guardando…' : 'Guardar mis gustos'}</button>
        </div>
      </form>
    </div>
  );
}

function readDraft(key: string): Wishlist | null {
  try {
    const v = localStorage.getItem(key);
    return v ? pick(JSON.parse(v)) : null;
  } catch {
    return null;
  }
}

function pick(row: Record<string, unknown>): Wishlist {
  return Object.fromEntries(FIELDS.map((k) => [k, String(row[k] ?? '')])) as unknown as Wishlist;
}

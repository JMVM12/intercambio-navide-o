import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import { EMPTY_WISHLIST, type Wishlist } from '../lib/types';
import { BackLink, Field, Loading } from '../components/ui';
import { Stepper, type Step } from '../components/Stepper';

const FIELDS = Object.keys(EMPTY_WISHLIST) as (keyof Wishlist)[];

export function WishlistPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const isNew = params.get('nuevo') === '1';
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<Wishlist | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [hadData, setHadData] = useState(false);
  const [restored, setRestored] = useState(false);
  const draftKey = `gustos-borrador:${id}`;
  const saved = useRef<string>('');

  useEffect(() => {
    // Mis gustos en este intercambio; si no hay, los últimos que llené en otro.
    (async () => {
      const own = await supabase.from('wishlists').select().eq('exchange_id', id).eq('user_id', userId!).maybeSingle();
      const draft = readDraft(draftKey);
      if (own.data) saved.current = JSON.stringify(pick(own.data));
      if (own.data) setHadData(true);
      if (draft && JSON.stringify(draft) !== saved.current) {
        setRestored(true);
        return setForm(draft);
      }
      if (own.data) return setForm(pick(own.data));
      const last = await supabase.from('wishlists').select().eq('user_id', userId!)
        .order('updated_at', { ascending: false }).limit(1).maybeSingle();
      if (last.data) { setPrefilled(true); setHadData(true); }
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

  async function save() {
    await api(`/exchanges/${id}/wishlist`, { method: 'PUT', body: JSON.stringify(form) });
    saved.current = JSON.stringify(form);
    localStorage.removeItem(draftKey);
  }

  const f = form;
  const sizes = [
    f.size_shirt && `Playera ${f.size_shirt}`,
    f.size_pants && `Pantalón ${f.size_pants}`,
    f.size_shoes_socks && `Calzado ${f.size_shoes_socks}`,
    f.size_other && f.size_other,
  ].filter(Boolean).join(' · ');

  const steps: Step[] = [
    {
      key: 'likes', label: 'Te gusta', title: '¿Qué te gusta?',
      hint: 'Cosas, colores, pasatiempos… lo que le ayude a quien te toque.',
      filled: Boolean(f.likes.trim()), answer: f.likes,
      content: <textarea aria-labelledby="step-title" className="input-big min-h-40 resize-y" value={f.likes} onChange={set('likes')} maxLength={1000} placeholder="Ej. carros, café de olla, Star Wars…" />,
    },
    {
      key: 'dislikes', label: 'Mejor no', title: '¿Algo que mejor no te regalen?',
      filled: Boolean(f.dislikes.trim()), answer: f.dislikes,
      content: <textarea aria-labelledby="step-title" className="input-big min-h-28 resize-y" value={f.dislikes} onChange={set('dislikes')} maxLength={500} placeholder="Ej. perfumes, tazas" />,
    },
    {
      key: 'sizes', label: 'Tallas', title: '¿Qué tallas usas?', hint: 'Llena solo las que quieras.',
      filled: Boolean(sizes), answer: sizes,
      content: (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Playera" name="size_shirt" value={f.size_shirt} onChange={set('size_shirt')} maxLength={40} placeholder="Ej. M" />
          <Field label="Pantalón" name="size_pants" value={f.size_pants} onChange={set('size_pants')} maxLength={40} placeholder="Ej. 32" />
          <Field label="Calzado" name="size_shoes_socks" value={f.size_shoes_socks} onChange={set('size_shoes_socks')} maxLength={40} placeholder="Ej. 27 MX" />
          <Field label="Otra" name="size_other" value={f.size_other} onChange={set('size_other')} maxLength={200} placeholder="Ej. anillo 7" />
        </div>
      ),
    },
    {
      key: 'notes', label: 'Algo más', title: '¿Algo más que deban saber?',
      filled: Boolean(f.notes.trim()), answer: f.notes,
      content: <textarea aria-labelledby="step-title" className="input-big min-h-28 resize-y" value={f.notes} onChange={set('notes')} maxLength={1000} placeholder="Ej. colores favoritos, alergias…" />,
    },
  ];

  return (
    <div>
      <BackLink to={`/i/${id}`}>Volver al intercambio</BackLink>
      <h1 className="text-4xl sm:text-5xl">{isNew ? 'Listo, ahora tus gustos' : 'Mis gustos'}</h1>
      <p className="mt-2 text-sm font-semibold text-pine">Solo los verá quien te toque.</p>
      {(prefilled || restored) && (
        <p className="mt-4 rounded-2xl bg-pine-soft px-4 py-3 text-sm text-pine" role="status">
          {restored ? 'Recuperamos lo que no habías guardado.' : 'Los llenamos con lo que pusiste en otro intercambio. Cámbialos si quieres.'}
        </p>
      )}
      <Stepper
        steps={steps}
        startAtSummary={hadData || restored}
        summaryTitle="¿Así quedan tus gustos?"
        finishLabel="Guardar mis gustos"
        doneTitle="¡Gustos guardados!"
        onFinish={save}
        onDone={() => navigate(`/i/${id}`)}
      />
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

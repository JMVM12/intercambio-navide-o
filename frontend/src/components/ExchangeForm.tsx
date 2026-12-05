import { useState, type FormEvent } from 'react';
import type { Exchange } from '../lib/types';
import { fromLocalInput, toLocalInput } from '../lib/format';
import { ErrorNote, Field } from './ui';

export interface ExchangeInput {
  name: string;
  min_price: number | null;
  max_price: number;
  event_at: string | null;
  location: string | null;
}

interface Props {
  initial?: Exchange;
  submitLabel: string;
  onSubmit: (v: ExchangeInput) => Promise<void>;
}

export function ExchangeForm({ initial, submitLabel, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [hasMin, setHasMin] = useState(initial?.min_price != null);
  const [min, setMin] = useState(initial?.min_price?.toString() ?? '');
  const [max, setMax] = useState(initial?.max_price?.toString() ?? '');
  const [when, setWhen] = useState(toLocalInput(initial?.event_at ?? null));
  const [location, setLocation] = useState(initial?.location ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const maxN = Number(max);
    const minN = hasMin && min !== '' ? Number(min) : null;
    if (!name.trim()) return setError('Ponle nombre al intercambio.');
    if (!Number.isInteger(maxN) || maxN <= 0) return setError('Escribe un precio máximo en pesos, sin centavos.');
    if (minN != null && (!Number.isInteger(minN) || minN < 0)) return setError('El mínimo debe ser un número en pesos.');
    if (minN != null && minN >= maxN) return setError('El mínimo debe ser menor que el máximo.');
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        min_price: minN,
        max_price: maxN,
        event_at: fromLocalInput(when),
        location: location.trim() || null,
      });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field label="Nombre del intercambio" name="name" value={name} onChange={(e) => setName(e.target.value)}
        placeholder="Intercambio de los primos 2026" maxLength={80} required />

      <fieldset className="space-y-3">
        <legend className="field-label">¿Cuánto debe costar el regalo?</legend>
        <div className="grid grid-cols-2 gap-3">
          {hasMin && (
            <Field label="Mínimo" name="min_price" type="number" inputMode="numeric" min={0}
              value={min} onChange={(e) => setMin(e.target.value)} placeholder="450" />
          )}
          <div className={hasMin ? '' : 'col-span-2 sm:col-span-1'}>
            <Field label="Máximo" name="max_price" type="number" inputMode="numeric" min={1}
              value={max} onChange={(e) => setMax(e.target.value)} placeholder="500" required />
          </div>
        </div>
        <label className="flex items-center gap-2 text-[15px] text-ink-soft">
          <input type="checkbox" checked={hasMin} onChange={(e) => setHasMin(e.target.checked)}
            className="h-5 w-5 rounded accent-pine" />
          Poner también un precio mínimo
        </label>
      </fieldset>

      <Field label="Fecha y hora del intercambio" name="event_at" type="datetime-local" value={when}
        onChange={(e) => setWhen(e.target.value)} hint="Si aún no la saben, la pueden poner después." />
      <Field label="Lugar" name="location" value={location} onChange={(e) => setLocation(e.target.value)}
        placeholder="Casa de la abuela" maxLength={120} />

      <ErrorNote>{error}</ErrorNote>
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? 'Guardando…' : submitLabel}
      </button>
    </form>
  );
}

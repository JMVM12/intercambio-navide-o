import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { fromLocalInput } from '../lib/format';
import type { Exchange } from '../lib/types';
import { ErrorNote, Field } from './ui';

/** Después del sorteo, si no hay fecha, se le pregunta al admin. */
export function DatePrompt({ exchange, onSaved }: { exchange: Exchange; onSaved: () => void }) {
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState(exchange.location ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!when) return setError('Elige el día y la hora.');
    setBusy(true);
    try {
      await api(`/exchanges/${exchange.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ event_at: fromLocalInput(when), location: location.trim() || null }),
      });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border-2 border-foil/60 bg-snow px-5 py-6">
      <h2 className="text-2xl font-bold">¿Cuándo es el intercambio?</h2>
      <p className="text-ink-soft">Con la fecha, todos lo pueden agregar a su calendario.</p>
      <Field label="Día y hora" name="when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      <Field label="Lugar" name="where" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Casa de la abuela" />
      <ErrorNote>{error}</ErrorNote>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Guardando…' : 'Guardar fecha'}</button>
    </form>
  );
}

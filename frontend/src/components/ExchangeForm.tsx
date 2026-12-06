import { useState } from 'react';
import type { Exchange } from '../lib/types';
import { eventDate, fromLocalInput, priceRange, toLocalInput } from '../lib/format';
import { Field } from './ui';
import { Stepper, type Step } from './Stepper';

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
  doneTitle: string;
  onSubmit: (v: ExchangeInput) => Promise<void>;
  onDone: () => void;
}

/** Crear o editar un intercambio, una pregunta por tarjeta. */
export function ExchangeForm({ initial, submitLabel, doneTitle, onSubmit, onDone }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [hasMin, setHasMin] = useState(initial?.min_price != null);
  const [min, setMin] = useState(initial?.min_price?.toString() ?? '');
  const [max, setMax] = useState(initial?.max_price?.toString() ?? '');
  const [when, setWhen] = useState(toLocalInput(initial?.event_at ?? null));
  const [location, setLocation] = useState(initial?.location ?? '');

  const maxN = Number(max);
  const minN = hasMin && min !== '' ? Number(min) : null;
  function priceError(): string | null {
    if (!max || !Number.isInteger(maxN) || maxN <= 0) return 'Escribe el precio máximo en pesos, sin centavos.';
    if (minN != null && (!Number.isInteger(minN) || minN < 0)) return 'Escribe el mínimo en pesos, sin centavos.';
    if (minN != null && minN >= maxN) return 'El mínimo tiene que ser menor que el máximo.';
    return null;
  }
  const priceOk = !priceError();

  const steps: Step[] = [
    {
      key: 'name', label: 'Nombre', title: '¿Cómo se llama tu intercambio?', required: true,
      filled: Boolean(name.trim()), answer: name.trim(),
      validate: () => (name.trim() ? null : 'Ponle un nombre para que todos lo reconozcan.'),
      content: <input aria-labelledby="step-title" className="input-big" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ej. Los primos 2026" enterKeyHint="next" />,
    },
    {
      key: 'price', label: 'Presupuesto', title: '¿Cuánto debe costar el regalo?', required: true,
      filled: priceOk, answer: priceOk ? priceRange(minN, maxN) : '',
      validate: priceError,
      content: (
        <div className="space-y-4">
          <div className={`grid gap-3 ${hasMin ? 'grid-cols-2' : ''}`}>
            {hasMin && (
              <Field label="Mínimo" name="min_price" type="number" inputMode="numeric" min={0}
                value={min} onChange={(e) => setMin(e.target.value)} placeholder="Ej. 300" prefix="$" suffix="MXN" />
            )}
            <Field label="Máximo" name="max_price" type="number" inputMode="numeric" min={1}
              value={max} onChange={(e) => setMax(e.target.value)} placeholder="Ej. 500" prefix="$" suffix="MXN" enterKeyHint="next" />
          </div>
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-ink">
            <input type="checkbox" checked={hasMin} onChange={(e) => setHasMin(e.target.checked)} className="h-5 w-5 rounded accent-pine" />
            Poner también un precio mínimo
          </label>
        </div>
      ),
    },
    {
      key: 'when', label: 'Fecha', title: '¿Cuándo es?', hint: 'Si aún no la saben, sáltala y la ponen después.',
      filled: Boolean(when), answer: eventDate(fromLocalInput(when)) ?? '',
      content: <input aria-labelledby="step-title" type="datetime-local" className="input-big" value={when} onChange={(e) => setWhen(e.target.value)} />,
    },
    {
      key: 'where', label: 'Lugar', title: '¿Dónde será?',
      filled: Boolean(location.trim()), answer: location.trim(),
      content: <input aria-labelledby="step-title" className="input-big" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="Ej. Casa de la abuela" enterKeyHint="done" />,
    },
  ];

  return (
    <Stepper
      steps={steps}
      startAtSummary={Boolean(initial)}
      summaryTitle={initial ? '¿Qué quieres cambiar?' : '¿Todo listo?'}
      finishLabel={submitLabel}
      doneTitle={doneTitle}
      onDone={onDone}
      onFinish={() => onSubmit({ name: name.trim(), min_price: minN, max_price: maxN, event_at: fromLocalInput(when), location: location.trim() || null })}
    />
  );
}

import { createEvent, type DateArray } from 'ics';

export interface IcsExchange {
  id: string;
  name: string;
  event_at: string | null;
  location: string | null;
  min_price: number | null;
  max_price: number;
}

export function priceLabel(min: number | null, max: number): string {
  return min != null ? `$${min} a $${max} MXN` : `Menos de $${max} MXN`;
}

export function buildIcs(ex: IcsExchange): string {
  if (!ex.event_at) throw new Error('El intercambio no tiene fecha');
  const d = new Date(ex.event_at);
  const start: DateArray = [
    d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(),
  ];
  const { error, value } = createEvent({
    uid: `${ex.id}@intercambio-navideno`,
    title: `🎁 ${ex.name}`,
    description: `Intercambio de regalos. Presupuesto: ${priceLabel(ex.min_price, ex.max_price)}.`,
    location: ex.location ?? undefined,
    start,
    startInputType: 'utc',
    startOutputType: 'utc',
    duration: { hours: 3 },
    alarms: [{ action: 'display', description: `Mañana es ${ex.name}`, trigger: { days: 1, before: true } }],
    productId: 'intercambio-navideno',
  });
  if (error || !value) throw error ?? new Error('No se pudo generar el calendario');
  return value;
}

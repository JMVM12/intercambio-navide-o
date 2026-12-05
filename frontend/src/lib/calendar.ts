import type { Exchange } from './types';
import { priceRange } from './format';
import { apiBlob } from './api';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl(ex: Exchange): string | null {
  if (!ex.event_at) return null;
  const start = new Date(ex.event_at);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `🎁 ${ex.name}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: `Intercambio de regalos. Presupuesto: ${priceRange(ex.min_price, ex.max_price)}.`,
    location: ex.location ?? '',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Descarga el .ics desde el backend; el teléfono lo abre con su app de calendario. */
export async function downloadIcs(ex: Exchange) {
  const blob = await apiBlob(`/exchanges/${ex.id}/calendar.ics`);
  const file = new File([blob], 'intercambio.ics', { type: 'text/calendar' });
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'intercambio.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

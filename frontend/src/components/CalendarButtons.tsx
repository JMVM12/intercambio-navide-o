import { useState } from 'react';
import type { Exchange } from '../lib/types';
import { downloadIcs, googleCalendarUrl } from '../lib/calendar';
import { ErrorNote } from './ui';

export function CalendarButtons({ exchange }: { exchange: Exchange }) {
  const [error, setError] = useState('');
  const gcal = googleCalendarUrl(exchange);

  if (!gcal) {
    return <p className="text-sm text-ink-soft">Quien organiza aún no pone la fecha. Cuando la ponga, podrás agregarla a tu calendario.</p>;
  }

  return (
    <section aria-labelledby="cal-title">
      <h2 id="cal-title" className="text-2xl">Que no se te olvide</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          className="btn-ghost"
          onClick={() => downloadIcs(exchange).catch((e: Error) => setError(e.message))}
        >
          Agregar a mi calendario
        </button>
        <a href={gcal} target="_blank" rel="noreferrer" className="btn-ghost">Abrir en Google Calendar</a>
      </div>
      <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
    </section>
  );
}

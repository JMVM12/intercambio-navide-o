import { useState } from 'react';
import type { Exchange } from '../lib/types';
import { downloadIcs, googleCalendarUrl } from '../lib/calendar';
import { ErrorNote } from './ui';

export function CalendarButtons({ exchange }: { exchange: Exchange }) {
  const [error, setError] = useState('');
  const gcal = googleCalendarUrl(exchange);

  if (!gcal) {
    return <p className="text-ink-soft">Quien organiza aún no pone la fecha. Cuando la ponga, podrás agregarla a tu calendario.</p>;
  }

  return (
    <section>
      <h2 className="text-2xl font-bold">Que no se te olvide</h2>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button
          className="btn-pine"
          onClick={() => downloadIcs(exchange).catch((e: Error) => setError(e.message))}
        >
          Agregar a mi calendario
        </button>
        <a href={gcal} target="_blank" rel="noreferrer" className="btn-ghost">Abrir en Google Calendar</a>
      </div>
      <p className="mt-2 text-sm text-ink-soft">Incluye un recordatorio un día antes.</p>
      <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
    </section>
  );
}

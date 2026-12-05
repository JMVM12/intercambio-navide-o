import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { eventDate, firstName, priceRange } from '../lib/format';
import { useExchange, type ExchangeData } from '../lib/useExchange';
import { Avatar, BackLink, ErrorNote, Loading } from '../components/ui';
import { CalendarButtons } from '../components/CalendarButtons';
import { DatePrompt } from '../components/DatePrompt';

function InviteTag({ code }: { code: string }) {
  const link = `${window.location.origin}/unirse/${code}`;
  const [copied, setCopied] = useState('');

  async function copy(text: string, what: string) {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(''), 2000);
  }
  async function share() {
    if (navigator.share) {
      await navigator.share({ title: 'Únete a mi intercambio', text: `Únete al intercambio con el código ${code}`, url: link }).catch(() => {});
    } else {
      copy(link, 'link');
    }
  }

  return (
    <section className="gift-tag py-6 pl-12 pr-6">
      <h2 className="text-lg font-bold">Invita a tu grupo</h2>
      <p className="mt-4 font-display text-5xl font-extrabold tracking-[0.18em] text-cranberry" aria-label={`Código ${code.split('').join(' ')}`}>
        {code}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button onClick={share} className="btn-pine">Compartir link</button>
        <button onClick={() => copy(code, 'código')} className="btn-ghost">Copiar código</button>
      </div>
      <p className="mt-2 h-5 text-sm text-pine" role="status">{copied && `Copiamos el ${copied}`}</p>
    </section>
  );
}

function ParticipantList({ data, isAdmin, onRemove }: { data: ExchangeData; isAdmin: boolean; onRemove: (id: string, name: string) => void }) {
  const { exchange, participants, revealed } = data;
  const drawn = exchange.status === 'drawn';
  return (
    <section>
      <h2 className="text-2xl font-bold">{participants.length} {participants.length === 1 ? 'persona' : 'personas'}</h2>
      <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-snow">
        {participants.map((p) => {
          const name = p.profiles?.display_name || 'Sin nombre';
          const status = drawn
            ? revealed.has(p.user_id) ? 'Ya vio quién le tocó' : 'Aún no abre su papelito'
            : p.has_wishlist ? 'Ya puso sus gustos' : 'Falta que ponga sus gustos';
          const done = drawn ? revealed.has(p.user_id) : p.has_wishlist;
          return (
            <li key={p.user_id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={name} url={p.profiles?.avatar_url} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {name}{p.user_id === exchange.admin_id && <span className="font-normal text-ink-soft"> (organiza)</span>}
                </p>
                <p className={`text-sm ${done ? 'text-pine' : 'text-ink-soft'}`}>{done ? '✓ ' : ''}{status}</p>
              </div>
              {isAdmin && !drawn && p.user_id !== exchange.admin_id && (
                <button onClick={() => onRemove(p.user_id, name)} className="text-sm font-semibold text-cranberry hover:underline">
                  Quitar
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ExchangeRoom() {
  const { id = '' } = useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const { data, error, reload } = useExchange(id);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <div><BackLink to="/">Mis intercambios</BackLink><ErrorNote>{error}</ErrorNote></div>;
  if (!data) return <Loading />;

  const { exchange, participants, assignment } = data;
  const isAdmin = exchange.admin_id === userId;
  const drawn = exchange.status === 'drawn';
  const me = participants.find((p) => p.user_id === userId);

  async function run(fn: () => Promise<unknown>) {
    setActionError('');
    setBusy(true);
    try {
      await fn();
      await reload();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function draw() {
    if (!confirm(`¿Hacer el sorteo con ${participants.length} personas? Después ya no se podrá unir nadie.`)) return;
    run(() => api(`/exchanges/${id}/draw`, { method: 'POST' }));
  }
  function remove(uid: string, name: string) {
    if (!confirm(`¿Quitar a ${name} del intercambio?`)) return;
    run(() => api(`/exchanges/${id}/participants/${uid}`, { method: 'DELETE' }));
  }
  function leave() {
    if (!confirm('¿Salirte de este intercambio?')) return;
    run(async () => {
      await api(`/exchanges/${id}/participants/${userId}`, { method: 'DELETE' });
      navigate('/');
    });
  }

  return (
    <div className="space-y-10">
      <div>
        <BackLink to="/">Mis intercambios</BackLink>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{exchange.name}</h1>
        <dl className="mt-4 space-y-1 text-[17px]">
          <div><dt className="sr-only">Presupuesto</dt><dd className="font-semibold text-cranberry">{priceRange(exchange.min_price, exchange.max_price)}</dd></div>
          <div><dt className="sr-only">Fecha</dt><dd className="first-letter:uppercase">{eventDate(exchange.event_at) ?? 'Fecha por definir'}</dd></div>
          {exchange.location && <div><dt className="sr-only">Lugar</dt><dd className="text-ink-soft">{exchange.location}</dd></div>}
        </dl>
        {isAdmin && <Link to={`/i/${id}/editar`} className="btn-link mt-4 inline-block text-[15px]">Editar datos</Link>}
      </div>

      <ErrorNote>{actionError}</ErrorNote>

      {drawn && assignment && (
        assignment.revealed_at ? (
          <section className="gift-tag py-6 pl-12 pr-6">
            <h2 className="text-lg font-bold">Le regalas a</h2>
            <p className="mt-2 font-display text-4xl font-extrabold text-cranberry">{assignment.display_name}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={`/i/${id}/revelar`} className="btn-pine">Ver sus gustos</Link>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-pine px-6 py-8 text-white">
            <h2 className="font-display text-3xl font-extrabold text-white">Ya se hizo el sorteo</h2>
            <p className="mt-2 text-white/80">Tu papelito te espera dentro de la esfera.</p>
            <Link to={`/i/${id}/revelar`} className="btn mt-6 bg-white text-pine hover:bg-frost">Sacar mi papelito</Link>
          </section>
        )
      )}

      {drawn && (
        isAdmin && !exchange.event_at
          ? <DatePrompt exchange={exchange} onSaved={reload} />
          : <CalendarButtons exchange={exchange} />
      )}

      {!drawn && (
        <>
          <InviteTag code={exchange.code} />
          {me && !me.has_wishlist && (
            <section className="rounded-2xl border-2 border-dashed border-foil/60 px-5 py-5">
              <p className="font-semibold">Todavía no pones tus gustos.</p>
              <p className="text-ink-soft">Ayudan a que quien te toque sepa qué regalarte.</p>
              <Link to={`/i/${id}/gustos`} className="btn-primary mt-4">Poner mis gustos</Link>
            </section>
          )}
        </>
      )}

      <ParticipantList data={data} isAdmin={isAdmin} onRemove={remove} />

      <div className="flex flex-col gap-3">
        {me?.has_wishlist && <Link to={`/i/${id}/gustos`} className="btn-ghost">Editar mis gustos</Link>}
        {isAdmin && !drawn && (
          <>
            <button onClick={draw} className="btn-primary" disabled={busy || participants.length < 3}>
              {busy ? 'Sorteando…' : 'Hacer el sorteo'}
            </button>
            {participants.length < 3 && <p className="text-sm text-ink-soft">Se necesitan al menos 3 personas para sortear.</p>}
            {participants.length >= 3 && participants.some((p) => !p.has_wishlist) && (
              <p className="text-sm text-ink-soft">
                {participants.filter((p) => !p.has_wishlist).map((p) => firstName(p.profiles?.display_name ?? '')).join(', ')} aún no ponen sus gustos. Puedes sortear igual.
              </p>
            )}
          </>
        )}
        {!isAdmin && !drawn && (
          <button onClick={leave} className="mt-4 self-start text-[15px] font-semibold text-ink-soft hover:text-cranberry" disabled={busy}>
            Salirme del intercambio
          </button>
        )}
      </div>
    </div>
  );
}

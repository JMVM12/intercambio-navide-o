import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { eventDate, firstName, nameList, priceRange } from '../lib/format';
import { copyText, shareOrCopy } from '../lib/share';
import { useExchange, type ExchangeData } from '../lib/useExchange';
import type { Participant } from '../lib/types';
import { Avatar, BackLink, ConfirmSheet, ErrorNote, Loading } from '../components/ui';
import { CalendarButtons } from '../components/CalendarButtons';
import { DatePrompt } from '../components/DatePrompt';

const nameOf = (p: Participant) => p.profiles?.display_name?.trim() || 'Sin nombre';

/** Nombres repetidos: "Ana", "Ana (2)". */
function labelNames(participants: Participant[]): Map<string, string> {
  const seen = new Map<string, number>();
  const total = new Map<string, number>();
  participants.forEach((p) => total.set(nameOf(p).toLowerCase(), (total.get(nameOf(p).toLowerCase()) ?? 0) + 1));
  return new Map(participants.map((p) => {
    const key = nameOf(p).toLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return [p.user_id, (total.get(key) ?? 0) > 1 && n > 1 ? `${nameOf(p)} (${n})` : nameOf(p)];
  }));
}

/** Mensaje breve que se queda visible 2.5 s (copiado, compartido, error). */
function useFlash(): [string, (m: string) => void] {
  const [msg, setMsg] = useState('');
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return [msg, (m: string) => {
    window.clearTimeout(t.current);
    setMsg(m);
    t.current = window.setTimeout(() => setMsg(''), 2500);
  }];
}

/** La acción principal: al alcance del pulgar en el celular mientras no se ve su lugar. */
function MainAction({ children }: { children: ReactNode }) {
  return (
    <div
      className="sticky bottom-0 z-10 -mx-5 bg-gradient-to-t from-frost from-70% to-frost/0 px-5 pt-6 sm:static sm:mx-0 sm:bg-none sm:px-0 sm:pt-0"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      {children}
    </div>
  );
}

function InviteCard({ data, primary }: { data: ExchangeData; primary: boolean }) {
  const { exchange } = data;
  const link = `${window.location.origin}/unirse/${exchange.code}`;
  const [flash, setFlash] = useFlash();
  const date = eventDate(exchange.event_at);
  const text = `¡Únete a mi intercambio "${exchange.name}"! 🎁 Regalo de ${priceRange(exchange.min_price, exchange.max_price).toLowerCase()}${date ? `, ${date}` : ''}. Código: ${exchange.code}`;

  async function share() {
    const r = await shareOrCopy(text, link);
    if (r === 'copied') setFlash('Copiamos la invitación. Pégala en tu grupo.');
    if (r === 'failed') setFlash('No se pudo copiar. Mantén presionado el código para copiarlo.');
  }
  async function copyCode() {
    setFlash((await copyText(exchange.code)) ? 'Copiamos el código' : 'No se pudo copiar. Mantén presionado el código.');
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="invite-title">
      <h2 id="invite-title" className="label font-sans">Código para invitar</h2>
      <p className="mt-1 select-all font-sans text-4xl font-bold tracking-[0.18em] text-cranberry">
        <span aria-hidden>{exchange.code}</span>
        <span className="sr-only">{exchange.code.split('').join(' ')}</span>
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button onClick={share} className={primary ? 'btn-primary' : 'btn-pine'}>Compartir invitación</button>
        <button onClick={copyCode} className="btn-ghost">Copiar código</button>
      </div>
      <p className="mt-2 min-h-6 text-sm font-semibold text-pine" role="status">{flash}</p>
    </section>
  );
}

function ParticipantList({ data, names, userId, isAdmin, onRemove }: {
  data: ExchangeData; names: Map<string, string>; userId: string | null; isAdmin: boolean;
  onRemove: (id: string, name: string) => void;
}) {
  const { exchange, participants, revealed } = data;
  const drawn = exchange.status === 'drawn';
  const [flash, setFlash] = useFlash();
  const pending = participants.filter((p) => (drawn ? !revealed.has(p.user_id) : !p.has_wishlist) && p.user_id !== userId);

  async function remind() {
    const who = nameList(pending.map((p) => firstName(names.get(p.user_id) ?? '')));
    const text = drawn
      ? `Recordatorio de "${exchange.name}": ${who}, falta que vean a quién le regalan 🎁`
      : `Recordatorio de "${exchange.name}": ${who}, falta que pongan sus gustos 🎁`;
    const r = await shareOrCopy(text, `${window.location.origin}/i/${exchange.id}`);
    if (r === 'copied') setFlash('Copiamos el recordatorio. Pégalo en tu grupo.');
    if (r === 'failed') setFlash('No se pudo copiar el recordatorio.');
  }

  return (
    <section aria-labelledby="people-title">
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <h2 id="people-title" className="text-2xl">
          {participants.length} {participants.length === 1 ? 'persona' : 'personas'}
        </h2>
        {isAdmin && pending.length > 0 && (
          <button onClick={remind} className="btn-text -mr-1 px-1">Recordarles</button>
        )}
      </div>
      <p className="min-h-0 text-sm font-semibold text-pine empty:hidden" role="status">{flash}</p>
      <ul className="card mt-3 divide-y-2 divide-line overflow-hidden">
        {participants.map((p) => {
          const name = names.get(p.user_id) ?? nameOf(p);
          const done = drawn ? revealed.has(p.user_id) : p.has_wishlist;
          const status = drawn
            ? done ? 'Ya vio quién le tocó' : 'Aún no ve a quién le regala'
            : done ? 'Ya puso sus gustos' : 'Falta que ponga sus gustos';
          const isMe = p.user_id === userId;
          return (
            <li key={p.user_id} className="flex items-start gap-3 px-4 py-3">
              <Avatar name={name} url={p.profiles?.avatar_url} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold [overflow-wrap:anywhere]">
                  {name}
                  {(isMe || p.user_id === exchange.admin_id) && (
                    <span className="font-normal text-ink-soft">
                      {' '}({isMe && p.user_id === exchange.admin_id ? 'tú, organizas' : isMe ? 'tú' : 'organiza'})
                    </span>
                  )}
                </p>
                <p className={`text-sm ${done ? 'text-pine' : 'text-ink-soft'}`}>
                  {done && <span aria-hidden>✓ </span>}{status}
                </p>
              </div>
              {isAdmin && !drawn && !isMe && (
                <button onClick={() => onRemove(p.user_id, name)} className="btn-text-danger shrink-0 px-2" aria-label={`Quitar a ${name}`}>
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

/** Tu amigo secreto, tapado hasta que lo tocas (por si prestas el celular). */
function MatchCard({ id, name, avatar }: { id: string; name: string; avatar: string | null }) {
  const [shown, setShown] = useState(false);
  const nameRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (shown) nameRef.current?.focus(); }, [shown]);

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="match-title">
      <h2 id="match-title" className="label font-sans">Le regalas a</h2>
      {shown ? (
        <div className="animate-rise">
          <div className="mt-2 flex items-center gap-3">
            <Avatar name={name} url={avatar} size={48} />
            <p ref={nameRef} tabIndex={-1} className="min-w-0 font-display text-4xl font-bold text-cranberry outline-none [overflow-wrap:anywhere]">{name}</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to={`/i/${id}/revelar`} className="btn-primary">Ver sus gustos</Link>
            <button onClick={() => setShown(false)} className="btn-text-quiet">Ocultar</button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShown(true)}
          className="mt-3 flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-edge bg-frost px-4 font-bold text-pine transition-transform duration-100 ease-out active:translate-y-1 [@media(hover:hover)]:hover:bg-pine-soft"
        >
          <span aria-hidden className="text-xl">🎁</span> Toca para ver a quién le regalas
        </button>
      )}
    </section>
  );
}

type Pending = { kind: 'draw' } | { kind: 'remove'; uid: string; name: string } | { kind: 'leave' } | null;

export function ExchangeRoom() {
  const { id = '' } = useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const { data, error, reload } = useExchange(id);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending>(null);

  if (error) return <div><BackLink to="/">Mis intercambios</BackLink><ErrorNote onRetry={reload}>{error}</ErrorNote></div>;
  if (!data) return <Loading />;

  const { exchange, participants, assignment } = data;
  const isAdmin = exchange.admin_id === userId;
  const drawn = exchange.status === 'drawn';
  const me = participants.find((p) => p.user_id === userId);
  const names = labelNames(participants);
  const missingGustos = participants.filter((p) => !p.has_wishlist);
  const dupNames = [...new Set(participants.map(nameOf).filter((n, i, a) => a.findIndex((x) => x.toLowerCase() === n.toLowerCase()) !== i))];
  const canDraw = isAdmin && !drawn && participants.length >= 3;
  const needsGustos = !drawn && me && !me.has_wishlist;

  async function run(fn: () => Promise<unknown>) {
    setActionError('');
    setBusy(true);
    try {
      await fn();
      setPending(null);
      await reload();
    } catch (err) {
      setPending(null);
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function confirmPending() {
    if (!pending) return;
    if (pending.kind === 'draw') run(() => api(`/exchanges/${id}/draw`, { method: 'POST' }));
    if (pending.kind === 'remove') run(() => api(`/exchanges/${id}/participants/${pending.uid}`, { method: 'DELETE' }));
    if (pending.kind === 'leave') {
      run(async () => {
        await api(`/exchanges/${id}/participants/${userId}`, { method: 'DELETE' });
        navigate('/');
      });
    }
  }

  const date = eventDate(exchange.event_at);

  return (
    <div className="space-y-8">
      <div>
        <BackLink to="/">Mis intercambios</BackLink>
        <h1 className="break-words text-4xl [overflow-wrap:anywhere] sm:text-5xl">{exchange.name}</h1>
        <dl className="mt-3 space-y-0.5">
          <div><dt className="sr-only">Presupuesto</dt><dd className="font-semibold text-cranberry">{priceRange(exchange.min_price, exchange.max_price)}</dd></div>
          <div><dt className="sr-only">Fecha</dt><dd className="first-letter:uppercase">{date ?? 'Fecha por definir'}</dd></div>
          {exchange.location && <div><dt className="sr-only">Lugar</dt><dd className="text-ink-soft [overflow-wrap:anywhere]">{exchange.location}</dd></div>}
        </dl>
        {isAdmin && <Link to={`/i/${id}/editar`} className="btn-text -ml-1 mt-1 px-1">Editar datos</Link>}
      </div>

      <ErrorNote>{actionError}</ErrorNote>

      {/* Después del sorteo: tu amigo secreto primero. */}
      {drawn && assignment && !assignment.revealed_at && (
        <section className="card-turn p-5 sm:p-6" aria-labelledby="turn-title">
          <h2 id="turn-title" className="text-3xl">Tu amigo secreto te espera</h2>
          <div className="mt-5">
            <Link to={`/i/${id}/revelar`} className="btn-primary w-full sm:w-auto">Descubrir quién es</Link>
          </div>
        </section>
      )}
      {drawn && assignment?.revealed_at && (
        <MatchCard id={id} name={assignment.display_name} avatar={assignment.avatar_url} />
      )}

      {drawn && (
        isAdmin && !exchange.event_at
          ? <DatePrompt exchange={exchange} onSaved={reload} />
          : <CalendarButtons exchange={exchange} />
      )}

      {/* Antes del sorteo */}
      {needsGustos && (
        <section className="card-turn p-5 sm:p-6" aria-labelledby="gustos-title">
          <h2 id="gustos-title" className="text-2xl">Te faltan tus gustos</h2>
          <Link to={`/i/${id}/gustos`} className="btn-primary mt-4 w-full sm:w-auto">Poner mis gustos</Link>
        </section>
      )}
      {!drawn && <InviteCard data={data} primary={!needsGustos && !canDraw && isAdmin} />}

      <ParticipantList
        data={data} names={names} userId={userId} isAdmin={isAdmin}
        onRemove={(uid, name) => setPending({ kind: 'remove', uid, name })}
      />

      {me?.has_wishlist && (
        <Link to={`/i/${id}/gustos`} className="btn-ghost w-full">Editar mis gustos</Link>
      )}

      {isAdmin && !drawn && (
        participants.length < 3
          ? <p className="text-sm text-ink-soft">Para sortear se necesitan al menos 3 personas.</p>
          : (
            <MainAction>
              <button onClick={() => setPending({ kind: 'draw' })} className="btn-primary w-full" disabled={busy}>
                Hacer el sorteo
              </button>
            </MainAction>
          )
      )}

      {!isAdmin && !drawn && (
        <button onClick={() => setPending({ kind: 'leave' })} className="btn-text-quiet -ml-1 px-1" disabled={busy}>
          Salirme del intercambio
        </button>
      )}

      <ConfirmSheet
        open={pending?.kind === 'draw'}
        title={`¿Sortear entre ${participants.length} personas?`}
        confirmLabel={busy ? 'Sorteando…' : 'Hacer el sorteo'}
        danger busy={busy}
        onConfirm={confirmPending}
        onClose={() => !busy && setPending(null)}
      >
        <p>No se puede deshacer y ya no se podrá unir nadie.</p>
        {missingGustos.length > 0 && (
          <p>{nameList(missingGustos.map((p) => firstName(names.get(p.user_id) ?? '')))} aún no {missingGustos.length === 1 ? 'pone sus' : 'ponen sus'} gustos; los pueden poner después.</p>
        )}
        {dupNames.length > 0 && <p>Hay nombres repetidos ({nameList(dupNames)}). Avísenles quién es quién.</p>}
        <p className="font-semibold text-pine">Ni tú vas a ver las parejas.</p>
      </ConfirmSheet>
      <ConfirmSheet
        open={pending?.kind === 'remove'}
        title={pending?.kind === 'remove' ? `¿Quitar a ${pending.name}?` : ''}
        confirmLabel={busy ? 'Quitando…' : 'Quitar del intercambio'}
        cancelLabel="Cancelar"
        danger busy={busy}
        onConfirm={confirmPending}
        onClose={() => !busy && setPending(null)}
      >
        <p>Podrá volver a unirse con el código mientras no se haga el sorteo.</p>
      </ConfirmSheet>
      <ConfirmSheet
        open={pending?.kind === 'leave'}
        title="¿Salirte del intercambio?"
        confirmLabel={busy ? 'Saliendo…' : 'Salirme'}
        cancelLabel="Quedarme"
        danger busy={busy}
        onConfirm={confirmPending}
        onClose={() => !busy && setPending(null)}
      >
        <p>Puedes volver a unirte con el código mientras no se haga el sorteo.</p>
      </ConfirmSheet>
    </div>
  );
}

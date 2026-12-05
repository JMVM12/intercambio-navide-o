import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Exchange } from '../lib/types';
import { BackLink, ErrorNote, Field, Loading } from '../components/ui';

export function JoinExchange() {
  const { code: codeParam } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(codeParam ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(Boolean(codeParam));
  const tried = useRef(false);

  async function join(value: string) {
    setError('');
    setBusy(true);
    try {
      const ex = await api<Exchange>('/exchanges/join', { method: 'POST', body: JSON.stringify({ code: value }) });
      navigate(`/i/${ex.id}`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  // Si llegó por link, se une solo.
  useEffect(() => {
    if (codeParam && !tried.current) {
      tried.current = true;
      join(codeParam);
    }
  }, [codeParam]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (code.replace(/\s/g, '').length !== 6) return setError('El código tiene 6 letras y números.');
    join(code);
  }

  if (busy && codeParam && !error) return <Loading label="Entrando al intercambio…" />;

  return (
    <div>
      <BackLink to="/">Mis intercambios</BackLink>
      <h1 className="mb-2 text-4xl font-extrabold">Unirme a un intercambio</h1>
      <p className="mb-8 text-ink-soft">Escribe el código que te compartió quien organiza.</p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Código" name="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={8} placeholder="ABC234"
          className="input text-center font-display text-3xl font-bold tracking-[0.3em]" />
        <ErrorNote>{error}</ErrorNote>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Entrando…' : 'Unirme'}</button>
      </form>
    </div>
  );
}

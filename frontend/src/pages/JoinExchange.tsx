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
    if (code.replace(/\s/g, '').length !== 6) return setError('El código tiene 6 letras y números. Revísalo en el mensaje que te mandaron.');
    join(code);
  }

  if (busy && codeParam && !error) return <Loading label="Entrando al intercambio…" />;

  return (
    <div>
      <BackLink to="/">Mis intercambios</BackLink>
      <h1 className="mb-8 text-4xl">Unirme a un intercambio</h1>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Código" name="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={8} placeholder="Ej. ABC234" hint="Te lo pasa quien organiza el intercambio." invalid={Boolean(error)}
          className="input text-center text-2xl font-semibold tracking-[0.2em] placeholder:text-base placeholder:font-medium placeholder:tracking-normal" />
        <ErrorNote>{error}</ErrorNote>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Entrando…' : 'Unirme'}</button>
      </form>
    </div>
  );
}

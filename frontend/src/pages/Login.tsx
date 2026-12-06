import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { isConfigured, supabase } from '../lib/supabase';
import { ErrorNote, Field } from '../components/ui';
import { GiftOpening } from '../components/GiftOpening';

function safeReturn(v: string | null): string {
  return v && v.startsWith('/') && !v.startsWith('//') ? v : '/';
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Login() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  const back = safeReturn(params.get('volver'));
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // En desarrollo, ?vista=1 deja ver esta pantalla aunque ya hayas entrado.
  if (session && !(import.meta.env.DEV && params.get('vista'))) return <Navigate to={back} replace />;

  const redirectTo = `${window.location.origin}${back}`;

  async function google() {
    setError('');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) setError('No se pudo abrir Google. Intenta de nuevo.');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError('Correo o contraseña incorrectos.');
    } else {
      if (password.length < 8) {
        setBusy(false);
        return setError('La contraseña necesita al menos 8 caracteres.');
      }
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: redirectTo },
      });
      if (error) setError(error.message.includes('registered') ? 'Ese correo ya tiene cuenta. Entra con él.' : 'No pudimos crear tu cuenta. Revisa los datos.');
      else if (!data.session) setNotice(`Te mandamos un correo a ${email}. Ábrelo para confirmar tu cuenta y volver aquí.`);
    }
    setBusy(false);
  }

  return (
    <div className="min-h-dvh bg-frost lg:grid lg:grid-cols-2">
      {/* El regalo: arriba en el celular, la mitad izquierda en la compu. */}
      <section
        className="relative flex flex-col items-center justify-center overflow-hidden bg-pine px-6 pb-10 text-center lg:sticky lg:top-0 lg:h-dvh lg:pb-16"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 5rem)' }}
      >
        <Snow />
        <GiftOpening className="relative w-44 sm:w-56 lg:w-80" />
        <h1 className="animate-pop relative mt-8 text-5xl text-white [animation-delay:1.5s] lg:text-7xl">Intercambio Navideño</h1>
      </section>

      <main className="shell flex max-w-md flex-col py-10 lg:justify-center lg:py-16">
        <h2 className="text-4xl">{mode === 'signin' ? '¡Qué gusto verte!' : 'Crea tu cuenta'}</h2>
        <div className="mt-8">
        {!isConfigured && (
          <div className="mb-6"><ErrorNote>
            Falta conectar la app con Supabase. Copia <code>frontend/.env.example</code> a <code>.env</code> y llena tus llaves.
          </ErrorNote></div>
        )}
        <button type="button" onClick={google} className="btn-ghost w-full" disabled={!isConfigured}>
          <GoogleIcon /> Continuar con Google
        </button>

        <div className="my-7 flex items-center gap-3 text-sm text-ink-soft">
          <span className="h-px flex-1 bg-line" /> o con tu correo <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <Field label="Tu nombre" name="name" autoComplete="name" value={name}
              onChange={(e) => setName(e.target.value)} required placeholder="Como te conocen en el grupo" />
          )}
          <Field label="Correo" name="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
          <Field label="Contraseña" name="password" type="password" value={password}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            onChange={(e) => setPassword(e.target.value)} required
            hint={mode === 'signup' ? 'Mínimo 8 caracteres.' : undefined} />
          <ErrorNote>{error}</ErrorNote>
          {notice && <p role="status" className="rounded-2xl bg-pine-soft px-4 py-3 text-sm text-pine">{notice}</p>}
          <button className="btn-primary w-full" disabled={busy || !isConfigured}>
            {busy ? 'Un momento…' : mode === 'signin' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-soft">
          {mode === 'signin' ? '¿Primera vez aquí? ' : '¿Ya tienes cuenta? '}
          <button type="button" className="btn-text text-cranberry" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); }}>
            {mode === 'signin' ? 'Crea tu cuenta' : 'Entra'}
          </button>
        </p>
        </div>
        <footer className="mt-10 flex flex-wrap gap-x-5 text-sm" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <Link to="/privacidad" className="btn-text-quiet font-medium">Aviso de privacidad</Link>
          <Link to="/terminos" className="btn-text-quiet font-medium">Condiciones de uso</Link>
        </footer>
      </main>
    </div>
  );
}

/** Copos quietos de fondo, para que el verde no se vea plano. */
function Snow() {
  const dots = [[8, 14, 3], [22, 70, 2], [35, 30, 2.5], [52, 82, 2], [66, 18, 3], [80, 60, 2], [90, 26, 2.5], [14, 88, 2], [74, 90, 3], [46, 8, 2]];
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      {dots.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r / 6} fill="#FFFFFF" opacity="0.18" />)}
    </svg>
  );
}

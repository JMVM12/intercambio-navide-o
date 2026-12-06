import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { GiftMark } from './GiftMark';
import { DevDataToggle } from '../dev/DevDataToggle';

function Wordmark() {
  return (
    <Link to="/" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 font-display text-2xl font-bold text-pine">
      <GiftMark />
      Intercambio
    </Link>
  );
}

export function Layout() {
  const { session } = useAuth();
  const navigate = useNavigate();

  const location = useLocation();
  async function signOut() {
    await supabase.auth.signOut();
    navigate('/entrar');
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div aria-hidden className="h-1 bg-pine" style={{ marginTop: 'env(safe-area-inset-top)' }} />
      <header className="shell py-3">
        <Wordmark />
      </header>
      <main className="shell flex-1 pb-16 pt-2">
        {/* Cada pantalla entra con un pequeño deslizamiento. */}
        <div key={location.pathname} className="animate-page"><Outlet /></div>
      </main>
      <footer className="shell flex flex-wrap items-center gap-x-5 border-t border-line pt-2 text-sm" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <Link to="/privacidad" className="btn-text-quiet font-medium">Aviso de privacidad</Link>
        <Link to="/terminos" className="btn-text-quiet font-medium">Condiciones de uso</Link>
        {session && (
          <button onClick={signOut} className="btn-text-quiet font-medium sm:ml-auto">Cerrar sesión</button>
        )}
      </footer>
      {import.meta.env.DEV && <DevDataToggle />}
    </div>
  );
}

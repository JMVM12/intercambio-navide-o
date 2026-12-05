import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold text-pine">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <rect x="5" y="12" width="22" height="16" rx="2" fill="#9E1B32" />
        <rect x="3" y="8" width="26" height="6" rx="1.5" fill="#16432F" />
        <rect x="14" y="8" width="4" height="20" fill="#B8892B" />
        <path d="M16 8c-3-6-9-4-6 0M16 8c3-6 9-4 6 0" fill="none" stroke="#B8892B" strokeWidth="2" />
      </svg>
      Intercambio
    </Link>
  );
}

export function Layout() {
  const { session } = useAuth();
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    navigate('/entrar');
  }

  return (
    <div className="min-h-dvh">
      {/* Guirnalda: una franja de pino con puntitos dorados */}
      <div aria-hidden className="h-2 bg-pine bg-[radial-gradient(circle,#B8892B_1.5px,transparent_2px)] bg-[length:18px_8px]" />
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
        <Wordmark />
        {session && (
          <button onClick={signOut} className="text-[15px] font-semibold text-ink-soft hover:text-cranberry">
            Cerrar sesión
          </button>
        )}
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-2">
        <Outlet />
      </main>
      <footer className="mx-auto flex max-w-2xl gap-5 px-5 pb-10 text-sm text-ink-soft">
        <Link to="/privacidad" className="hover:text-cranberry">Aviso de privacidad</Link>
        <Link to="/terminos" className="hover:text-cranberry">Condiciones de uso</Link>
      </footer>
    </div>
  );
}

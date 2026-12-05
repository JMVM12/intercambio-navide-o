import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Loading } from '../components/ui';

/** Si no hay sesión, manda al login y recuerda a dónde quería ir (ej. un link de invitación). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!session) {
    const from = location.pathname + location.search;
    return <Navigate to={`/entrar?volver=${encodeURIComponent(from)}`} replace />;
  }
  return <>{children}</>;
}

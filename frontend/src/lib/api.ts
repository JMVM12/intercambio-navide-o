import { supabase } from './supabase';

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(await authHeader()),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'No pudimos conectar con el servidor. Revisa tu internet e intenta de nuevo.');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.message ?? 'Algo salió mal, intenta de nuevo');
  }
  return res;
}

/** Llama al backend con la sesión actual. Devuelve el JSON (o undefined en 204). */
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await request(path, init);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path)).blob();
}

/** El plan gratis de Render se duerme; esto lo despierta mientras el usuario navega. */
export function wakeBackend() {
  fetch(`${API_URL}/api/health`).catch(() => {});
}

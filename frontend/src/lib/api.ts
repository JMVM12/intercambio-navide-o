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
    throw new ApiError(res.status, friendly(res.status, body?.message));
  }
  return res;
}

/** Traduce los mensajes del servidor al lenguaje de la app y dice qué hacer. */
function friendly(status: number, message: string | undefined): string {
  if (status === 401) return 'Tu sesión expiró. Vuelve a entrar para continuar.';
  if (status >= 500 || !message || /json|ruta/i.test(message)) {
    return 'Algo salió mal de nuestro lado. Intenta de nuevo en un momento.';
  }
  return message.replace(/\bel admin\b/gi, 'quien organiza').replace(/\badmin\b/gi, 'quien organiza');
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

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { createApp } from './app.js';
import { supabaseRepo } from './supabaseRepo.js';

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  return v;
}

const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const app = createApp({
  repo: supabaseRepo(db),
  verifyToken: async (token) => {
    const { data, error } = await db.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API escuchando en el puerto ${port}`));

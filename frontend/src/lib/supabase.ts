import { createClient } from '@supabase/supabase-js';
import { withDevData } from '../dev/devData';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && anonKey);

// Si faltan las variables, se crea un cliente "vacío" para que la demo siga funcionando.
const client = createClient(url || 'http://localhost:54321', anonKey || 'missing-key');
// En desarrollo se pueden cargar datos de prueba extremos (?datos=peor). En producción es el cliente tal cual.
export const supabase = import.meta.env.DEV ? withDevData(client) : client;

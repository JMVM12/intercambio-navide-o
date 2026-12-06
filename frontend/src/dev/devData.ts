/**
 * Solo en desarrollo: datos de prueba extremos para revisar el diseño sin tocar Supabase.
 * Se activa con ?datos=peor|vacio|uno|muchos (se recuerda en la pestaña). Nunca llega a producción:
 * supabase.ts solo lo usa cuando import.meta.env.DEV es verdadero.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Exchange, Participant, Wishlist } from '../lib/types';

export type DevMode = 'reales' | 'peor' | 'vacio' | 'uno' | 'muchos';
const KEY = 'dev-datos';

export function devMode(): DevMode {
  const fromUrl = new URLSearchParams(window.location.search).get('datos');
  if (fromUrl) sessionStorage.setItem(KEY, fromUrl);
  const m = (fromUrl ?? sessionStorage.getItem(KEY) ?? 'reales') as DevMode;
  return ['peor', 'vacio', 'uno', 'muchos'].includes(m) ? m : 'reales';
}

const NOW = '2026-12-05T18:00:00Z';
const OTHER = '00000000-0000-4000-8000-0000000000aa';
const BROKEN_IMG = 'https://avatar.invalid/sin-foto.png';

// Nombres reales de México y alrededores, del más corto al más largo que sí existe.
const NAMES = [
  'María Guadalupe Fernández de la Torre Villaseñor',
  'Jo',
  '🎅 Tío Beto',
  'Ana',
  'Ana',
  '',
  'Nguyễn Thị Minh Khai',
  'josé.ángel.hernández.villaseñor@universidad-autonoma.example.com',
  'Ximena 💖✨',
  'Juan Carlos Montgomery Rodríguez III',
  'Lupita',
  'Fernando',
];

const LONG_WISHLIST: Wishlist = {
  likes:
    'Café de especialidad (de Chiapas o Veracruz, molido para prensa francesa), plantas de interior que aguanten poca luz, libros de misterio de Agatha Christie y de Fernanda Melchor, todo lo de Studio Ghibli 🌿☕📚, tazas grandes de cerámica, calcetines chistosos, velas aromáticas de vainilla o canela, juegos de mesa para dos personas (ya tengo Catan y Carcassonne), cuadernos de hojas punteadas, plumas de gel negras de 0.5, chocolates amargos, y cualquier cosa de esta lista: https://www.amazon.com.mx/hz/wishlist/ls/3J8K2LQ9XW1RT?ref_=wl_share&viewType=grid',
  dislikes:
    'Nada de perfumes ni cremas (soy alérgica a casi todas las fragancias), ni ropa de talla única, ni figuritas de adorno porque ya no tengo dónde ponerlas. Tampoco tarjetas de regalo, prefiero algo pensado 🙏',
  size_shirt: 'M en playera, L si es sudadera con gorro oversize',
  size_pants: '30x32',
  size_shoes_socks: '25.5 MX',
  size_other:
    'Anillo del 7, guantes talla S, mi cuarto es pequeño así que nada muy grande por favor',
  notes:
    'Soy vegetariana 🌱. Si me regalas algo de comer, que no tenga gelatina. Llego tarde al intercambio porque salgo de trabajar a las 8, guárdenme pastel.',
};

function exchange(id: string, me: string, over: Partial<Exchange>): Exchange {
  return {
    id, name: 'Intercambio', code: 'ABC234', admin_id: me, min_price: 300, max_price: 500, currency: 'MXN',
    event_at: '2026-12-24T02:00:00Z', location: null, status: 'open', drawn_at: null, created_at: NOW, ...over,
  };
}

function exchanges(mode: DevMode, me: string): Exchange[] {
  if (mode === 'vacio') return [];
  if (mode === 'uno') return [exchange('dev-uno', me, { name: 'Primos', min_price: null, max_price: 200, event_at: null })];
  return [
    exchange('dev-abierto', me, {
      name: 'Intercambio navideño de la familia Hernández Villaseñor y amigos de la prepa', // 80, el máximo
      min_price: null, max_price: 1500,
      location: 'Salón de eventos Los Arcos, Av. Insurgentes Sur, colonia Del Valle, Benito Juárez, Ciudad de México, frente al parque',
    }),
    exchange('dev-sorteado', me, { name: '🎄 Posada Oficina ✨ Contabilidad y Finanzas 🎁', admin_id: OTHER, status: 'drawn', drawn_at: NOW, min_price: 99999, max_price: 100000 }),
    exchange('dev-visto', me, { name: 'Amigos', admin_id: OTHER, status: 'drawn', drawn_at: NOW, event_at: null }),
    exchange('dev-sin-gustos', me, { name: 'Trabajo', admin_id: OTHER }),
  ];
}

function participants(mode: DevMode, me: string, exchangeId: string): Participant[] {
  const mine: Participant = { user_id: me, has_wishlist: exchangeId !== 'dev-sin-gustos', joined_at: NOW, profiles: { display_name: 'Aleksandra Wiśniewska-Kowalczyk', avatar_url: null } };
  if (mode === 'vacio' || mode === 'uno') return [mine];
  const count = mode === 'muchos' ? 200 : NAMES.length;
  const others = Array.from({ length: count }, (_, i): Participant => ({
    user_id: i === 0 ? OTHER : `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    has_wishlist: i % 3 !== 0,
    joined_at: NOW,
    profiles: { display_name: NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${i}` : ''), avatar_url: i % 4 === 1 ? BROKEN_IMG : null },
  }));
  return [mine, ...others];
}

type Result = { data: unknown; error: null; count?: number };

function resolveFrom(mode: DevMode, me: string, table: string, eqs: Record<string, unknown>, single: boolean): Result {
  const ok = (data: unknown): Result => ({ data, error: null });
  const list = exchanges(mode, me);
  if (table === 'exchanges') {
    if (eqs.id) return ok(list.find((e) => e.id === eqs.id) ?? exchange(String(eqs.id), me, { name: 'Intercambio de prueba' }));
    return ok(list.map((e) => ({ ...e, participants: [{ count: participants(mode, me, e.id).length }] })));
  }
  if (table === 'participants') {
    if (eqs.exchange_id) return ok(participants(mode, me, String(eqs.exchange_id)));
    return ok(list.map((e) => ({ exchange_id: e.id, has_wishlist: e.id !== 'dev-sin-gustos' })));
  }
  if (table === 'wishlists') return ok(single ? (mode === 'peor' ? LONG_WISHLIST : null) : []);
  return ok(single ? null : []);
}

function resolveRpc(mode: DevMode, fn: string, args: Record<string, unknown>): Result {
  const ok = (data: unknown): Result => ({ data, error: null });
  const ex = String(args.p_exchange ?? '');
  if (fn === 'my_assignment') {
    if (!ex.startsWith('dev-sorteado') && !ex.startsWith('dev-visto')) return ok([]);
    return ok([{ receiver_id: OTHER, display_name: NAMES[0], avatar_url: BROKEN_IMG, revealed_at: ex === 'dev-visto' ? NOW : null }]);
  }
  if (fn === 'my_receiver_wishlist') return ok(mode === 'peor' || mode === 'muchos' ? [LONG_WISHLIST] : []);
  if (fn === 'exchange_reveal_status') return ok([]);
  return ok(null);
}

/** Envuelve el cliente: las lecturas (from/rpc) devuelven los datos de prueba; la sesión sigue siendo la real. */
export function withDevData(client: SupabaseClient): SupabaseClient {
  const mode = devMode();
  if (mode === 'reales') return client;
  const me = async () => (await client.auth.getSession()).data.session?.user.id ?? 'yo';

  function builder(table: string) {
    const eqs: Record<string, unknown> = {};
    let single = false;
    const b: Record<string, unknown> = {
      select: () => b, order: () => b, limit: () => b, in: () => b,
      eq: (col: string, val: unknown) => { eqs[col] = val; return b; },
      maybeSingle: () => { single = true; return b; },
      single: () => { single = true; return b; },
      then: (res: (r: Result) => unknown, rej?: (e: unknown) => unknown) =>
        me().then((id) => resolveFrom(mode, id, table, eqs, single)).then(res, rej),
    };
    return b;
  }

  return new Proxy(client, {
    get(target, prop, receiver) {
      if (prop === 'from') return (table: string) => builder(table);
      if (prop === 'rpc') return (fn: string, args: Record<string, unknown> = {}) => Promise.resolve(resolveRpc(mode, fn, args));
      return Reflect.get(target, prop, receiver);
    },
  });
}

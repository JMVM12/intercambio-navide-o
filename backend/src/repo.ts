import type { Pair } from './draw.js';

export type ExchangeStatus = 'open' | 'drawn';

export interface Exchange {
  id: string;
  name: string;
  code: string;
  admin_id: string;
  min_price: number | null;
  max_price: number;
  currency: string;
  event_at: string | null;
  location: string | null;
  status: ExchangeStatus;
  drawn_at: string | null;
  created_at: string;
}

export interface NewExchange {
  name: string;
  code: string;
  admin_id: string;
  min_price: number | null;
  max_price: number;
  event_at: string | null;
  location: string | null;
}

export type ExchangePatch = Partial<Pick<Exchange, 'name' | 'min_price' | 'max_price' | 'event_at' | 'location'>>;

export interface Wishlist {
  likes: string;
  dislikes: string;
  size_shirt: string;
  size_pants: string;
  size_shoes_socks: string;
  size_other: string;
  notes: string;
}

/** Todo el acceso a datos del backend. La implementación real usa la service role de Supabase. */
export interface Repo {
  /** Crea el intercambio y agrega al admin como participante. Devuelve null si el código ya existe. */
  createExchange(input: NewExchange): Promise<Exchange | null>;
  getExchange(id: string): Promise<Exchange | null>;
  getExchangeByCode(code: string): Promise<Exchange | null>;
  updateExchange(id: string, patch: ExchangePatch): Promise<Exchange>;
  isMember(exchangeId: string, userId: string): Promise<boolean>;
  addParticipant(exchangeId: string, userId: string): Promise<void>;
  removeParticipant(exchangeId: string, userId: string): Promise<void>;
  listParticipantIds(exchangeId: string): Promise<string[]>;
  upsertWishlist(exchangeId: string, userId: string, w: Wishlist): Promise<void>;
  /** Aplica el sorteo de forma atómica. 'already_drawn' si otro sorteo ganó la carrera. */
  applyDraw(exchangeId: string, pairs: Pair[]): Promise<'ok' | 'already_drawn'>;
  markRevealed(exchangeId: string, userId: string): Promise<void>;
}

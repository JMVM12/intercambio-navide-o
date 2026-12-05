import type { SupabaseClient } from '@supabase/supabase-js';
import type { Exchange, ExchangePatch, NewExchange, Repo, Wishlist } from './repo.js';
import type { Pair } from './draw.js';

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new Error(`DB: ${res.error.message}`);
  return res.data;
}

export function supabaseRepo(db: SupabaseClient): Repo {
  return {
    async createExchange(input: NewExchange) {
      const res = await db.from('exchanges').insert(input).select().single();
      if (res.error?.code === '23505') return null; // código repetido
      const ex = check(res) as Exchange;
      check(await db.from('participants').insert({ exchange_id: ex.id, user_id: input.admin_id }));
      return ex;
    },
    async getExchange(id) {
      return check(await db.from('exchanges').select().eq('id', id).maybeSingle()) as Exchange | null;
    },
    async getExchangeByCode(code) {
      return check(await db.from('exchanges').select().eq('code', code).maybeSingle()) as Exchange | null;
    },
    async updateExchange(id, patch: ExchangePatch) {
      return check(await db.from('exchanges').update(patch).eq('id', id).select().single()) as Exchange;
    },
    async isMember(exchangeId, userId) {
      const { count, error } = await db
        .from('participants')
        .select('*', { count: 'exact', head: true })
        .eq('exchange_id', exchangeId)
        .eq('user_id', userId);
      if (error) throw new Error(`DB: ${error.message}`);
      return (count ?? 0) > 0;
    },
    async addParticipant(exchangeId, userId) {
      check(
        await db
          .from('participants')
          .upsert({ exchange_id: exchangeId, user_id: userId }, { ignoreDuplicates: true }),
      );
    },
    async removeParticipant(exchangeId, userId) {
      check(await db.from('participants').delete().eq('exchange_id', exchangeId).eq('user_id', userId));
    },
    async listParticipantIds(exchangeId) {
      const rows = check(await db.from('participants').select('user_id').eq('exchange_id', exchangeId));
      return (rows as { user_id: string }[]).map((r) => r.user_id);
    },
    async upsertWishlist(exchangeId, userId, w: Wishlist) {
      check(
        await db
          .from('wishlists')
          .upsert({ exchange_id: exchangeId, user_id: userId, ...w, updated_at: new Date().toISOString() }),
      );
      check(
        await db
          .from('participants')
          .update({ has_wishlist: true })
          .eq('exchange_id', exchangeId)
          .eq('user_id', userId),
      );
    },
    async applyDraw(exchangeId, pairs: Pair[]) {
      const { error } = await db.rpc('apply_draw', { p_exchange: exchangeId, p_pairs: pairs });
      if (error?.message.includes('already_drawn')) return 'already_drawn';
      if (error) throw new Error(`DB: ${error.message}`);
      return 'ok';
    },
    async markRevealed(exchangeId, userId) {
      check(
        await db
          .from('assignments')
          .update({ revealed_at: new Date().toISOString() })
          .eq('exchange_id', exchangeId)
          .eq('giver_id', userId)
          .is('revealed_at', null),
      );
    },
  };
}

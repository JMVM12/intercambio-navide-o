import type { Exchange, Repo, Wishlist } from '../src/repo.js';
import type { Pair } from '../src/draw.js';

/** Repo en memoria para pruebas: imita las reglas de la base de datos real. */
export function memoryRepo() {
  const exchanges = new Map<string, Exchange>();
  const participants = new Map<string, Set<string>>();
  const wishlists = new Map<string, Wishlist>();
  const assignments = new Map<string, (Pair & { revealed_at: string | null })[]>();
  let seq = 0;

  const repo: Repo = {
    async createExchange(input) {
      if ([...exchanges.values()].some((e) => e.code === input.code)) return null;
      const ex: Exchange = {
        ...input, id: `ex${++seq}`, currency: 'MXN', status: 'open', drawn_at: null,
        created_at: new Date().toISOString(),
      };
      exchanges.set(ex.id, ex);
      participants.set(ex.id, new Set([input.admin_id]));
      return ex;
    },
    async getExchange(id) { return exchanges.get(id) ?? null; },
    async getExchangeByCode(code) { return [...exchanges.values()].find((e) => e.code === code) ?? null; },
    async updateExchange(id, patch) {
      const ex = { ...exchanges.get(id)!, ...patch };
      exchanges.set(id, ex);
      return ex;
    },
    async isMember(e, u) { return participants.get(e)?.has(u) ?? false; },
    async addParticipant(e, u) { participants.get(e)!.add(u); },
    async removeParticipant(e, u) { participants.get(e)!.delete(u); },
    async listParticipantIds(e) { return [...(participants.get(e) ?? [])]; },
    async upsertWishlist(e, u, w) { wishlists.set(`${e}:${u}`, w); },
    async applyDraw(e, pairs) {
      const ex = exchanges.get(e)!;
      if (ex.status !== 'open') return 'already_drawn';
      exchanges.set(e, { ...ex, status: 'drawn', drawn_at: new Date().toISOString() });
      assignments.set(e, pairs.map((p) => ({ ...p, revealed_at: null })));
      return 'ok';
    },
    async markRevealed(e, u) {
      const a = assignments.get(e)?.find((p) => p.giver_id === u);
      if (a && !a.revealed_at) a.revealed_at = new Date().toISOString();
    },
  };
  return { repo, exchanges, participants, wishlists, assignments };
}

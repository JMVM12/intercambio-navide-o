import { Router, type Request } from 'express';
import { z } from 'zod';
import type { Exchange, Repo } from '../repo.js';
import { makeDraw } from '../draw.js';
import { generateCode, normalizeCode } from '../code.js';
import { buildIcs } from '../ics.js';
import { badRequest, conflict, forbidden, notFound, wrap } from '../http.js';

const price = z.number().int().min(0).max(1_000_000);
const text = (max: number) => z.string().trim().max(max);

const exchangeFields = z.object({
  name: text(80).min(1, 'Ponle nombre al intercambio'),
  min_price: price.nullable().optional(),
  max_price: price.positive('El máximo debe ser mayor a 0'),
  event_at: z.string().datetime({ offset: true }).nullable().optional(),
  location: text(120).nullable().optional(),
});

const wishlistSchema = z.object({
  likes: text(1000).default(''),
  dislikes: text(500).default(''),
  size_shirt: text(40).default(''),
  size_pants: text(40).default(''),
  size_shoes_socks: text(40).default(''),
  size_other: text(200).default(''),
  notes: text(1000).default(''),
});

function parse<S extends z.ZodTypeAny>(schema: S, body: unknown): z.output<S> {
  const r = schema.safeParse(body);
  if (!r.success) throw badRequest(r.error.issues[0]?.message ?? 'Datos inválidos');
  return r.data;
}

function checkRange(min: number | null | undefined, max: number) {
  if (min != null && min >= max) throw badRequest('El mínimo debe ser menor que el máximo');
}

export function exchangesRouter(repo: Repo) {
  const r = Router();

  async function load(req: Request): Promise<Exchange> {
    const ex = await repo.getExchange(req.params.id);
    if (!ex) throw notFound();
    return ex;
  }
  async function loadAsMember(req: Request) {
    const ex = await load(req);
    if (!(await repo.isMember(ex.id, req.userId!))) throw forbidden('No participas en este intercambio');
    return ex;
  }
  async function loadAsAdmin(req: Request) {
    const ex = await load(req);
    if (ex.admin_id !== req.userId) throw forbidden('Solo el admin puede hacer esto');
    return ex;
  }

  r.post('/', wrap(async (req, res) => {
    const body = parse(exchangeFields, req.body);
    checkRange(body.min_price, body.max_price);
    for (let attempt = 0; attempt < 5; attempt++) {
      const ex = await repo.createExchange({
        name: body.name,
        min_price: body.min_price ?? null,
        max_price: body.max_price,
        event_at: body.event_at ?? null,
        location: body.location || null,
        admin_id: req.userId!,
        code: generateCode(),
      });
      if (ex) return res.status(201).json(ex);
    }
    throw new Error('No se pudo generar un código único');
  }));

  r.patch('/:id', wrap(async (req, res) => {
    const ex = await loadAsAdmin(req);
    const patch = parse(exchangeFields.partial(), req.body);
    const min = patch.min_price !== undefined ? patch.min_price : ex.min_price;
    const max = patch.max_price ?? ex.max_price;
    checkRange(min, max);
    if (patch.location === '') patch.location = null;
    res.json(await repo.updateExchange(ex.id, patch));
  }));

  r.post('/join', wrap(async (req, res) => {
    const { code } = parse(z.object({ code: z.string() }), req.body);
    const ex = await repo.getExchangeByCode(normalizeCode(code));
    if (!ex) throw notFound('Ese código no existe. Revísalo con quien te invitó');
    if (await repo.isMember(ex.id, req.userId!)) return res.json(ex);
    if (ex.status !== 'open') throw conflict('Este intercambio ya hizo su sorteo; ya no se puede unir nadie');
    await repo.addParticipant(ex.id, req.userId!);
    res.json(ex);
  }));

  r.delete('/:id/participants/:userId', wrap(async (req, res) => {
    const ex = await loadAsMember(req);
    const target = req.params.userId;
    const isSelf = target === req.userId;
    if (!isSelf && ex.admin_id !== req.userId) throw forbidden('Solo el admin puede quitar participantes');
    if (target === ex.admin_id) throw badRequest('El admin no puede salir de su propio intercambio');
    if (ex.status !== 'open') throw conflict('Después del sorteo ya no se puede quitar a nadie');
    await repo.removeParticipant(ex.id, target);
    res.status(204).end();
  }));

  r.put('/:id/wishlist', wrap(async (req, res) => {
    const ex = await loadAsMember(req);
    await repo.upsertWishlist(ex.id, req.userId!, parse(wishlistSchema, req.body));
    res.status(204).end();
  }));

  r.post('/:id/draw', wrap(async (req, res) => {
    const ex = await loadAsAdmin(req);
    if (ex.status !== 'open') throw conflict('Este intercambio ya se sorteó');
    const ids = await repo.listParticipantIds(ex.id);
    if (ids.length < 3) throw badRequest('Se necesitan al menos 3 participantes para sortear');
    const result = await repo.applyDraw(ex.id, makeDraw(ids));
    if (result === 'already_drawn') throw conflict('Este intercambio ya se sorteó');
    // Nunca se devuelven ni registran las parejas.
    res.json({ status: 'drawn', participants: ids.length });
  }));

  r.post('/:id/reveal', wrap(async (req, res) => {
    const ex = await loadAsMember(req);
    if (ex.status !== 'drawn') throw conflict('Todavía no se hace el sorteo');
    await repo.markRevealed(ex.id, req.userId!);
    res.status(204).end();
  }));

  r.get('/:id/calendar.ics', wrap(async (req, res) => {
    const ex = await loadAsMember(req);
    if (!ex.event_at) throw conflict('El admin aún no pone la fecha');
    res
      .type('text/calendar; charset=utf-8')
      .setHeader('Content-Disposition', 'attachment; filename="intercambio.ics"')
      .send(buildIcs(ex));
  }));

  return r;
}

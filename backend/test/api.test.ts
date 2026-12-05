import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { memoryRepo } from './memoryRepo.js';

const auth = (u: string) => ({ Authorization: `Bearer tok-${u}` });
const verifyToken = async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null);

let mem: ReturnType<typeof memoryRepo>;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  mem = memoryRepo();
  app = createApp({ repo: mem.repo, verifyToken, corsOrigin: '*' });
});

async function createExchange(admin = 'ana', body: object = {}) {
  const res = await request(app)
    .post('/api/exchanges')
    .set(auth(admin))
    .send({ name: 'Primos 2026', max_price: 500, ...body });
  return res;
}

async function groupOf(n: number) {
  const { body } = await createExchange('ana');
  for (let i = 1; i < n; i++) {
    await request(app).post('/api/exchanges/join').set(auth(`u${i}`)).send({ code: body.code });
  }
  return body;
}

describe('salud y autenticación', () => {
  it('GET /api/health responde sin token', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('sin token responde 401', async () => {
    const res = await request(app).post('/api/exchanges').send({ name: 'x', max_price: 1 });
    expect(res.status).toBe(401);
  });
});

describe('crear y editar', () => {
  it('crea con código de 6 y deja al creador como admin y participante', async () => {
    const res = await createExchange('ana', { min_price: 450 });
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(res.body.admin_id).toBe('ana');
    expect(await mem.repo.isMember(res.body.id, 'ana')).toBe(true);
  });

  it('rechaza mínimo mayor o igual al máximo', async () => {
    const res = await createExchange('ana', { min_price: 500, max_price: 500 });
    expect(res.status).toBe(400);
  });

  it('solo el admin puede editar, y valida el rango combinado', async () => {
    const ex = await groupOf(3);
    expect((await request(app).patch(`/api/exchanges/${ex.id}`).set(auth('u1')).send({ max_price: 300 })).status).toBe(403);
    const bad = await request(app).patch(`/api/exchanges/${ex.id}`).set(auth('ana')).send({ min_price: 600 });
    expect(bad.status).toBe(400);
    const ok = await request(app).patch(`/api/exchanges/${ex.id}`).set(auth('ana')).send({ min_price: 450, location: 'Casa' });
    expect(ok.status).toBe(200);
    expect(ok.body.min_price).toBe(450);
  });
});

describe('unirse', () => {
  it('normaliza el código y es idempotente', async () => {
    const { body: ex } = await createExchange('ana');
    const messy = ` ${ex.code.slice(0, 3).toLowerCase()} ${ex.code.slice(3)} `;
    const first = await request(app).post('/api/exchanges/join').set(auth('beto')).send({ code: messy });
    expect(first.status).toBe(200);
    const again = await request(app).post('/api/exchanges/join').set(auth('beto')).send({ code: ex.code });
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(ex.id);
  });

  it('código inexistente da 404', async () => {
    const res = await request(app).post('/api/exchanges/join').set(auth('beto')).send({ code: 'ZZZZZZ' });
    expect(res.status).toBe(404);
  });

  it('no se puede unir a uno ya sorteado (409), pero un miembro sí lo ve (200)', async () => {
    const ex = await groupOf(3);
    await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana'));
    expect((await request(app).post('/api/exchanges/join').set(auth('nuevo')).send({ code: ex.code })).status).toBe(409);
    expect((await request(app).post('/api/exchanges/join').set(auth('u1')).send({ code: ex.code })).status).toBe(200);
  });
});

describe('participantes', () => {
  it('el admin no puede salir de su propio intercambio', async () => {
    const ex = await groupOf(3);
    const res = await request(app).delete(`/api/exchanges/${ex.id}/participants/ana`).set(auth('ana'));
    expect(res.status).toBe(400);
  });

  it('uno puede salirse; otro no admin no puede sacar a nadie', async () => {
    const ex = await groupOf(4);
    expect((await request(app).delete(`/api/exchanges/${ex.id}/participants/u2`).set(auth('u1'))).status).toBe(403);
    expect((await request(app).delete(`/api/exchanges/${ex.id}/participants/u1`).set(auth('u1'))).status).toBe(204);
    expect((await request(app).delete(`/api/exchanges/${ex.id}/participants/u2`).set(auth('ana'))).status).toBe(204);
    expect(await mem.repo.listParticipantIds(ex.id)).toEqual(['ana', 'u3']);
  });
});

describe('gustos', () => {
  it('solo miembros pueden guardar gustos', async () => {
    const ex = await groupOf(3);
    const w = { likes: 'carros', size_shirt: 'M' };
    expect((await request(app).put(`/api/exchanges/${ex.id}/wishlist`).set(auth('extraño')).send(w)).status).toBe(403);
    expect((await request(app).put(`/api/exchanges/${ex.id}/wishlist`).set(auth('u1')).send(w)).status).toBe(204);
    expect(mem.wishlists.get(`${ex.id}:u1`)?.likes).toBe('carros');
    expect(mem.wishlists.get(`${ex.id}:u1`)?.dislikes).toBe('');
  });
});

describe('sorteo', () => {
  it('un no admin no puede sortear', async () => {
    const ex = await groupOf(3);
    expect((await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('u1'))).status).toBe(403);
  });

  it('con menos de 3 personas da 400', async () => {
    const ex = await groupOf(2);
    expect((await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana'))).status).toBe(400);
  });

  it('la respuesta no revela parejas y asigna a todos', async () => {
    const ex = await groupOf(5);
    const res = await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana'));
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('receiver');
    expect(mem.assignments.get(ex.id)).toHaveLength(5);
  });

  it('dos clics a la vez: solo uno gana, el otro recibe 409', async () => {
    const ex = await groupOf(4);
    const [a, b] = await Promise.all([
      request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana')),
      request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana')),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
  });

  it('después del sorteo no se puede quitar gente', async () => {
    const ex = await groupOf(3);
    await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana'));
    expect((await request(app).delete(`/api/exchanges/${ex.id}/participants/u1`).set(auth('ana'))).status).toBe(409);
  });

  it('marcar revelado solo después del sorteo', async () => {
    const ex = await groupOf(3);
    expect((await request(app).post(`/api/exchanges/${ex.id}/reveal`).set(auth('u1'))).status).toBe(409);
    await request(app).post(`/api/exchanges/${ex.id}/draw`).set(auth('ana'));
    expect((await request(app).post(`/api/exchanges/${ex.id}/reveal`).set(auth('u1'))).status).toBe(204);
    expect(mem.assignments.get(ex.id)!.find((p) => p.giver_id === 'u1')!.revealed_at).not.toBeNull();
  });
});

describe('calendario', () => {
  it('requiere ser miembro y que haya fecha', async () => {
    const ex = await groupOf(3);
    expect((await request(app).get(`/api/exchanges/${ex.id}/calendar.ics`).set(auth('extraño'))).status).toBe(403);
    expect((await request(app).get(`/api/exchanges/${ex.id}/calendar.ics`).set(auth('u1'))).status).toBe(409);
    await request(app).patch(`/api/exchanges/${ex.id}`).set(auth('ana')).send({ event_at: '2026-12-24T02:00:00.000Z' });
    const res = await request(app).get(`/api/exchanges/${ex.id}/calendar.ics`).set(auth('u1'));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/calendar');
    expect(res.text).toContain('BEGIN:VEVENT');
  });
});

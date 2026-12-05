import { describe, it, expect } from 'vitest';
import { makeDraw } from '../src/draw.js';
import { generateCode, normalizeCode, CODE_ALPHABET } from '../src/code.js';
import { buildIcs } from '../src/ics.js';

describe('makeDraw', () => {
  it('cada persona da y recibe exactamente una vez, nunca a sí misma, en un solo ciclo', () => {
    for (let n = 3; n <= 50; n++) {
      const ids = Array.from({ length: n }, (_, i) => `u${i}`);
      const pairs = makeDraw(ids);
      expect(pairs).toHaveLength(n);
      expect(new Set(pairs.map((p) => p.giver_id))).toEqual(new Set(ids));
      expect(new Set(pairs.map((p) => p.receiver_id))).toEqual(new Set(ids));
      pairs.forEach((p) => expect(p.giver_id).not.toBe(p.receiver_id));
      const next = new Map(pairs.map((p) => [p.giver_id, p.receiver_id]));
      let cur = ids[0];
      for (let i = 0; i < n; i++) cur = next.get(cur)!;
      expect(cur).toBe(ids[0]);
      const seen = new Set<string>();
      cur = ids[0];
      for (let i = 0; i < n; i++) { seen.add(cur); cur = next.get(cur)!; }
      expect(seen.size).toBe(n);
    }
  });

  it('rechaza menos de 3 personas', () => {
    expect(() => makeDraw(['a', 'b'])).toThrow();
  });

  it('no siempre da el mismo resultado', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    const results = new Set(Array.from({ length: 30 }, () => JSON.stringify(makeDraw(ids))));
    expect(results.size).toBeGreaterThan(1);
  });
});

describe('códigos', () => {
  it('genera 6 caracteres del alfabeto sin letras confusas', () => {
    for (let i = 0; i < 200; i++) {
      const c = generateCode();
      expect(c).toHaveLength(6);
      [...c].forEach((ch) => expect(CODE_ALPHABET).toContain(ch));
    }
    expect(CODE_ALPHABET).not.toMatch(/[O0I1]/);
  });

  it('normaliza mayúsculas y espacios', () => {
    expect(normalizeCode(' ab c12 ')).toBe('ABC12');
  });
});

describe('buildIcs', () => {
  it('arma un evento con alarma un día antes', () => {
    const ics = buildIcs({
      id: 'e1', name: 'Intercambio Primos', event_at: '2026-12-24T02:00:00.000Z',
      location: 'Casa de la abuela', min_price: 450, max_price: 500,
    });
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('Intercambio Primos');
    expect(ics).toContain('Casa de la abuela');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('$450');
  });
});

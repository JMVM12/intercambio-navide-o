import { randomInt } from 'node:crypto';

export interface Pair { giver_id: string; receiver_id: string }

/**
 * Sorteo: baraja (Fisher–Yates con aleatorio criptográfico) y forma un solo ciclo:
 * cada quien le regala al siguiente y el último al primero. Así nadie se toca a sí
 * mismo y nadie queda fuera ni repetido.
 */
export function makeDraw(ids: string[]): Pair[] {
  if (ids.length < 3) throw new Error('Se necesitan al menos 3 participantes');
  const list = [...ids];
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.map((giver_id, i) => ({ giver_id, receiver_id: list[(i + 1) % list.length] }));
}

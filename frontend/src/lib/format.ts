const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

export function priceRange(min: number | null, max: number): string {
  return min != null ? `Entre ${money.format(min)} y ${money.format(max)}` : `Hasta ${money.format(max)}`;
}

export function eventDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
  }).format(new Date(iso));
}

/** ISO → valor para <input type="datetime-local"> en hora local. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}

export function firstName(name: string): string {
  // La primera palabra que empieza con letra ("🎅 Tío Beto" → Tío).
  return name.trim().split(/\s+/).find((w) => /^\p{L}/u.test(w)) || name.trim() || 'Sin nombre';
}

/** "Ana, Jo y Beto"; con muchos nombres corta: "Ana, Jo, … y 40 más". */
export function nameList(names: string[], max = 8): string {
  if (names.length <= max) return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join('');
  return `${names.slice(0, max).join(', ')} y ${names.length - max} más`;
}

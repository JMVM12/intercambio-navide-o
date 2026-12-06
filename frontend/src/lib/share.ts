/** Comparte con la hoja nativa del celular; si no hay, copia. Devuelve qué pasó. */
export async function shareOrCopy(text: string, url?: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return 'shared';
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'shared'; // la persona cerró la hoja
    }
  }
  return (await copyText(url ? `${text}\n${url}` : text)) ? 'copied' : 'failed';
}

/** Copia al portapapeles; en navegadores dentro de WhatsApp/Instagram a veces no se puede. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Respaldo para webviews sin permiso de portapapeles.
    try {
      const t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

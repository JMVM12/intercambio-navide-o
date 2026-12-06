import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex min-h-[calc(100svh-7rem)] items-start justify-center pt-[20svh] text-ink-soft" role="status">
      <svg className="mr-3 h-5 w-5 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.25" />
        <path d="M22 12a10 10 0 0 0-10-10" fill="none" stroke="currentColor" className="text-cranberry" strokeWidth="3" />
      </svg>
      {label}
    </div>
  );
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 rounded-2xl border-2 border-cranberry/30 bg-cranberry-soft px-4 py-3 text-cranberry-dark">
      <p className="min-w-0 flex-1 py-1">{children}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn-text text-cranberry-dark">Reintentar</button>}
    </div>
  );
}

type FieldExtras = { label: string; hint?: string; invalid?: boolean; prefix?: string; suffix?: string };

export function Field({ label, hint, invalid, prefix, suffix, className, ...props }: InputHTMLAttributes<HTMLInputElement> & FieldExtras) {
  const id = props.id ?? props.name;
  const hintId = hint ? `${id}-hint` : undefined;
  const input = (
    <input
      id={id}
      aria-invalid={invalid || undefined}
      aria-describedby={hintId}
      className={`${className ?? 'input'}${prefix ? ' pl-8' : ''}${suffix ? ' pr-14' : ''}`}
      {...props}
    />
  );
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {prefix || suffix ? (
        <div className="relative">
          {prefix && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-soft">{prefix}</span>}
          {input}
          {suffix && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold text-ink-soft">{suffix}</span>}
        </div>
      ) : input}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = props.id ?? props.name;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <textarea id={id} rows={3} aria-describedby={hintId} className="input resize-y" {...props} />
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  );
}

const SUFFIXES = /^(jr|sr|ii|iii|iv)\.?$/i;
const firstGrapheme = (w: string) => {
  const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('es', { granularity: 'grapheme' }) : null;
  return seg ? (seg.segment(w)[Symbol.iterator]().next().value?.segment ?? '') : [...w][0] ?? '';
};
/** Iniciales legibles: solo palabras que empiezan con letra ("🎅 Tío Beto" → TB, "Ana (2)" → A, "… III" se ignora). */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter((w) => /^\p{L}/u.test(w) && !SUFFIXES.test(w));
  if (!words.length) return '?';
  const pick = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return pick.map((w) => firstGrapheme(w).toUpperCase()).join('');
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials = initialsOf(name);
  if (url && !failed) {
    return <img src={url} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setFailed(true)} className="shrink-0 rounded-full bg-pine-soft object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-pine-soft font-semibold text-pine"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="btn-text -ml-1 mb-4 max-w-full pl-1 pr-2">
      <span aria-hidden className="text-lg leading-none">‹</span>
      <span className="truncate">{children}</span>
    </Link>
  );
}

/**
 * Confirmación dentro de la app (en lugar de confirm() del navegador).
 * Hoja que sube desde abajo en el celular y diálogo centrado en la compu.
 */
export function ConfirmSheet({
  open, title, children, confirmLabel, cancelLabel = 'Todavía no', danger, busy, onConfirm, onClose,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-labelledby="confirm-title"
      className="sheet m-0 mt-auto w-full max-w-none rounded-t-3xl bg-snow p-0 text-ink backdrop:bg-ink/40 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="px-6 pt-6" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        <h2 id="confirm-title" className="text-2xl">{title}</h2>
        {children && <div className="mt-3 space-y-2 text-ink-soft">{children}</div>}
        <div className="mt-6 flex flex-col gap-3">
          <button type="button" onClick={onConfirm} disabled={busy} className={danger ? 'btn-primary' : 'btn-pine'}>
            {confirmLabel}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">{cancelLabel}</button>
        </div>
      </div>
    </dialog>
  );
}

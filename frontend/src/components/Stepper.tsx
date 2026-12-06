import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ErrorNote } from './ui';

export interface Step {
  key: string;
  /** La pregunta grande de la tarjeta. */
  title: string;
  /** Nombre corto para el resumen. */
  label: string;
  hint?: ReactNode;
  content: ReactNode;
  /** Ya tiene respuesta (si no, el botón dice "Saltar"). */
  filled: boolean;
  /** Texto de la respuesta para el resumen. */
  answer: string;
  /** Devuelve un mensaje si la respuesta no sirve. */
  validate?: () => string | null;
  /** Si es obligatoria, no se puede saltar. */
  required?: boolean;
}

interface Props {
  steps: Step[];
  /** Con datos ya guardados, empieza en el resumen para cambiar solo lo que haga falta. */
  startAtSummary?: boolean;
  summaryTitle: string;
  finishLabel: string;
  doneTitle: string;
  onFinish: () => Promise<void>;
  onDone: () => void;
}

/** Una pregunta por tarjeta, con barra de avance y un resumen al final. */
export function Stepper({ steps, startAtSummary, summaryTitle, finishLabel, doneTitle, onFinish, onDone }: Props) {
  const [index, setIndex] = useState(startAtSummary ? steps.length : 0);
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const [stepError, setStepError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const onSummary = index === steps.length;
  const step = steps[index];

  // Al cambiar de tarjeta, el cursor va directo a donde se escribe.
  useEffect(() => {
    if (first.current) { first.current = false; if (!startAtSummary) return; }
    const target = card.current?.querySelector<HTMLElement>('input, textarea, select') ?? card.current?.querySelector<HTMLElement>('h2');
    target?.focus({ preventScroll: true });
  }, [index, startAtSummary]);

  function go(to: number) {
    setStepError('');
    setDir(to > index ? 'next' : 'back');
    setIndex(to);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!onSummary) {
      const msg = step.validate?.() ?? (step.required && !step.filled ? 'Esta sí la necesitamos.' : null);
      if (msg) {
        setStepError(msg);
        card.current?.classList.remove('animate-wiggle');
        void card.current?.offsetWidth;
        card.current?.classList.add('animate-wiggle');
        return;
      }
      return go(index + 1);
    }
    const bad = steps.findIndex((s) => s.validate?.() || (s.required && !s.filled));
    if (bad >= 0) return go(bad);
    setBusy(true);
    setStepError('');
    try {
      await onFinish();
      setDone(true);
      window.setTimeout(onDone, 1100);
    } catch (err) {
      setStepError((err as Error).message);
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card animate-pop mt-8 flex flex-col items-center px-6 py-12 text-center" role="status">
        <span aria-hidden className="animate-wiggle text-6xl [animation-delay:200ms]">🎉</span>
        <p className="mt-4 font-display text-4xl font-bold text-pine">{doneTitle}</p>
      </div>
    );
  }

  const progress = onSummary ? 100 : Math.round((index / steps.length) * 100);

  return (
    <form onSubmit={submit} noValidate className="mt-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Pregunta anterior"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-ink-soft disabled:invisible"
        >
          ‹
        </button>
        <div
          className="h-4 flex-1 overflow-hidden rounded-full bg-line"
          role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
          aria-label={onSummary ? 'Resumen' : `Pregunta ${index + 1} de ${steps.length}`}
        >
          <div
            className="relative h-full rounded-full bg-pine transition-[width] duration-300 ease-out after:absolute after:inset-x-3 after:top-1 after:h-1 after:rounded-full after:bg-white/25"
            style={{ width: `${Math.max(progress, 6)}%` }}
          />
        </div>
      </div>

      <div key={index} ref={card} className={`card mt-5 px-5 py-6 sm:px-8 sm:py-8 ${dir === 'next' ? 'animate-next' : 'animate-back'}`}>
        {onSummary ? (
          <>
            <h2 id="step-title" tabIndex={-1} className="text-3xl outline-none sm:text-4xl">{summaryTitle}</h2>
            <p className="mt-2 text-sm text-ink-soft">Toca una respuesta para cambiarla.</p>
            <ul className="mt-5 space-y-3">
              {steps.map((s, i) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    className="card-press flex w-full items-start justify-between gap-3 rounded-2xl border-2 border-line bg-frost px-4 py-3 text-left"
                    style={{ boxShadow: '0 3px 0 #D5DDD6' }}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink-soft">{s.label}</span>
                      <span className={`mt-0.5 block whitespace-pre-line [overflow-wrap:anywhere] ${s.filled ? 'font-semibold text-ink' : 'italic text-ink-soft'}`}>
                        {s.filled ? s.answer : 'Sin contestar'}
                      </span>
                    </span>
                    <span aria-hidden className="mt-3 shrink-0 text-sm font-bold text-pine">Cambiar</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 id="step-title" className="text-3xl sm:text-4xl">{step.title}</h2>
            {step.hint && <p className="mt-2 text-ink-soft">{step.hint}</p>}
            <div className="mt-6">{step.content}</div>
          </>
        )}
        {stepError && <div className="mt-4"><ErrorNote>{stepError}</ErrorNote></div>}
      </div>

      <div
        className="sticky bottom-0 z-10 -mx-5 mt-6 bg-gradient-to-t from-frost from-70% to-frost/0 px-5 pt-6 sm:static sm:mx-0 sm:bg-none sm:px-0 sm:pt-0"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        {onSummary ? (
          <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>{busy ? 'Guardando…' : finishLabel}</button>
        ) : step.filled || step.required ? (
          <button type="submit" className="btn-pine w-full text-lg">Continuar</button>
        ) : (
          <button type="submit" className="btn-ghost w-full text-lg">Saltar</button>
        )}
      </div>
    </form>
  );
}

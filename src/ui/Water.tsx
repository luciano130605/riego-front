import { cn } from '@/lib/cn';

// Una ola de 400 px de ancho que se repite dos veces: al moverse medio ancho vuelve a empezar sin corte.
const WAVE = 'M0 8 Q 50 0 100 8 T 200 8 T 300 8 T 400 8 T 500 8 T 600 8 T 700 8 T 800 8 V 20 H 0 Z';

function Wave({ back }: { back?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 20"
      preserveAspectRatio="none"
      className={cn('water-wave', back && 'back')}
    >
      <path d={WAVE} fill="currentColor" />
    </svg>
  );
}

type WaterProps = {
  /** Humedad de 0 a 100: hasta dónde llega el agua. */
  pct: number;
  /** Con sed (bajo el umbral) el agua se vuelve ámbar. */
  dry?: boolean;
  /** Burbujas subiendo, mientras riega. */
  bubbles?: boolean;
  className?: string;
};

/**
 * El agua del estilo Nivel: llena el contenedor (que tiene que ser `relative` y `overflow-hidden`) desde abajo hasta
 * la humedad, con olas arriba. Es decorativa: el valor lo dicen el texto y el `progressbar` de quien la usa.
 */
export function Water({ pct, dry, bubbles, className }: WaterProps) {
  const h = Math.min(100, Math.max(0, pct));
  return (
    <div
      aria-hidden
      className={cn('water', className)}
      data-dry={dry || undefined}
      style={{ height: `${h}%` }}
    >
      <Wave back />
      <Wave />
      {bubbles && (
        <div className="absolute inset-0 overflow-hidden">
          {[12, 30, 52, 71, 86].map((left, i) => (
            <span
              key={left}
              className="bubble"
              style={{
                left: `${left}%`,
                width: 6 + (i % 3) * 4,
                height: 6 + (i % 3) * 4,
                animationDelay: `${i * 0.6}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type MarkProps = {
  /** Altura de la línea, en % (0 abajo, 100 arriba). */
  pct: number;
  label: string;
  kind: 'target' | 'threshold';
};

/** Una marca horizontal a lo ancho del tanque: el objetivo (punteada, blanca) o el umbral (sólida, ámbar). */
export function LevelMark({ pct, label, kind }: MarkProps) {
  const tone = kind === 'target' ? 'text-ink' : 'text-alert';
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-x-0 flex translate-y-1/2 items-center gap-2',
        tone,
      )}
      style={{ bottom: `${pct}%` }}
    >
      <span
        className={cn(
          'h-0 flex-1 border-t',
          kind === 'target' ? 'border-dashed border-current/80' : 'border-current',
        )}
        style={{ borderTopWidth: kind === 'target' ? 1.5 : 2 }}
      />
      <span className="shrink-0 pr-4 text-[11px] font-semibold tracking-[0.08em] uppercase tabular-nums">
        {label}
      </span>
    </div>
  );
}

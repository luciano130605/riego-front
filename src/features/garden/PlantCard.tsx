import { lastReadingText } from '@/core/plants';
import { plantHref } from '@/core/route';
import type { PlantView } from '@/core/types';
import { cn } from '@/lib/cn';
import { Water } from '@/ui/Water';
import { StatusBadge } from './StatusBadge';

/**
 * La tarjeta de una planta: nombre, humedad, estado y hace cuánto fue la última lectura. Sin sensor no muestra humedad
 * ni umbral: solo dice "Sin sensor". Tocarla abre su detalle.
 */
export function PlantCard({ plant, now }: { plant: PlantView; now: number }) {
  const noSensor = plant.status === 'no-sensor';
  const last = lastReadingText(plant, now);
  const hasValue = !noSensor && plant.moisture !== null;
  const pct = hasValue ? Math.round(plant.moisture as number) : 0;
  const dry = plant.status === 'needs-water';
  return (
    <a
      href={plantHref(plant.id)}
      className={cn(
        'relative isolate block min-w-0 overflow-hidden rounded-card border border-line bg-gradient-to-b from-raised/70 to-card p-4 shadow-card transition-colors duration-150 hover:border-line-hi focus-visible:border-accent',
        hasValue && 'min-h-[13rem]',
      )}
    >
      {/* Cada tarjeta es un vaso: el agua llega hasta su humedad y la línea ámbar marca su umbral. */}
      {hasValue && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Water pct={pct} dry={dry} className="opacity-90" />
          <div
            className="absolute inset-x-0 translate-y-1/2 border-t-2 border-alert/80"
            style={{ bottom: `${plant.effectiveThresholdPct}%` }}
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 truncate text-[17px] leading-tight font-semibold">{plant.name}</h3>
        <StatusBadge
          status={plant.status}
          className="rounded-full bg-ground/60 px-2 py-0.5 backdrop-blur-sm"
        />
      </div>
      {noSensor ? (
        <p className="mt-4 text-[22px] leading-none font-light text-ink-2">Sin sensor</p>
      ) : (
        <p
          className={cn(
            'mt-2 text-6xl leading-none font-extralight tracking-[-0.05em] tabular-nums',
            plant.moisture === null && 'text-ink-3',
          )}
        >
          {plant.moisture === null ? '—' : pct}
          <span className="ml-1 text-xl font-light tracking-normal text-ink-2">%</span>
        </p>
      )}
      {last && (
        <p className="mt-2 inline-block rounded-full bg-ground/55 px-2 py-0.5 text-sm text-ink-2 backdrop-blur-sm">
          {last}
        </p>
      )}
    </a>
  );
}

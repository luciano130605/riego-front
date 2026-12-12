import { offlineSince, SENSOR, SENSOR_STATE, STATUS_TEXT, type StatusKey } from '@/core/copy';
import { formatAgo, longDateTime } from '@/core/format';
import { useAutomation, useDerived, useDeviceView, useSnapshot } from '@/data/hooks';
import { cn } from '@/lib/cn';
import { Card, CardTitle } from '@/ui/Card';
import { Skeleton } from '@/ui/Skeleton';
import { LevelMark, Water } from '@/ui/Water';
import {
  Alert02Icon,
  AlertDiamondFreeIcons,
  CheckmarkCircle02Icon,
  Clock01Icon,
  DropletIcon,
  Plant02Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

const STATUS_VIEW: Record<StatusKey, { icon: IconSvgElement; tone: string }> = {
  dry: { icon: Alert02Icon, tone: 'text-alert' },
  ok: { icon: CheckmarkCircle02Icon, tone: 'text-ok' },
  wet: { icon: DropletIcon, tone: 'text-accent' },
  error: { icon: AlertDiamondFreeIcons, tone: 'text-alert' },
};

/**
 * Humedad del suelo. Muestra lo que informa el backend: la conexión (`device.online`), el estado del sensor
 * (`device.sensor`) y la última lectura, con el valor crudo y la hora de la MISMA lectura que usa el panel de la placa.
 * No decide nada mirando el valor crudo.
 */
export function MoistureCard({ className }: { className?: string }) {
  const snapshot = useSnapshot();
  const derived = useDerived();
  const { status } = derived;
  const auto = useAutomation();
  const { online, offlineForMs, lastReading: reading, sensor, now } = useDeviceView();

  if (snapshot.load === 'loading') {
    return (
      <Card aria-busy="true" aria-label="Humedad del suelo" className="min-h-[15.5rem]">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-6 h-20 w-44" />
        <Skeleton className="mt-5 h-5 w-36" />
        <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      </Card>
    );
  }

  const apiDown = !!snapshot.error;
  // Sin conexión (según el servidor): no hay cómo saber cómo está el sensor, así que no se muestra su estado.
  const offline = !online && !apiDown;
  const saturated = !offline && sensor.kind === 'saturated';
  const fault = !offline && sensor.kind === 'fault';

  const showValue = !!reading && status !== 'error';
  const { icon: StatusIcon, tone } = STATUS_VIEW[status];

  // La línea de estado, en orden de importancia.
  const line = offline
    ? {
        icon: WifiOff01Icon,
        tone: 'text-alert',
        text: offlineForMs !== null ? offlineSince(offlineForMs) : 'Sin conexión',
      }
    : saturated
      ? { icon: STATUS_VIEW.error.icon, tone: 'text-alert', text: SENSOR_STATE.saturated }
      : fault
        ? {
            icon: STATUS_VIEW.error.icon,
            tone: 'text-alert',
            text: sensor.reason
              ? `${SENSOR_STATE.fault}: ${SENSOR_STATE.reason[sensor.reason].toLowerCase()}`
              : SENSOR_STATE.fault,
          }
        : !reading
          ? { icon: WifiOff01Icon, tone: 'text-alert', text: SENSOR.empty }
          : { icon: StatusIcon, tone, text: STATUS_TEXT[status] };

  // Lo que va en el lugar de la humedad cuando no hay un valor que mostrar.
  // (la explicación va en la línea de estado, una sola vez)
  const placeholder = 'Sin dato';

  const { thresholdPct: threshold, targetPct, mode } = snapshot.settings;
  const pct = reading ? Math.min(100, Math.max(0, Math.round(reading.moisture))) : 0;
  const dry = showValue && status === 'dry';
  // Mientras la bomba está prendida suben burbujas por el agua.
  const last = derived.lastWater;
  const pumpOn =
    derived.relayMode !== 'aviso' && !!last && now >= last.t && now < last.t + last.seconds * 1000;
  // Si no hay valor, el tanque queda vacío (apenas un fondo de agua para que se entienda qué es).
  const level = showValue ? pct : 4;

  return (
    <Card
      aria-labelledby="humedad-titulo"
      className={cn('flex flex-col overflow-hidden border-line-hi/60 p-0 sm:p-0', className)}
    >
      {/* El tanque: el agua sube hasta la humedad, con las marcas del objetivo y del umbral. */}
      <div className="relative isolate h-[20rem] p-5 sm:h-[23rem] sm:p-6">
        <div
          role="progressbar"
          aria-label="Humedad del suelo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={showValue ? pct : undefined}
          aria-valuetext={showValue ? `${pct} %, umbral de riego ${threshold} %` : placeholder}
          className={cn('absolute inset-0 -z-10', offline && 'opacity-60')}
        >
          <Water pct={level} dry={dry} bubbles={pumpOn} />
          {showValue && mode === 'until-target' && (
            <LevelMark kind="target" pct={targetPct} label={`Objetivo ${targetPct} %`} />
          )}
          {showValue && (
            <LevelMark kind="threshold" pct={threshold} label={auto.thresholdLabel(threshold)} />
          )}
        </div>

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <CardTitle
              id="humedad-titulo"
              className="text-[13px] font-medium tracking-[0.14em] text-ink-2 uppercase"
            >
              Humedad del suelo
            </CardTitle>

            <p
              className={cn(
                'mt-3 flex items-baseline gap-1 leading-none tabular-nums',
                offline && showValue && 'opacity-70',
              )}
            >
              {showValue ? (
                <>
                  <span className="text-[104px] font-extralight tracking-[-0.06em] sm:text-[128px]">
                    {Math.round(reading.moisture)}
                  </span>
                  <span className="text-4xl font-light text-ink-2">%</span>
                  {offline && (
                    <span className="ml-2 inline-flex items-center gap-1 self-center rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-2">
                      <HugeiconsIcon icon={Clock01Icon} size={12} aria-hidden />
                      {SENSOR.lastData}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-3xl leading-tight font-light text-ink-3">{placeholder}</span>
              )}
            </p>
          </div>

          <div
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-full border border-line-hi/70 bg-ground/40 text-accent backdrop-blur-sm sm:size-16"
          >
            <HugeiconsIcon icon={Plant02Icon} strokeWidth={1.5} className="size-7 sm:size-8" />
          </div>
        </div>
      </div>

      {/* Debajo del tanque: el estado y la última lectura. */}
      <div className="mt-auto border-t border-line px-5 py-4 sm:px-6">
        <p role="status" className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">
          <HugeiconsIcon
            icon={line.icon}
            size={18}
            aria-hidden
            className={cn('shrink-0', line.tone)}
          />
          <span className="min-w-0">{line.text}</span>
          {apiDown && !!reading && (
            <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-2">
              <HugeiconsIcon icon={Clock01Icon} size={12} aria-hidden />
              Posiblemente desactualizado
            </span>
          )}
        </p>

        {/* En lugar del estado del sensor, cuando la placa está desconectada. */}
        {offline && <p className="mt-1 text-[15px] text-ink-2">{SENSOR_STATE.noData}</p>}

        {reading && (
          <p className="mt-1.5 text-[15px] text-ink-2">
            Última lectura:{' '}
            <span className="font-semibold text-ink">{longDateTime(reading.t)}</span>{' '}
            <span className="whitespace-nowrap">({formatAgo(now - reading.t)})</span>
          </p>
        )}
        <p className="mt-1.5 text-[15px] font-semibold text-ink">Actualiza en ~ 1.45min</p>

        {/* El valor crudo sale de la misma lectura. Con una falla (ruido o lectura muy baja) no es un dato de la tierra. */}
        {reading && (
          <p className="mt-0.5 text-sm text-ink-3 tabular-nums">
            Valor crudo {fault ? 'Sin dato' : reading.raw}
          </p>
        )}
      </div>
    </Card>
  );
}

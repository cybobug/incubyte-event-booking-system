import type { EventItem } from '../api/events';
import { formatCurrency, formatDateTime } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  nowMs: number;
  onBook: (event: EventItem) => void;
}

interface CategoryTheme {
  gradient: string;
  pill: string;
  label: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  concert: {
    gradient:
      'border-b border-indigo-100 bg-indigo-50 text-indigo-950 dark:border-slate-800 dark:bg-gradient-to-br dark:from-slate-900 dark:via-indigo-950 dark:to-slate-800 dark:text-white',
    pill: 'border-indigo-200 bg-indigo-100 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-100',
    label: 'Concert',
  },
  conference: {
    gradient:
      'border-b border-sky-100 bg-sky-50 text-sky-950 dark:border-slate-800 dark:bg-gradient-to-br dark:from-slate-800 dark:via-slate-900 dark:to-indigo-950 dark:text-white',
    pill: 'border-sky-200 bg-sky-100 text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/20 dark:text-sky-100',
    label: 'Conference',
  },
  sports: {
    gradient:
      'border-b border-emerald-100 bg-emerald-50 text-emerald-950 dark:border-slate-800 dark:bg-gradient-to-br dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 dark:text-white',
    pill: 'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-100',
    label: 'Sports',
  },
  theatre: {
    gradient:
      'border-b border-amber-100 bg-amber-50 text-amber-950 dark:border-slate-800 dark:bg-gradient-to-br dark:from-zinc-900 dark:via-amber-950/90 dark:to-slate-900 dark:text-white',
    pill: 'border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/20 dark:text-amber-100',
    label: 'Theatre',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  gradient:
    'border-b border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-800 dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-800 dark:text-white',
  pill: 'border-slate-200 bg-white text-slate-700 dark:border-white/25 dark:bg-white/15 dark:text-slate-100',
  label: 'Event',
};

function CategoryIcon({ category }: { category: string }) {
  const key = category.toLowerCase();
  if (key === 'concert') {
    return (
      <svg
        className="h-10 w-10 text-slate-400/70 dark:text-white/30"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.6}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z"
        />
      </svg>
    );
  }
  if (key === 'conference') {
    return (
      <svg
        className="h-10 w-10 text-slate-400/70 dark:text-white/30"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.6}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
        />
      </svg>
    );
  }
  if (key === 'sports') {
    return (
      <svg
        className="h-10 w-10 text-slate-400/70 dark:text-white/30"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.6}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M18.75 4.236c.982.143 1.954.317 2.916.52A6.003 6.003 0 0116.27 9.728M18.75 4.236V4.5c0 2.108-.966 3.99-2.48 5.228m0 0a6.023 6.023 0 01-2.27.308 6.023 6.023 0 01-2.27-.308"
        />
      </svg>
    );
  }
  return (
    <svg
      className="h-10 w-10 text-slate-400/70 dark:text-white/30"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z"
      />
    </svg>
  );
}

export function EventCard({ event, nowMs, onBook }: EventCardProps) {
  const theme =
    CATEGORY_THEMES[event.category.toLowerCase()] ?? DEFAULT_THEME;
  const hasStarted = new Date(event.date_time).getTime() <= nowMs;
  const isSoldOut = event.seats_available === 0;
  const isFillingFast = !isSoldOut && event.seats_available < 25;
  const isDisabled = hasStarted || isSoldOut;

  // Baseline 100 seats for clean visual progress bar representation
  const seatPercent = isSoldOut
    ? 0
    : Math.max(8, Math.min(100, Math.round((event.seats_available / 100) * 100)));

  const barColor = isSoldOut
    ? 'bg-rose-500'
    : isFillingFast
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  let buttonLabel = 'Book Tickets';
  if (hasStarted) buttonLabel = 'Event Started';
  else if (isSoldOut) buttonLabel = 'Sold Out';

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
      <div>
        <div
          className={`relative flex h-28 flex-col justify-between p-4 ${theme.gradient}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md border border-slate-200/70 bg-white/80 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 backdrop-blur-xs dark:border-transparent dark:bg-slate-950/40 dark:text-white">
              {event.event_code}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize backdrop-blur-xs ${theme.pill}`}
            >
              {event.category}
            </span>
          </div>

          <div className="flex items-end justify-between">
            <span className="text-xs font-medium text-slate-600 dark:text-white/85">
              {event.venue}
            </span>
            <div className="-mb-1">
              <CategoryIcon category={event.category} />
            </div>
          </div>
        </div>

        <div className="p-5 pb-3">
          <h2 className="line-clamp-2 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {event.name}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {formatDateTime(event.date_time)}
          </p>

          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                {event.seats_available} seats left
              </span>
              {isSoldOut ? (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                  Sold Out
                </span>
              ) : isFillingFast ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  Filling Fast
                </span>
              ) : (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  Available
                </span>
              )}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/50">
        <div>
          <span className="block text-[11px] font-medium tracking-wide text-slate-400 uppercase dark:text-slate-500">
            Price
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
              : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}

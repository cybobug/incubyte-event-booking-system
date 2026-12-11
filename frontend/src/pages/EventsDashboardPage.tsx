import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import {
  eventsApi,
  type EventItem,
  type EventSearchParams,
} from '../api/events';
import { BookingModal } from '../components/BookingModal';
import {
  formatCurrency,
  formatDateTime,
  getCategoryBadgeClass,
} from '../utils/format';

interface EventsDashboardPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: 'All',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

const CATEGORIES = ['All', 'concert', 'conference', 'sports', 'theatre'];

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      (filters.category && filters.category !== 'All') ||
      filters.start_date ||
      filters.end_date ||
      filters.min_price ||
      filters.max_price,
  );
}

export function EventsDashboardPage({ onNotify }: EventsDashboardPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchEvents = useCallback(async (activeFilters: EventSearchParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = hasActiveFilters(activeFilters)
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      setEvents(data);
      setNowMs(Date.now());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load events. Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    eventsApi
      .listUpcoming()
      .then((data) => {
        if (!ignore) {
          setEvents(data);
          setNowMs(Date.now());
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load events. Please try again.',
          );
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchEvents(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    void fetchEvents(INITIAL_FILTERS);
  };

  const handleBookingSuccess = (ticketsBooked: number) => {
    const eventName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    onNotify(
      'success',
      `Booked ${ticketsBooked} ticket${ticketsBooked > 1 ? 's' : ''} for ${eventName}!`,
    );
    void fetchEvents(filters);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Discover concerts, conferences, sports, and theatre near you
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {events.length} event{events.length === 1 ? '' : 's'} shown
        </span>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="filter-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Event name
            </label>
            <input
              id="filter-name"
              type="text"
              value={filters.name ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Search by name..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="filter-venue"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, venue: e.target.value }))
              }
              placeholder="Filter by venue..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category ?? 'All'}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.min_price ?? ''}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, min_price: e.target.value }))
                }
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.max_price ?? ''}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, max_price: e.target.value }))
                }
                placeholder="500"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-start-date"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Start Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.start_date ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, start_date: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              End Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.end_date ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, end_date: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Search &amp; Filter
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No matching events found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search filters or reset to see all upcoming events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const hasStarted =
              new Date(event.date_time).getTime() <= nowMs;
            const isSoldOut = event.seats_available === 0;
            const isDisabled = hasStarted || isSoldOut;

            let buttonLabel = 'Book';
            if (hasStarted) buttonLabel = 'Event Started';
            else if (isSoldOut) buttonLabel = 'Sold Out';

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                      {event.event_code}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
                    >
                      {event.category}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    {event.name}
                  </h2>

                  <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Venue</dt>
                      <dd className="truncate font-medium text-slate-700">
                        {event.venue}
                      </dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Date and Time</dt>
                      <dd>{formatDateTime(event.date_time)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold text-slate-900">
                        {formatCurrency(event.ticket_price)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          isSoldOut
                            ? 'text-rose-600'
                            : event.seats_available <= 10
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        {event.seats_available} seats remaining
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setSelectedEvent(event)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        isDisabled
                          ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                          : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                      }`}
                    >
                      {buttonLabel}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookingSuccess}
          onError={(msg) => onNotify('error', msg)}
        />
      )}
    </div>
  );
}

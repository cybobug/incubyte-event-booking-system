import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import {
  eventsApi,
  type EventItem,
  type EventSearchParams,
} from '../api/events';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';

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

const QUICK_CATEGORIES: { value: string; label: string }[] = [
  { value: 'All', label: 'All Events' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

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

  const handleCategoryPillClick = (categoryValue: string) => {
    const nextFilters = { ...filters, category: categoryValue };
    setFilters(nextFilters);
    void fetchEvents(nextFilters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    void fetchEvents(INITIAL_FILTERS);
  };

  const handleBookingCompleted = (ticketsBooked: number) => {
    const eventName = selectedEvent?.name ?? 'event';
    onNotify(
      'success',
      `Booked ${ticketsBooked} ticket${ticketsBooked > 1 ? 's' : ''} for ${eventName}!`,
    );
    void fetchEvents(filters);
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-slate-100 px-5 py-6 text-slate-900 shadow-sm sm:px-8 sm:py-10 dark:border-slate-800 dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 dark:text-white dark:shadow-xl">
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-100 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 uppercase dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-300">
              Live Box Office
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Discover Unforgettable Live Events
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
              Book verified seats in seconds across concerts, tech conferences,
              championship sports, and theatre premieres.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_CATEGORIES.map((pill) => {
              const isActive = (filters.category ?? 'All') === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => handleCategoryPillClick(pill.value)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md dark:bg-white dark:text-slate-900'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-indigo-50 dark:border-white/20 dark:bg-white/10 dark:text-white/90 dark:hover:bg-white/20'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-2 md:hidden">
          <div className="flex-1">
            <label htmlFor="filter-name-mobile" className="sr-only">
              Event name
            </label>
            <input
              id="filter-name-mobile"
              type="text"
              value={filters.name ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Search events by name..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((prev) => !prev)}
            aria-expanded={showMobileFilters}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {showMobileFilters ? 'Hide Filters' : 'Filters'}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            Go
          </button>
        </div>

        <div
          className={`${showMobileFilters ? 'mt-3 grid' : 'hidden md:grid'} grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4`}
        >
          <div className="hidden md:block">
            <label
              htmlFor="filter-name"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="filter-venue"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category ?? 'All'}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {QUICK_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.value}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-start-date"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Showing {events.length} upcoming event{events.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            No matching events found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try adjusting your search filters or reset to see all upcoming events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              nowMs={nowMs}
              onBook={setSelectedEvent}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBookingCompleted}
          onError={(msg) => onNotify('error', msg)}
        />
      )}
    </div>
  );
}

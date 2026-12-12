import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import {
  eventsApi,
  type EventCreatePayload,
  type EventItem,
} from '../api/events';
import {
  formatCurrency,
  formatDateTime,
  getCategoryBadgeClass,
} from '../utils/format';

interface AdminStudioPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface EventFormState {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: string;
  seats_available: string;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function toLocalDateTimeInput(isoString?: string): string {
  const date = isoString ? new Date(isoString) : new Date(Date.now() + 86400000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createEmptyForm(): EventFormState {
  return {
    event_code: '',
    name: '',
    venue: '',
    category: 'concert',
    date_time: toLocalDateTimeInput(),
    ticket_price: '50',
    seats_available: '100',
  };
}

export function AdminStudioPage({ onNotify }: AdminStudioPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState<EventFormState>(createEmptyForm);
  const [isSaving, setIsSaving] = useState(false);

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [isAddingSeats, setIsAddingSeats] = useState(false);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchAllEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await eventsApi.search({});
      setEvents(data);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Unable to load events.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    let ignore = false;
    eventsApi
      .search({})
      .then((data) => {
        if (!ignore) {
          setEvents(data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          onNotify(
            'error',
            err instanceof ApiError ? err.message : 'Unable to load events.',
          );
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [onNotify]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(createEmptyForm());
    setShowFormModal(true);
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: toLocalDateTimeInput(event.date_time),
      ticket_price: String(event.ticket_price),
      seats_available: String(event.seats_available),
    });
    setShowFormModal(true);
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(form.ticket_price);
    const seats = Number(form.seats_available);

    if (Number.isNaN(price) || price < 0) {
      onNotify('error', 'Ticket price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      onNotify('error', 'Seats available must be a whole number >= 0.');
      return;
    }

    const payload: EventCreatePayload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      date_time: new Date(form.date_time).toISOString(),
      ticket_price: price,
      seats_available: seats,
    };

    setIsSaving(true);
    try {
      if (editingEvent) {
        await eventsApi.update(editingEvent.id, payload);
        onNotify('success', `Updated event "${payload.name}".`);
      } else {
        await eventsApi.create(payload);
        onNotify('success', `Created event "${payload.name}".`);
      }
      setShowFormModal(false);
      await fetchAllEvents();
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'Failed to save event. Check your inputs.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSeatsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!seatTarget) return;

    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count <= 0) {
      onNotify('error', 'Additional seats must be a positive integer.');
      return;
    }

    setIsAddingSeats(true);
    try {
      await eventsApi.addSeats(seatTarget.id, count);
      onNotify(
        'success',
        `Added ${count} seats to "${seatTarget.name}".`,
      );
      setSeatTarget(null);
      await fetchAllEvents();
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to add seats.',
      );
    } finally {
      setIsAddingSeats(false);
    }
  };

  const handleDelete = async (event: EventItem) => {
    try {
      await eventsApi.remove(event.id);
      setDeletingId(null);
      onNotify('success', `Deleted event "${event.name}".`);
      await fetchAllEvents();
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to delete event.',
      );
    }
  };

  const totalEvents = events.length;
  const totalAvailableSeats = events.reduce(
    (sum, event) => sum + event.seats_available,
    0,
  );
  const soldOutEvents = events.filter(
    (event) => event.seats_available === 0,
  ).length;
  const lowestTicketPrice =
    events.length > 0
      ? Math.min(...events.map((event) => event.ticket_price))
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create, edit, delete events, and top up seat inventory
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          + Create Event
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Total Events
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {totalEvents}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Total Available Seats
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {totalAvailableSeats.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Sold Out Events
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {soldOutEvents}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Lowest Ticket Price
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {lowestTicketPrice !== null
              ? formatCurrency(lowestTicketPrice)
              : '—'}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            No events configured
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click &ldquo;Create Event&rdquo; to publish your first event.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {events.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {event.event_code}
                    </span>
                    <h2 className="mt-1 font-semibold text-slate-900 dark:text-white">
                      {event.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {event.venue} • {formatDateTime(event.date_time)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
                  >
                    {event.category}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(event.ticket_price)}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {event.seats_available} seats
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSeatTarget(event);
                      setSeatsToAdd('25');
                    }}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    + Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(event)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Edit
                  </button>
                  {deletingId === event.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDelete(event)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeletingId(event.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Schedule</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((event) => (
                  <tr
                    key={event.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {event.event_code}
                      </span>
                      <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                        {event.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {event.venue}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
                      >
                        {event.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                      {formatDateTime(event.date_time)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(event.ticket_price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {event.seats_available}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(event);
                            setSeatsToAdd('25');
                          }}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(event)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          Edit
                        </button>
                        {deletingId === event.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(event)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(event.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {showFormModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="event-form-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="evt-code"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={form.event_code}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        event_code: e.target.value,
                      }))
                    }
                    placeholder="CON-2027-03"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="evt-category"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="evt-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="evt-name"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="World Tech Expo"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-venue"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, venue: e.target.value }))
                  }
                  placeholder="Grand Convention Center"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-datetime"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Date &amp; Time
                </label>
                <input
                  id="evt-datetime"
                  type="datetime-local"
                  required
                  value={form.date_time}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, date_time: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="evt-price"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Ticket Price ($)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.ticket_price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        ticket_price: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-seats"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Seats Available
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={form.seats_available}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        seats_available: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingEvent
                      ? 'Save Changes'
                      : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {seatTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2
              id="add-seats-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Add Seats
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {seatTarget.name} (currently {seatTarget.seats_available} seats)
            </p>

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="add-seats-count"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Seats to add
                </label>
                <input
                  id="add-seats-count"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingSeats}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isAddingSeats ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

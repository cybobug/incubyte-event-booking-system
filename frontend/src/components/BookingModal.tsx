import { useState, type FormEvent } from 'react';
import { bookingsApi } from '../api/bookings';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/events';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (ticketsBooked: number) => void;
  onError: (message: string) => void;
}

export function BookingModal({
  event,
  onClose,
  onSuccess,
  onError,
}: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValidCount =
    Number.isInteger(tickets) &&
    tickets >= 1 &&
    tickets <= event.seats_available;

  const totalPrice = isValidCount ? tickets * event.ticket_price : 0;

  const handleTicketChange = (raw: string) => {
    const parsed = Number(raw);
    setTickets(parsed);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setValidationError('Please enter at least 1 whole ticket.');
    } else if (parsed > event.seats_available) {
      setValidationError(
        `Only ${event.seats_available} seats remaining for this event.`,
      );
    } else {
      setValidationError(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidCount) {
      setValidationError(
        `Tickets must be an integer between 1 and ${event.seats_available}.`,
      );
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);
    try {
      await bookingsApi.book(event.id, tickets);
      onSuccess(tickets);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to complete booking. Please try again.';
      setValidationError(msg);
      onError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
              {event.event_code}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-1.5 text-lg font-bold text-slate-900"
            >
              {event.name}
            </h2>
            <p className="text-xs text-slate-500">
              {event.venue} • {formatDateTime(event.date_time)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Ticket price</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(event.ticket_price)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span className="text-slate-600">Seats available</span>
              <span className="font-semibold text-emerald-700">
                {event.seats_available}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="ticket-count"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Number of tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seats_available}
              step={1}
              value={Number.isNaN(tickets) ? '' : tickets}
              onChange={(e) => handleTicketChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {validationError && (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {validationError}
            </p>
          )}

          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
            <span className="text-sm font-medium text-indigo-900">
              Total Price
            </span>
            <span className="text-lg font-bold text-indigo-700">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValidCount || isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { bookingsApi, type BookingItem } from '../api/bookings';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/events';
import { formatCurrency, formatDateTime } from '../utils/format';
import { TicketQrSvg } from './TicketQrSvg';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (ticketsBooked: number) => void;
  onError: (message: string) => void;
}

const QUICK_QUANTITIES = [1, 2, 4];

export function BookingModal({
  event,
  onClose,
  onBooked,
  onError,
}: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingItem | null>(null);

  const isValidCount =
    Number.isInteger(tickets) &&
    tickets >= 1 &&
    tickets <= event.seats_available;

  const subtotal = isValidCount ? tickets * event.ticket_price : 0;

  const updateTickets = (next: number) => {
    const clamped = Math.max(1, Math.min(event.seats_available, next));
    setTickets(clamped);
    setValidationError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidCount) {
      setValidationError(
        `Tickets must be between 1 and ${event.seats_available}.`,
      );
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      setConfirmedBooking(booking);
      onBooked(tickets);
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

  if (confirmedBooking) {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-confirmed-title"
      >
        <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-emerald-200 bg-white shadow-2xl dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold tracking-wide uppercase">
                Digital Pass
              </span>
              <span className="font-mono text-xs text-emerald-100">
                #SP-{confirmedBooking.id}
              </span>
            </div>
            <h2
              id="booking-confirmed-title"
              className="mt-2 text-2xl font-extrabold"
            >
              Booking Confirmed!
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100">
              Your seats are locked in and ready in My Bookings.
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800/60">
              <div className="space-y-1">
                <span className="inline-block rounded bg-slate-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {event.event_code}
                </span>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  {event.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {event.venue}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(event.date_time)}
                </p>
              </div>
              <TicketQrSvg
                seed={`${event.event_code}-${confirmedBooking.id}`}
                size={72}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <p className="text-[11px] text-slate-500 uppercase dark:text-slate-400">
                  Tickets
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {confirmedBooking.tickets}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase dark:text-slate-400">
                  Status
                </p>
                <p className="text-sm font-bold text-emerald-600 uppercase dark:text-emerald-400">
                  {confirmedBooking.status}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase dark:text-slate-400">
                  Paid
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatCurrency(confirmedBooking.total_price)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {event.event_code}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white"
            >
              {event.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {event.venue} • {formatDateTime(event.date_time)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Select Tickets
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {event.seats_available} seats remaining
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={tickets <= 1}
                  onClick={() => updateTickets(tickets - 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-base font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  −
                </button>
                <span
                  aria-live="polite"
                  className="min-w-[2.25rem] text-center text-base font-bold text-slate-900 dark:text-white"
                >
                  {tickets}
                </span>
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={tickets >= event.seats_available}
                  onClick={() => updateTickets(tickets + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-base font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Quick select:
              </span>
              {QUICK_QUANTITIES.map((qty) => {
                const disabled = qty > event.seats_available;
                const active = tickets === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    disabled={disabled}
                    onClick={() => updateTickets(qty)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {qty} {qty === 1 ? 'Ticket' : 'Tickets'}
                  </button>
                );
              })}
            </div>
          </div>

          {validationError && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {validationError}
            </p>
          )}

          <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>
                {formatCurrency(event.ticket_price)} × {tickets}
              </span>
              <span className="font-medium text-slate-900 dark:text-white">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>Service Fee</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                ₹0
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-indigo-200/70 pt-2 dark:border-indigo-800/60">
              <span className="font-semibold text-indigo-950 dark:text-indigo-200">
                Total
              </span>
              <span className="text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValidCount || isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

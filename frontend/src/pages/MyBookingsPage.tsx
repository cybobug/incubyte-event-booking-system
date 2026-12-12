import { useCallback, useEffect, useState } from 'react';
import { bookingsApi, type BookingWithEvent } from '../api/bookings';
import { ApiError } from '../api/client';
import { TicketQrSvg } from '../components/TicketQrSvg';
import {
  formatCurrency,
  formatDateTime,
  getCategoryBadgeClass,
} from '../utils/format';

interface MyBookingsPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function MyBookingsPage({ onNotify }: MyBookingsPageProps) {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingWithEvent | null>(
    null,
  );
  const [isCancelling, setIsCancelling] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
      setNowMs(Date.now());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load your bookings.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    bookingsApi
      .myBookings()
      .then((data) => {
        if (!ignore) {
          setBookings(data);
          setNowMs(Date.now());
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load your bookings.',
          );
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await bookingsApi.cancel(cancelTarget.id);
      const name = cancelTarget.event.name;
      setCancelTarget(null);
      onNotify(
        'success',
        `Cancelled booking for "${name}" and restored seats.`,
      );
      await fetchBookings();
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'Failed to cancel booking. Please try again.',
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My E-Tickets
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your digital passes, QR entry codes, and reservation history
          </p>
        </div>
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          {bookings.length} reservation{bookings.length === 1 ? '' : 's'}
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
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            You have no e-tickets yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse upcoming events to reserve your seats.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const isFutureEvent =
              new Date(booking.event.date_time).getTime() > nowMs;
            const canCancel = isConfirmed && isFutureEvent;

            return (
              <article
                key={booking.id}
                className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition md:flex-row dark:bg-slate-900 ${
                  isConfirmed
                    ? 'border-slate-200 hover:shadow-md dark:border-slate-800'
                    : 'border-slate-200/70 opacity-80 dark:border-slate-800/70'
                }`}
              >
                {/* Left main ticket body */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {booking.event.event_code}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(booking.event.category)}`}
                        >
                          {booking.event.category}
                        </span>
                      </div>

                      <span
                        className={`rounded-md border-2 px-2.5 py-0.5 text-xs font-extrabold tracking-widest uppercase ${
                          isConfirmed
                            ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-rose-400/40 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {booking.status.toUpperCase()}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {booking.event.name}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                      {booking.event.venue}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {formatDateTime(booking.event.date_time)}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex gap-6">
                      <div>
                        <span className="block text-[11px] font-medium text-slate-400 uppercase dark:text-slate-500">
                          Quantity
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {booking.tickets} ticket
                          {booking.tickets > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] font-medium text-slate-400 uppercase dark:text-slate-500">
                          Total Paid
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(booking.total_price)}
                        </span>
                      </div>
                    </div>

                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      Booked {formatDateTime(booking.booked_at)}
                    </span>
                  </div>
                </div>

                {/* Perforated divider with circular notch cutouts */}
                <div className="relative flex items-center justify-center border-t border-dashed border-slate-300 md:border-t-0 md:border-l dark:border-slate-700">
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-slate-50 md:hidden dark:border-slate-800 dark:bg-slate-950"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 h-5 w-5 translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-slate-50 md:hidden dark:border-slate-800 dark:bg-slate-950"
                  />
                  <span
                    aria-hidden="true"
                    className="hidden h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-slate-50 md:absolute md:top-0 md:left-0 md:block dark:border-slate-800 dark:bg-slate-950"
                  />
                  <span
                    aria-hidden="true"
                    className="hidden h-6 w-6 -translate-x-1/2 translate-y-1/2 rounded-full border border-slate-200 bg-slate-50 md:absolute md:bottom-0 md:left-0 md:block dark:border-slate-800 dark:bg-slate-950"
                  />
                </div>

                {/* Right stub with SVG QR & cancel action */}
                <div className="flex flex-row items-center justify-between gap-4 bg-slate-50/70 p-5 md:w-56 md:flex-col md:justify-center md:text-center dark:bg-slate-800/40">
                  <TicketQrSvg
                    seed={`${booking.event.event_code}-${booking.id}`}
                    size={80}
                  />
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                      PASS #SP-{booking.id}
                    </p>
                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="mt-2.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        Cancel Booking
                      </button>
                    ) : (
                      <p className="mt-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        {isConfirmed ? 'Event started' : 'Cancelled'}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2
              id="cancel-dialog-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Cancel Reservation?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to cancel your{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {cancelTarget.tickets}
              </span>{' '}
              ticket{cancelTarget.tickets > 1 ? 's' : ''} for{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {cancelTarget.event.name}
              </span>
              ? The seats will be released immediately.
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Keep Ticket
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
              >
                {isCancelling ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

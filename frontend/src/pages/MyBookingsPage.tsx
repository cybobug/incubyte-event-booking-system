import { useCallback, useEffect, useState } from 'react';
import { bookingsApi, type BookingWithEvent } from '../api/bookings';
import { ApiError } from '../api/client';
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
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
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

  const handleConfirmCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      await bookingsApi.cancel(bookingId);
      setConfirmingId(null);
      onNotify('success', 'Booking cancelled and seats restored.');
      await fetchBookings();
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'Failed to cancel booking. Please try again.',
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View your ticket reservations and manage upcoming cancellations
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            You have no bookings yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Browse upcoming events to reserve your seats.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const isFutureEvent =
              new Date(booking.event.date_time).getTime() > nowMs;
            const canCancel = isConfirmed && isFutureEvent;
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase ${
                          isConfirmed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {booking.status.toUpperCase()}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {booking.event.event_code}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getCategoryBadgeClass(booking.event.category)}`}
                      >
                        {booking.event.category}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">
                      {booking.event.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {booking.event.venue} •{' '}
                      {formatDateTime(booking.event.date_time)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Booked on {formatDateTime(booking.booked_at)}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-slate-900">
                        {formatCurrency(booking.total_price)}
                      </p>
                      <p className="text-xs font-medium text-slate-500">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                    </div>

                    {canCancel && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(booking.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        Cancel Booking
                      </button>
                    )}

                    {canCancel && isConfirming && (
                      <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2">
                        <span className="text-xs font-medium text-rose-900">
                          Confirm cancel?
                        </span>
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => void handleConfirmCancel(booking.id)}
                          className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
                        </button>
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => setConfirmingId(null)}
                          className="rounded bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Keep
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

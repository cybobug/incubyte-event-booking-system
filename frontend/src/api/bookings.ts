import { apiClient } from './client';
import type { EventItem } from './events';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingItem {
  event: EventItem;
}

export const bookingsApi = {
  book: (eventId: number, tickets: number) =>
    apiClient.post<BookingItem>(`/api/events/${eventId}/book`, { tickets }),

  myBookings: () => apiClient.get<BookingWithEvent[]>('/api/bookings/me'),

  cancel: (bookingId: number) =>
    apiClient.post<BookingItem>(`/api/bookings/${bookingId}/cancel`),
};

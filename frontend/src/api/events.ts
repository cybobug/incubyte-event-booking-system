import { apiClient } from './client';

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export interface EventCreatePayload {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export type EventUpdatePayload = Partial<EventCreatePayload>;

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
}

export const eventsApi = {
  listUpcoming: () => apiClient.get<EventItem[]>('/api/events'),

  search: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    if (params.name?.trim()) query.set('name', params.name.trim());
    if (params.venue?.trim()) query.set('venue', params.venue.trim());
    if (params.category && params.category !== 'All') {
      query.set('category', params.category);
    }
    if (params.start_date) {
      query.set('start_date', new Date(params.start_date).toISOString());
    }
    if (params.end_date) {
      const end = new Date(params.end_date);
      end.setHours(23, 59, 59, 999);
      query.set('end_date', end.toISOString());
    }
    if (params.min_price !== undefined && params.min_price !== '') {
      query.set('min_price', params.min_price);
    }
    if (params.max_price !== undefined && params.max_price !== '') {
      query.set('max_price', params.max_price);
    }

    const qs = query.toString();
    return apiClient.get<EventItem[]>(
      qs ? `/api/events/search?${qs}` : '/api/events/search',
    );
  },

  create: (payload: EventCreatePayload) =>
    apiClient.post<EventItem>('/api/events', payload),

  update: (eventId: number, payload: EventUpdatePayload) =>
    apiClient.put<EventItem>(`/api/events/${eventId}`, payload),

  remove: (eventId: number) => apiClient.delete<void>(`/api/events/${eventId}`),

  addSeats: (eventId: number, seats: number) =>
    apiClient.post<EventItem>(`/api/events/${eventId}/add-seats`, { seats }),
};

import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_API_BASE_URL, setApiBaseUrl } from '../api/client';
import type { CalendarEventRequest } from './calendarService';
import { createCalendarEvent, deleteCalendarEvent, fetchCalendarEvents, fetchUpcomingEvents, updateCalendarEvent } from './calendarService';

const TIMESTAMP = '2026-12-16T12:00:00Z';
const event = { calendarEventId: 4, title: '휴식', active: true };

function successEnvelope<T>(data: T): string {
  return JSON.stringify({ success: true, data, error: null, timestamp: TIMESTAMP });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setApiBaseUrl(DEFAULT_API_BASE_URL);
});

describe('CalendarEvent Service', () => {
  it('기간 및 Upcoming 조회에 날짜 범위를 전달한다', async () => {
    const fetchMock = vi.fn(async () => new Response(successEnvelope([event]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchCalendarEvents('2026-12-20', '2026-12-21')).resolves.toEqual([event]);
    await expect(fetchUpcomingEvents('2026-12-20', '2026-12-21')).resolves.toEqual([event]);

    expect(fetchMock).toHaveBeenNthCalledWith(1,
      `${DEFAULT_API_BASE_URL}/calendar/events?from=2026-12-20&to=2026-12-21`, expect.objectContaining({ method: 'GET' }));
    expect(fetchMock).toHaveBeenNthCalledWith(2,
      `${DEFAULT_API_BASE_URL}/calendar/upcoming?from=2026-12-20&to=2026-12-21`, expect.objectContaining({ method: 'GET' }));
  });

  it('일정 생성·수정·삭제를 해당 HTTP API로 전달한다', async () => {
    const fetchMock = vi.fn(async () => new Response(successEnvelope(event), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const request: CalendarEventRequest = {
      title: '휴식', description: null, eventType: 'GENERAL', startAt: '2026-12-20T01:00:00Z',
      endAt: null, allDay: false, reminderAt: null, categoryId: null,
    };

    await createCalendarEvent(request);
    await updateCalendarEvent(4, request);
    await deleteCalendarEvent(4);

    expect(fetchMock).toHaveBeenNthCalledWith(1, `${DEFAULT_API_BASE_URL}/calendar/events`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify(request) }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${DEFAULT_API_BASE_URL}/calendar/events/4`,
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify(request) }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${DEFAULT_API_BASE_URL}/calendar/events/4`,
      expect.objectContaining({ method: 'DELETE' }));
  });
});

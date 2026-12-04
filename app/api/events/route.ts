import { NextRequest, NextResponse } from 'next/server';
import { getEvents } from '@/lib/apis/calendar';
import {
    computeCalendarDateRange,
    mapGoogleEventsToAppEvents,
} from '@/components/events-calendar/types/calendar';

/**
 * GET handler for /api/events
 * Returns all events in a given date range, month, or week.
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const calId = searchParams.get('calId') || process.env.GOOGLE_CALENDAR_ID;

        if (!calId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Google Calendar is not configured (missing GOOGLE_CALENDAR_ID).',
                },
                { status: 503 }
            );
        }

        const { startTime, endTime } = computeCalendarDateRange(searchParams);

        console.log('API Route - Fetching events with params:', {
            calId,
            startTime,
            endTime
        });

        // Get events from calendar API
        const rawEvents = await getEvents(
            calId,
            startTime,
            endTime
        );

        console.log('API Route - Events fetched:', rawEvents ?
            `${Array.isArray(rawEvents) ? rawEvents.length : 1} events` :
            'No events');

        const mappedEvents = mapGoogleEventsToAppEvents(rawEvents || []);

        return NextResponse.json({
            success: true,
            data: mappedEvents,
            raw: rawEvents || []
        });
    } catch (error) {
        console.error("Error fetching calendar events:", error);
        return NextResponse.json(
            {
                success: false,
                error: (error as Error).message
            },
            { status: 500 }
        );
    }
}
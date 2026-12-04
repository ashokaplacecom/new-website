export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  organizingBody: string;
  description: string;
  category: "clubs" | "societies" | "departments" | "ministries" | "others";
  organization: string;
  mandatory?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  category: "clubs" | "societies" | "departments" | "ministries" | "others";
}

export type CalendarView = "month" | "week" | "list" | "today";

export interface Preferences {
  selectedOrganizations: string[];
  selectedCategories: string[];
  categoryColors: Record<string, string>;
}

/**
 * Computes the time range for calendar event fetching:
 * - If startTime and endTime are explicitly provided, uses them directly.
 * - If view === 'week': computes start of week (Sunday 00:00:00 IST) to end of week (Saturday 23:59:59 IST).
 * - If view === 'month' (or default): computes from the start of the visible month grid
 *   (Sunday on or before 1st of that month) through 42 days (6 full weeks), covering all past and future events in that month.
 */
export function computeCalendarDateRange(searchParams: URLSearchParams) {
  const explicitStart = searchParams.get('startTime');
  const explicitEnd = searchParams.get('endTime');
  if (explicitStart && explicitEnd) {
    return { startTime: explicitStart, endTime: explicitEnd };
  }

  const view = searchParams.get('view'); // 'month' | 'week'
  const dateParam = searchParams.get('date');

  // Reference date (defaults to current date in IST)
  let refDate = dateParam ? new Date(dateParam) : new Date();
  if (isNaN(refDate.getTime())) {
    refDate = new Date();
  }

  // Get IST date components (Asia/Kolkata)
  const istString = refDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD
  const [year, month, day] = istString.split('-').map(Number); // month is 1-12

  if (view === 'week') {
    const d = new Date(Date.UTC(year, month - 1, day));
    const dayOfWeek = d.getUTCDay();

    const startOfWeek = new Date(Date.UTC(year, month - 1, day - dayOfWeek));
    const startStr = startOfWeek.toISOString().slice(0, 10);
    const startTime = `${startStr}T00:00:00+05:30`;

    const endOfWeek = new Date(Date.UTC(year, month - 1, day - dayOfWeek + 6));
    const endStr = endOfWeek.toISOString().slice(0, 10);
    const endTime = `${endStr}T23:59:59+05:30`;

    return { startTime, endTime };
  }

  // Default: 'month' view
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const firstDayOfWeek = firstOfMonth.getUTCDay();

  const gridStart = new Date(Date.UTC(year, month - 1, 1 - firstDayOfWeek));
  const gridStartStr = gridStart.toISOString().slice(0, 10);
  const startTime = `${gridStartStr}T00:00:00+05:30`;

  const gridEnd = new Date(Date.UTC(year, month - 1, 1 - firstDayOfWeek + 41));
  const gridEndStr = gridEnd.toISOString().slice(0, 10);
  const endTime = `${gridEndStr}T23:59:59+05:30`;

  return { startTime, endTime };
}

export interface GoogleCalendarEventInput {
  id?: string;
  summary?: string;
  location?: string;
  description?: string;
  mandatory?: boolean;
  start?: {
    dateTime?: string;
    date?: string;
  };
  extendedProperties?: {
    shared?: Record<string, string>;
    private?: Record<string, string>;
  };
  title?: string;
  date?: string;
  time?: string;
  venue?: string;
}

export function mapGoogleEventsToAppEvents(googleEvents: GoogleCalendarEventInput[]): Event[] {
  if (!Array.isArray(googleEvents) || googleEvents.length === 0) {
    return [];
  }

  return googleEvents.map(event => {
    // If already mapped to Event, return as-is
    if (event.title && event.date && event.time && event.venue !== undefined) {
      return event as unknown as Event;
    }

    const startDate = event.start?.dateTime
      ? new Date(event.start.dateTime)
      : event.start?.date
        ? new Date(event.start.date)
        : new Date();

    const formattedDate = startDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Kolkata'
    });

    const formattedTime = startDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata'
    });

    let organizingBody = 'Unknown';
    let category: Event['category'] = 'others';

    if (event.extendedProperties) {
      const orgBody = event.extendedProperties.shared?.orgBody || event.extendedProperties.private?.orgBody;
      if (orgBody) {
        organizingBody = orgBody;
        if (orgBody.toLowerCase().includes('club')) category = 'clubs';
        else if (orgBody.toLowerCase().includes('society')) category = 'societies';
        else if (orgBody.toLowerCase().includes('department')) category = 'departments';
        else if (orgBody.toLowerCase().includes('ministry')) category = 'ministries';
      }
    } else if (event.description) {
      if (event.description.includes('Club:')) {
        category = 'clubs';
        const match = event.description.match(/Club:\s*([^\n]+)/);
        if (match) organizingBody = match[1].trim();
      } else if (event.description.includes('Society:')) {
        category = 'societies';
        const match = event.description.match(/Society:\s*([^\n]+)/);
        if (match) organizingBody = match[1].trim();
      } else if (event.description.includes('Department:')) {
        category = 'departments';
        const match = event.description.match(/Department:\s*([^\n]+)/);
        if (match) organizingBody = match[1].trim();
      } else if (event.description.includes('Ministry:')) {
        category = 'ministries';
        const match = event.description.match(/Ministry:\s*([^\n]+)/);
        if (match) organizingBody = match[1].trim();
      }
    }

    const venue = event.location || 'TBD';
    const organizationId = organizingBody.toLowerCase().replace(/\s+/g, '-');
    const isMandatory = Boolean(
      event.mandatory ||
      event.description?.toLowerCase().includes('mandatory') ||
      event.summary?.toLowerCase().includes('mandatory')
    );

    return {
      id: event.id || `event-${Math.random().toString(36).substr(2, 9)}`,
      title: event.summary || 'Untitled Event',
      date: formattedDate,
      time: formattedTime,
      venue: venue,
      organizingBody: organizingBody,
      description: event.description || 'No description available',
      category: category,
      organization: organizationId,
      mandatory: isMandatory,
    };
  });
}

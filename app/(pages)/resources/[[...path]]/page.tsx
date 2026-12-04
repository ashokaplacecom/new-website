import { getResourceTree, findNodeByPath, getBreadcrumbs, ResourceNode } from '@/lib/resources';
import { ResourceExplorer } from '@/components/resource-explorer';
import { getEvents } from '@/lib/apis/calendar';
import {
  computeCalendarDateRange,
  mapGoogleEventsToAppEvents,
  type Event as CalendarEvent,
} from '@/components/events-calendar/types/calendar';
import { notFound } from 'next/navigation';

interface PageProps {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ tab?: string }>;
}

export const dynamic = 'force-dynamic';

async function fetchInitialCalendarEvents(): Promise<CalendarEvent[]> {
  const calId = process.env.GOOGLE_CALENDAR_ID;
  const hasReadCredentials =
    Boolean(process.env.GOOGLE_API_TOKEN_READONLY) ||
    Boolean(
      process.env.DRIVE_CLIENT_ID &&
      process.env.DRIVE_CLIENT_SECRET &&
      process.env.GOOGLE_REFRESH_TOKEN
    );

  if (!calId || !hasReadCredentials) {
    return [];
  }

  try {
    const { startTime, endTime } = computeCalendarDateRange(new URLSearchParams({ view: 'month' }));
    const rawEvents = await getEvents(calId, startTime, endTime);
    return mapGoogleEventsToAppEvents(rawEvents || []);
  } catch (error) {
    console.error('Error fetching initial calendar events:', error);
    return [];
  }
}

export default async function ResourcesPage({ params, searchParams }: PageProps) {
  const [{ path: pathSegments }, { tab }] = await Promise.all([params, searchParams]);

  let currentNodes: ResourceNode[];
  let breadcrumbs: { name: string; href: string }[];
  let currentNode: ResourceNode | null = null;

  if (!pathSegments || pathSegments.length === 0) {
    // Root: show the two top-level folders
    currentNodes = getResourceTree();
    breadcrumbs = [{ name: 'Resources', href: '/resources' }];
  } else {
    currentNode = findNodeByPath(pathSegments);
    if (!currentNode) return notFound();
    
    if (currentNode.type === 'file') {
      // Redirect to file serving — handled below via publicUrl
      currentNodes = [];
      breadcrumbs = getBreadcrumbs(pathSegments);
    } else {
      currentNodes = currentNode.children ?? [];
      breadcrumbs = getBreadcrumbs(pathSegments);
    }
  }

  const initialEvents = await fetchInitialCalendarEvents();
  const initialTab = tab === 'calendar' ? 'calendar' : 'resources';

  return (
    <ResourceExplorer
      nodes={currentNodes}
      breadcrumbs={breadcrumbs}
      currentNode={currentNode}
      initialEvents={initialEvents}
      initialTab={initialTab}
    />
  );
}

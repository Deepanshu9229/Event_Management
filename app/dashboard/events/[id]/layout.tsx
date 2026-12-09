import Link from 'next/link';
import { EventStatus } from '@prisma/client';
import { getOwnedEvent } from '@/lib/auth';
import { EventActions } from '@/components/EventActions';
import { CopyPublicLink, EventTabs } from '@/components/EventTabs';
import { Badge } from '@/components/ui/badge';

function statusVariant(status: EventStatus) {
  if (status === 'PUBLISHED') return 'default';
  if (status === 'CANCELLED') return 'destructive';
  if (status === 'CLOSED') return 'secondary';
  return 'outline';
}

export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getOwnedEvent(id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link href="/dashboard" className="text-xs text-muted-foreground hover:text-foreground">
            ← All events
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{event.name}</h1>
            <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
          </div>
          <CopyPublicLink slug={event.slug} />
        </div>
        <EventActions eventId={event.id} status={event.status} />
      </div>

      <EventTabs eventId={event.id} />

      <div>{children}</div>
    </div>
  );
}

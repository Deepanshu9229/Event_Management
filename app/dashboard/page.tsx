import Link from 'next/link';
import { EventStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { requireOrg } from '@/lib/auth';
import { formatIstDateTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type DashboardEvent = {
  id: string;
  name: string;
  slug: string;
  status: EventStatus;
  startsAt: Date;
  endsAt: Date;
  registeredCount: number;
  capacity: number;
};

function statusVariant(status: EventStatus) {
  if (status === 'PUBLISHED') return 'default';
  if (status === 'CANCELLED') return 'destructive';
  if (status === 'CLOSED') return 'secondary';
  return 'outline';
}

function EventList({
  events,
  emptyText,
}: {
  events: DashboardEvent[];
  emptyText: string;
}) {
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div className="divide-y">
      {events.map((event) => (
        <div
          key={event.id}
          className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/dashboard/events/${event.id}`}
                className="truncate font-medium hover:underline"
              >
                {event.name}
              </Link>
              <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {formatIstDateTime(event.startsAt)} IST · {event.registeredCount}/{event.capacity}{' '}
              registered
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/events/${event.id}/edit`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Edit
            </Link>
            <Link
              href={`/dashboard/events/${event.id}`}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Participants
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function DashboardPage() {
  const org = await requireOrg();
  const now = new Date();

  const [
    totalEvents,
    activeEvents,
    registrationAgg,
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  ] = await Promise.all([
    prisma.event.count({ where: { organizationId: org.id } }),
    prisma.event.count({
      where: {
        organizationId: org.id,
        status: 'PUBLISHED',
        endsAt: { gt: now },
      },
    }),
    prisma.event.aggregate({
      where: { organizationId: org.id },
      _sum: { registeredCount: true },
    }),
    prisma.event.findMany({
      where: { organizationId: org.id, endsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        startsAt: true,
        endsAt: true,
        registeredCount: true,
        capacity: true,
      },
    }),
    prisma.event.findMany({
      where: { organizationId: org.id, endsAt: { lt: now } },
      orderBy: { startsAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        startsAt: true,
        endsAt: true,
        registeredCount: true,
        capacity: true,
      },
    }),
    prisma.registration.findMany({
      where: { event: { organizationId: org.id } },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true,
        eventId: true,
        event: { select: { name: true } },
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  const totalRegistrations = registrationAgg._sum.registeredCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{org.name} Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {org.email} · {org.phone}
          </p>
        </div>
        <Link href="/dashboard/events/new" className={buttonVariants()}>
          New event
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total events</CardDescription>
            <CardTitle className="text-3xl">{totalEvents}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Created by {org.name}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active events</CardDescription>
            <CardTitle className="text-3xl">{activeEvents}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Published and not ended yet
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total registrations</CardDescription>
            <CardTitle className="text-3xl">{totalRegistrations}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across all your events
          </CardContent>
        </Card>
      </div>

      {totalEvents === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No events yet</CardTitle>
            <CardDescription>
              Create your first event to customize a landing page, set up tickets, and start
              collecting registrations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/events/new" className={buttonVariants()}>
              Create your first event
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming events ({upcomingEvents.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <EventList events={upcomingEvents} emptyText="No upcoming events." />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Past events ({pastEvents.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <EventList events={pastEvents} emptyText="No past events." />
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Recent registrations</CardTitle>
              <CardDescription>Latest 5 participants across your events</CardDescription>
            </CardHeader>
            <CardContent>
              {recentRegistrations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No registrations yet.</p>
              ) : (
                <div className="divide-y">
                  {recentRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={`/dashboard/events/${reg.eventId}/participants/${reg.id}`}
                          className="block truncate text-sm font-medium hover:underline"
                        >
                          {reg.fullName}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {reg.event.name} · {reg.ticketCategory.name}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatIstDateTime(reg.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

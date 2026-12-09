import Link from 'next/link';
import { prisma } from '@/lib/db';
import { requireOrg } from '@/lib/auth';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function DashboardPage() {
  const org = await requireOrg();
  const events = await prisma.event.findMany({
    where: { organizationId: org.id },
    orderBy: { startsAt: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      startsAt: true,
      registeredCount: true,
      capacity: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {org.name}</h1>
          <p className="text-sm text-muted-foreground">
            {org.email} · {org.phone}
          </p>
        </div>
        <Link href="/dashboard/events/new" className={buttonVariants()}>
          New event
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your events</CardTitle>
          <CardDescription>
            {org.description || 'Create an event and customize its landing page and tickets.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No events yet. Click &ldquo;New event&rdquo; to create your first one.
            </p>
          ) : (
            <div className="divide-y">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/events/${event.id}/edit`}
                        className="font-medium hover:underline"
                      >
                        {event.name}
                      </Link>
                      <Badge variant="outline">{event.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      /event/{event.slug} · {event.registeredCount}/{event.capacity} registered
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/events/${event.id}/edit`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Manage
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

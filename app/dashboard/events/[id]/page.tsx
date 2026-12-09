import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getOwnedEvent } from '@/lib/auth';
import { parseParticipantFilters, participantWhere } from '@/lib/participants';
import { formatIstDateTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default async function EventParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const filters = parseParticipantFilters(await searchParams);
  const event = await getOwnedEvent(id);

  const [categories, registrations] = await Promise.all([
    prisma.ticketCategory.findMany({
      where: { eventId: event.id },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, quantity: true, soldCount: true },
    }),
    prisma.registration.findMany({
      where: participantWhere(event.id, filters),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  const seatsLeft = Math.max(0, event.capacity - event.registeredCount);
  const hasFilters = Boolean(filters.q || filters.ticket || filters.from || filters.to);

  const exportParams = new URLSearchParams();
  if (filters.q) exportParams.set('q', filters.q);
  if (filters.ticket) exportParams.set('ticket', filters.ticket);
  if (filters.from) exportParams.set('from', filters.from);
  if (filters.to) exportParams.set('to', filters.to);
  const query = exportParams.toString();
  const exportHref = `/dashboard/events/${event.id}/export${query ? `?${query}` : ''}`;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total registrations</CardDescription>
            <CardTitle className="text-3xl">{event.registeredCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Out of {event.capacity} total capacity
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Seats remaining</CardDescription>
            <CardTitle className="text-3xl">{seatsLeft}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {seatsLeft === 0 ? 'Event is at full capacity' : 'Available across all categories'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Ticket categories</CardDescription>
            <CardTitle className="text-3xl">{categories.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {categories.length === 0 ? 'Add categories in the Tickets tab' : 'Active ticket tiers'}
          </CardContent>
        </Card>
      </div>

      {categories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Registrations by ticket category</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {categories.map((cat) => {
              const left = Math.max(0, cat.quantity - cat.soldCount);
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {cat.soldCount} / {cat.quantity} sold
                    </p>
                  </div>
                  <Badge variant={left === 0 ? 'destructive' : 'secondary'}>
                    {left === 0 ? 'Sold out' : `${left} left`}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Participants ({registrations.length})</CardTitle>
            <CardDescription>
              Search, filter by ticket or date, inspect answers, or export CSV.
            </CardDescription>
          </div>
          <a href={exportHref} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Export CSV
          </a>
        </CardHeader>

        <CardContent className="space-y-4">
          <form method="GET" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <div className="space-y-1 lg:col-span-2">
              <Label htmlFor="filter-q">Search</Label>
              <Input
                id="filter-q"
                name="q"
                defaultValue={filters.q}
                placeholder="Name, email, or phone..."
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-ticket">Ticket</Label>
              <select
                id="filter-ticket"
                name="ticket"
                defaultValue={filters.ticket}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">All tickets</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-from">From</Label>
              <Input id="filter-from" name="from" type="date" defaultValue={filters.from} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-to">To</Label>
              <Input id="filter-to" name="to" type="date" defaultValue={filters.to} />
            </div>

            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5">
              <Button type="submit" size="sm">
                Apply filters
              </Button>
              {hasFilters && (
                <Link
                  href={`/dashboard/events/${event.id}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Clear
                </Link>
              )}
            </div>
          </form>

          {registrations.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              {hasFilters
                ? 'No participants match your current filters.'
                : 'No participants have registered for this event yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Name</th>
                    <th className="px-3 py-2.5 font-medium">Email</th>
                    <th className="px-3 py-2.5 font-medium">Phone</th>
                    <th className="px-3 py-2.5 font-medium">Ticket</th>
                    <th className="px-3 py-2.5 font-medium">Registered at (IST)</th>
                    <th className="px-3 py-2.5 text-right font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-muted/30">
                      <td className="px-3 py-2.5 font-medium">
                        <Link
                          href={`/dashboard/events/${event.id}/participants/${reg.id}`}
                          className="hover:underline"
                        >
                          {reg.fullName}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{reg.email}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{reg.phone}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline">{reg.ticketCategory.name}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {formatIstDateTime(reg.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Link
                          href={`/dashboard/events/${event.id}/participants/${reg.id}`}
                          className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

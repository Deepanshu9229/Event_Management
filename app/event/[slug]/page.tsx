import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { defaultPage, formSchema, pageSchema } from '@/lib/schemas';
import { formatIstDateTime } from '@/lib/utils';
import { LandingPage } from '@/components/LandingPage';
import { RegistrationForm } from '@/components/RegistrationForm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      organization: { select: { name: true } },
      ticketCategories: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, quantity: true, soldCount: true },
      },
    },
  });

  if (!event || event.status === 'DRAFT') {
    notFound();
  }

  const parsedPage = pageSchema.safeParse(event.page);
  const page = parsedPage.success
    ? parsedPage.data
    : defaultPage({ name: event.name, description: event.description });

  const parsedForm = formSchema.safeParse(event.form);
  const fields = parsedForm.success ? parsedForm.data : [];

  const now = new Date();
  const overallSeatsLeft = Math.max(0, event.capacity - event.registeredCount);
  const anyTicketLeft = event.ticketCategories.some((t) => t.quantity - t.soldCount > 0);

  let closedReason: string | null = null;
  if (event.status === 'CANCELLED') {
    closedReason = 'Event cancelled';
  } else if (event.status === 'CLOSED') {
    closedReason = 'Registration closed';
  } else if (now < event.registrationStartsAt) {
    closedReason = `Not open yet (opens ${formatIstDateTime(event.registrationStartsAt)} IST)`;
  } else if (now > event.registrationEndsAt) {
    closedReason = 'Registration closed';
  } else if (overallSeatsLeft <= 0 || !anyTicketLeft) {
    closedReason = 'Sold out';
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: page.backgroundColor }}>
      {event.status === 'CANCELLED' && (
        <div className="bg-destructive px-4 py-2.5 text-center text-sm font-medium text-white">
          This event has been cancelled by the organizer.
        </div>
      )}

      <LandingPage
        event={{
          name: event.name,
          category: event.category,
          isOnline: event.isOnline,
          location: event.location,
          startsAt: event.startsAt.toISOString(),
          endsAt: event.endsAt.toISOString(),
          contactEmail: event.contactEmail,
          contactPhone: event.contactPhone,
          bannerUrl: event.bannerUrl,
          logoUrl: event.logoUrl,
          organizationName: event.organization.name,
        }}
        page={page}
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-16 sm:px-6">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Tickets &amp; Availability</CardTitle>
              <CardDescription>Free registration</CardDescription>
            </div>
            <Badge variant={overallSeatsLeft > 0 ? 'secondary' : 'destructive'}>
              {overallSeatsLeft > 0
                ? `${overallSeatsLeft} overall seats left`
                : 'Event sold out'}
            </Badge>
          </CardHeader>
          <CardContent>
            {event.ticketCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No ticket categories available.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {event.ticketCategories.map((ticket) => {
                  const left = Math.max(0, ticket.quantity - ticket.soldCount);
                  return (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between rounded-lg border p-3 text-sm"
                    >
                      <span className="font-medium">{ticket.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {left === 0 ? 'Sold out' : `${left} / ${ticket.quantity} left`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {closedReason ? (
          <Card>
            <CardHeader>
              <CardTitle>Registration unavailable</CardTitle>
              <CardDescription className="text-base font-medium text-foreground">
                {closedReason}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <RegistrationForm
            slug={event.slug}
            fields={fields}
            tickets={event.ticketCategories}
          />
        )}
      </div>
    </div>
  );
}

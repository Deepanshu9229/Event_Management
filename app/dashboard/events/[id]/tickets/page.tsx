import { prisma } from '@/lib/db';
import { getOwnedEvent } from '@/lib/auth';
import { TicketsEditor } from '@/components/TicketsEditor';

export default async function EventTicketsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getOwnedEvent(id);
  const categories = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, quantity: true, soldCount: true },
  });

  return (
    <TicketsEditor
      eventId={event.id}
      capacity={event.capacity}
      registeredCount={event.registeredCount}
      registrationStartsAt={event.registrationStartsAt.toISOString()}
      registrationEndsAt={event.registrationEndsAt.toISOString()}
      initialCategories={categories}
    />
  );
}

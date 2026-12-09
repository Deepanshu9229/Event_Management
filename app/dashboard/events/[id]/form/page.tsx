import { prisma } from '@/lib/db';
import { getOwnedEvent } from '@/lib/auth';
import { formSchema } from '@/lib/schemas';
import { FormBuilder } from '@/components/FormBuilder';

export default async function EventFormBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getOwnedEvent(id);
  const tickets = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, quantity: true, soldCount: true },
  });

  const parsed = formSchema.safeParse(event.form);
  const initialFields = parsed.success ? parsed.data : [];

  return (
    <FormBuilder
      eventId={event.id}
      eventSlug={event.slug}
      initialFields={initialFields}
      tickets={tickets}
    />
  );
}

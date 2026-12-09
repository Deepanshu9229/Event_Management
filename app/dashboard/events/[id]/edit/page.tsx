import { getOwnedEvent } from '@/lib/auth';
import { EventForm } from '@/components/EventForm';

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getOwnedEvent(id);

  return (
    <EventForm
      mode="edit"
      eventId={event.id}
      initial={{
        name: event.name,
        slug: event.slug,
        description: event.description,
        category: event.category,
        isOnline: event.isOnline,
        location: event.location,
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt.toISOString(),
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
        bannerUrl: event.bannerUrl ?? '',
        logoUrl: event.logoUrl ?? '',
      }}
    />
  );
}

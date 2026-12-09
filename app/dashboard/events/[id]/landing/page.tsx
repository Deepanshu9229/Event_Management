import { getOwnedEvent, requireOrg } from '@/lib/auth';
import { defaultPage, pageSchema } from '@/lib/schemas';
import { PageBuilder } from '@/components/PageBuilder';

export default async function EventLandingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [org, event] = await Promise.all([requireOrg(), getOwnedEvent(id)]);

  const parsed = pageSchema.safeParse(event.page);
  const initialPage = parsed.success
    ? parsed.data
    : defaultPage({ name: event.name, description: event.description });

  return (
    <PageBuilder
      event={{
        id: event.id,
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
        organizationName: org.name,
      }}
      initialPage={initialPage}
    />
  );
}

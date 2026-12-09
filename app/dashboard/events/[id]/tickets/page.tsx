import Link from 'next/link';
import { getOwnedEvent } from '@/lib/auth';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function EventTicketsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getOwnedEvent(id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ticket categories & registration window</CardTitle>
        <CardDescription>
          Default capacity is {event.capacity}. Ticket editor will be added in Step 3.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href={`/dashboard/events/${event.id}/edit`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Edit details
        </Link>
      </CardContent>
    </Card>
  );
}

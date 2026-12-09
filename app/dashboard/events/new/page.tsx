import Link from 'next/link';
import { requireOrg } from '@/lib/auth';
import { EventForm } from '@/components/EventForm';
import { buttonVariants } from '@/components/ui/button';

export default async function NewEventPage() {
  const org = await requireOrg();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Create new event</h1>
          <p className="text-sm text-muted-foreground">
            Step 1: Enter basic details. You will configure tickets, landing page, and form next.
          </p>
        </div>
        <Link href="/dashboard" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Back to dashboard
        </Link>
      </div>

      <EventForm
        mode="create"
        initial={{
          name: '',
          slug: '',
          description: '',
          category: 'Conference',
          isOnline: false,
          location: '',
          startsAt: '',
          endsAt: '',
          contactEmail: org.email,
          contactPhone: org.phone,
          bannerUrl: '',
          logoUrl: '',
        }}
      />
    </div>
  );
}

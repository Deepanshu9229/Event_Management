import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getOwnedEvent } from '@/lib/auth';
import { formSchema } from '@/lib/schemas';
import { formatIstDateTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function formatAnswer(value: unknown) {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map(String).join(', ') : '—';
  }
  const str = value === null || value === undefined ? '' : String(value).trim();
  return str || '—';
}

export default async function ParticipantDetailPage({
  params,
}: {
  params: Promise<{ id: string; regId: string }>;
}) {
  const { id, regId } = await params;
  const event = await getOwnedEvent(id);

  const registration = await prisma.registration.findFirst({
    where: { id: regId, eventId: event.id },
    include: { ticketCategory: { select: { name: true } } },
  });

  if (!registration) {
    notFound();
  }

  const parsedForm = formSchema.safeParse(event.form);
  const fields = parsedForm.success ? parsedForm.data : [];

  const rawAnswers =
    registration.answers &&
    typeof registration.answers === 'object' &&
    !Array.isArray(registration.answers)
      ? (registration.answers as Record<string, unknown>)
      : {};

  const orderedEntries: Array<{ label: string; value: unknown }> = [];
  const seen = new Set<string>();
  for (const field of fields) {
    seen.add(field.label);
    orderedEntries.push({ label: field.label, value: rawAnswers[field.label] });
  }
  for (const [label, value] of Object.entries(rawAnswers)) {
    if (!seen.has(label)) {
      orderedEntries.push({ label, value });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/dashboard/events/${event.id}`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          ← Back to participants
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl">{registration.fullName}</CardTitle>
              <CardDescription className="font-mono text-xs">
                Registration ID: {registration.id}
              </CardDescription>
            </div>
            <Badge>{registration.ticketCategory.name}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid gap-4 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Email</dt>
              <dd className="mt-0.5 font-medium">{registration.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Phone</dt>
              <dd className="mt-0.5 font-medium">{registration.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Registered at (IST)</dt>
              <dd className="mt-0.5 font-medium">
                {formatIstDateTime(registration.createdAt)} IST
              </dd>
            </div>
          </dl>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Custom form responses</h2>
            {orderedEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No custom form fields for this registration.
              </p>
            ) : (
              <dl className="divide-y rounded-lg border">
                {orderedEntries.map((entry) => (
                  <div
                    key={entry.label}
                    className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[220px_1fr]"
                  >
                    <dt className="font-medium text-muted-foreground">{entry.label}</dt>
                    <dd className="whitespace-pre-line">{formatAnswer(entry.value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

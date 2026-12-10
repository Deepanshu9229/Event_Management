import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DownloadIcon } from 'lucide-react';
import QRCode from 'qrcode';
import { prisma } from '@/lib/db';
import { formatIstDateTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function RegistrationDonePage({
  params,
}: {
  params: Promise<{ slug: string; regId: string }>;
}) {
  const { slug, regId } = await params;

  const registration = await prisma.registration.findFirst({
    where: {
      id: regId,
      event: { slug },
    },
    include: {
      ticketCategory: { select: { name: true } },
      event: {
        select: {
          name: true,
          slug: true,
          status: true,
          isOnline: true,
          location: true,
          startsAt: true,
          endsAt: true,
        },
      },
    },
  });

  if (!registration || registration.event.status === 'DRAFT') {
    notFound();
  }

  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({
      id: registration.id,
      event: registration.event.slug,
      name: registration.fullName,
      ticket: registration.ticketCategory.name,
    }),
    { width: 240, margin: 2 },
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <Badge className="mb-1 w-fit">Confirmed</Badge>
          <CardTitle className="text-2xl">You&apos;re registered!</CardTitle>
          <CardDescription>
            Keep your registration ID handy for event check-in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border bg-muted/40 p-4">
            <p className="text-xs font-medium text-muted-foreground">Registration ID</p>
            <p className="mt-0.5 font-mono text-base font-semibold break-all">
              {registration.id}
            </p>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Attendee</dt>
              <dd className="text-right font-medium">{registration.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="text-right font-medium">{registration.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Ticket</dt>
              <dd className="text-right font-medium">{registration.ticketCategory.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Event</dt>
              <dd className="text-right font-medium">{registration.event.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">When</dt>
              <dd className="text-right font-medium">
                {formatIstDateTime(registration.event.startsAt)} –{' '}
                {formatIstDateTime(registration.event.endsAt)} IST
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">
                {registration.event.isOnline ? 'Link' : 'Venue'}
              </dt>
              <dd className="text-right font-medium">{registration.event.location}</dd>
            </div>
          </dl>

          <div className="flex flex-col items-center gap-3 rounded-lg border bg-muted/20 p-4 text-center">
            <Image
              src={qrDataUrl}
              alt={`QR ticket for ${registration.id}`}
              width={180}
              height={180}
              unoptimized
              className="rounded-md border bg-white p-1.5"
            />
            <a
              href={qrDataUrl}
              download={`ticket-${registration.id}.png`}
              className={buttonVariants({ size: 'sm' })}
            >
              <DownloadIcon className="size-4" />
              Download QR ticket
            </a>
          </div>

          <Link
            href={`/event/${registration.event.slug}`}
            className={buttonVariants({ variant: 'outline', className: 'w-full' })}
          >
            Back to event page
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

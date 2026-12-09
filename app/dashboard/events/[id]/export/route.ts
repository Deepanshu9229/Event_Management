import { prisma } from '@/lib/db';
import { getOwnedEvent } from '@/lib/auth';
import { parseParticipantFilters, participantWhere, toCsv } from '@/lib/participants';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const event = await getOwnedEvent(id);

  const { searchParams } = new URL(request.url);
  const filters = parseParticipantFilters(searchParams);

  const rows = await prisma.registration.findMany({
    where: participantWhere(event.id, filters),
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      createdAt: true,
      answers: true,
      ticketCategory: { select: { name: true } },
    },
  });

  const csv = toCsv(rows);

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${event.slug}-participants.csv"`,
    },
  });
}

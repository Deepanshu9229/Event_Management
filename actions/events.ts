'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getOwnedEvent, requireOrg } from '@/lib/auth';
import { defaultPage, eventSchema } from '@/lib/schemas';

export async function createEvent(data: unknown) {
  const org = await requireOrg();
  const parsed = eventSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let eventId: string;
  try {
    const created = await prisma.event.create({
      data: {
        ...parsed.data,
        bannerUrl: parsed.data.bannerUrl || null,
        logoUrl: parsed.data.logoUrl || null,
        organizationId: org.id,
        capacity: 100,
        registrationStartsAt: new Date(),
        registrationEndsAt: parsed.data.startsAt,
        page: defaultPage({
          name: parsed.data.name,
          description: parsed.data.description,
        }),
        form: [],
      },
      select: { id: true },
    });
    eventId = created.id;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'This link is taken' };
    }
    throw err;
  }

  revalidatePath('/dashboard');
  redirect(`/dashboard/events/${eventId}/tickets`);
}

export async function updateEvent(eventId: string, data: unknown) {
  const event = await getOwnedEvent(eventId);
  const parsed = eventSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await prisma.event.update({
      where: { id: event.id },
      data: {
        ...parsed.data,
        bannerUrl: parsed.data.bannerUrl || null,
        logoUrl: parsed.data.logoUrl || null,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'This link is taken' };
    }
    throw err;
  }

  revalidatePath(`/dashboard/events/${event.id}`, 'layout');
  revalidatePath(`/dashboard/events/${event.id}/edit`);
  revalidatePath('/dashboard');
  revalidatePath(`/event/${event.slug}`);
  if (parsed.data.slug !== event.slug) {
    revalidatePath(`/event/${parsed.data.slug}`);
  }

  return { error: null };
}

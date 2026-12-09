'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getOwnedEvent, requireOrg } from '@/lib/auth';
import {
  defaultPage,
  eventSchema,
  eventStatusSchema,
  formSchema,
  pageSchema,
  ticketsSchema,
} from '@/lib/schemas';

class TicketValidationError extends Error {}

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

export async function saveTickets(eventId: string, data: unknown) {
  const event = await getOwnedEvent(eventId);
  const parsed = ticketsSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message, categories: null };

  const { capacity, registrationStartsAt, registrationEndsAt, categories } = parsed.data;

  try {
    const savedCategories = await prisma.$transaction(async (tx) => {
      const currentEvent = await tx.event.findUniqueOrThrow({
        where: { id: event.id },
        select: { registeredCount: true },
      });

      if (capacity < currentEvent.registeredCount) {
        throw new TicketValidationError(
          `Capacity cannot be less than current registrations (${currentEvent.registeredCount})`,
        );
      }

      const existing = await tx.ticketCategory.findMany({
        where: { eventId: event.id },
      });
      const existingById = new Map(existing.map((c) => [c.id, c]));
      const incomingIds = new Set(categories.map((c) => c.id).filter((id): id is string => Boolean(id)));

      const toDelete = existing.filter((c) => !incomingIds.has(c.id));
      for (const row of toDelete) {
        if (row.soldCount > 0) {
          throw new TicketValidationError(
            `Cannot delete "${row.name}" because ${row.soldCount} ticket(s) have been sold`,
          );
        }
      }

      for (const row of categories) {
        if (!row.id) continue;
        const match = existingById.get(row.id);
        if (!match) throw new TicketValidationError('Ticket category not found');
        if (row.quantity < match.soldCount) {
          throw new TicketValidationError(
            `Cannot set "${row.name}" quantity below sold count (${match.soldCount})`,
          );
        }
      }

      if (toDelete.length > 0) {
        await tx.ticketCategory.deleteMany({
          where: { id: { in: toDelete.map((c) => c.id) } },
        });
      }

      await tx.event.update({
        where: { id: event.id },
        data: { capacity, registrationStartsAt, registrationEndsAt },
      });

      const updated: Array<{ id: string; name: string; quantity: number; soldCount: number }> = [];
      for (const row of categories) {
        if (row.id) {
          const item = await tx.ticketCategory.update({
            where: { id: row.id },
            data: { name: row.name, quantity: row.quantity },
            select: { id: true, name: true, quantity: true, soldCount: true },
          });
          updated.push(item);
        } else {
          const item = await tx.ticketCategory.create({
            data: { eventId: event.id, name: row.name, quantity: row.quantity },
            select: { id: true, name: true, quantity: true, soldCount: true },
          });
          updated.push(item);
        }
      }

      return updated;
    });

    revalidatePath(`/dashboard/events/${event.id}`, 'layout');
    revalidatePath(`/dashboard/events/${event.id}/tickets`);
    revalidatePath(`/dashboard/events/${event.id}`);
    revalidatePath('/dashboard');
    revalidatePath(`/event/${event.slug}`);

    return { error: null, categories: savedCategories };
  } catch (err) {
    if (err instanceof TicketValidationError) {
      return { error: err.message, categories: null };
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'Ticket category names must be unique', categories: null };
    }
    throw err;
  }
}

export async function savePage(eventId: string, data: unknown) {
  const event = await getOwnedEvent(eventId);
  const parsed = pageSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await prisma.event.update({
    where: { id: event.id },
    data: { page: parsed.data },
  });

  revalidatePath(`/dashboard/events/${event.id}/landing`);
  revalidatePath(`/event/${event.slug}`);

  return { error: null };
}

export async function saveForm(eventId: string, data: unknown) {
  const event = await getOwnedEvent(eventId);
  const parsed = formSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await prisma.event.update({
    where: { id: event.id },
    data: { form: parsed.data },
  });

  revalidatePath(`/dashboard/events/${event.id}/form`);
  revalidatePath(`/event/${event.slug}`);

  return { error: null };
}

export async function setStatus(eventId: string, status: unknown) {
  const event = await getOwnedEvent(eventId);
  const parsed = eventStatusSchema.safeParse(status);
  if (!parsed.success) return { error: 'Invalid status' };

  const nextStatus = parsed.data;
  if (nextStatus === event.status) return { error: null };

  if (nextStatus === 'PUBLISHED') {
    if (event.status !== 'DRAFT' && event.status !== 'CLOSED') {
      return { error: 'Only draft or closed events can be published' };
    }
    const ticketCount = await prisma.ticketCategory.count({
      where: { eventId: event.id },
    });
    if (ticketCount === 0) {
      return { error: 'Add at least one ticket category before publishing' };
    }
  } else if (nextStatus === 'CLOSED' && event.status !== 'PUBLISHED') {
    return { error: 'Only published events can be closed' };
  }

  await prisma.event.update({
    where: { id: event.id },
    data: { status: nextStatus },
  });

  revalidatePath(`/dashboard/events/${event.id}`, 'layout');
  revalidatePath('/dashboard');
  revalidatePath(`/event/${event.slug}`);

  return { error: null };
}

export async function deleteEvent(eventId: string) {
  const event = await getOwnedEvent(eventId);

  // Clear registrations first because Registration.ticketCategoryId has onDelete: NoAction
  await prisma.$transaction([
    prisma.registration.deleteMany({ where: { eventId: event.id } }),
    prisma.event.delete({ where: { id: event.id } }),
  ]);

  revalidatePath('/dashboard');
  revalidatePath(`/event/${event.slug}`);
  redirect('/dashboard');
}

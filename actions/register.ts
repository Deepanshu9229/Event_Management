'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { sendConfirmation } from '@/lib/email';
import { formSchema, registrationSchema, type FormField } from '@/lib/schemas';

class RegistrationError extends Error {}

const EMAIL_CHECK = z.email();

function validateAnswers(
  fields: FormField[],
  rawAnswers: Record<string, string | string[]>,
): { error: string; answers: null } | { error: null; answers: Record<string, string | string[]> } {
  const cleaned: Record<string, string | string[]> = {};

  for (const field of fields) {
    const raw = rawAnswers[field.label];

    if (field.type === 'checkbox') {
      const list = Array.isArray(raw) ? raw.map((v) => String(v).trim()).filter(Boolean) : [];
      const unique = Array.from(new Set(list));
      if (field.required && unique.length === 0) {
        return { error: `${field.label} is required`, answers: null };
      }
      if (unique.some((v) => !field.options.includes(v))) {
        return { error: `Invalid option selected for ${field.label}`, answers: null };
      }
      cleaned[field.label] = unique;
      continue;
    }

    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) {
      if (field.required) {
        return { error: `${field.label} is required`, answers: null };
      }
      cleaned[field.label] = '';
      continue;
    }

    if (field.type === 'email' && !EMAIL_CHECK.safeParse(val).success) {
      return { error: `${field.label} must be a valid email address`, answers: null };
    }
    if (field.type === 'phone' && !/^[6-9][0-9]{9}$/.test(val)) {
      return { error: `${field.label} must be a 10-digit Indian mobile number`, answers: null };
    }
    if (field.type === 'number' && !Number.isFinite(Number(val))) {
      return { error: `${field.label} must be a valid number`, answers: null };
    }
    if (
      field.type === 'date' &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(val) || Number.isNaN(Date.parse(val)))
    ) {
      return { error: `${field.label} must be a valid date`, answers: null };
    }
    if ((field.type === 'select' || field.type === 'radio') && !field.options.includes(val)) {
      return { error: `Invalid option selected for ${field.label}`, answers: null };
    }

    cleaned[field.label] = field.type === 'email' ? val.toLowerCase() : val;
  }

  return { error: null, answers: cleaned };
}

export async function register(slug: string, data: unknown) {
  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      status: true,
      location: true,
      startsAt: true,
      endsAt: true,
      form: true,
    },
  });
  if (!event || event.status === 'DRAFT') {
    return { error: 'Event not found' };
  }

  const parsed = registrationSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const parsedForm = formSchema.safeParse(event.form);
  const fields = parsedForm.success ? parsedForm.data : [];
  const checked = validateAnswers(fields, parsed.data.answers);
  if (checked.error !== null) return { error: checked.error };

  const { ticketCategoryId, fullName, email, phone } = parsed.data;
  const now = new Date();

  let registration: {
    id: string;
    fullName: string;
    email: string;
    ticketCategory: { name: string };
  };

  try {
    registration = await prisma.$transaction(async (tx) => {
      const eventUpdate = await tx.event.updateMany({
        where: {
          id: event.id,
          status: 'PUBLISHED',
          registrationStartsAt: { lte: now },
          registrationEndsAt: { gte: now },
          registeredCount: { lt: prisma.event.fields.capacity },
        },
        data: { registeredCount: { increment: 1 } },
      });
      if (eventUpdate.count === 0) {
        throw new RegistrationError('Registration is closed or full');
      }

      const ticketUpdate = await tx.ticketCategory.updateMany({
        where: {
          id: ticketCategoryId,
          eventId: event.id,
          soldCount: { lt: prisma.ticketCategory.fields.quantity },
        },
        data: { soldCount: { increment: 1 } },
      });
      if (ticketUpdate.count === 0) {
        throw new RegistrationError('This ticket category is sold out');
      }

      return tx.registration.create({
        data: {
          eventId: event.id,
          ticketCategoryId,
          fullName,
          email,
          phone,
          answers: checked.answers,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          ticketCategory: { select: { name: true } },
        },
      });
    });
  } catch (err) {
    if (err instanceof RegistrationError) {
      return { error: err.message };
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'This email is already registered for this event' };
    }
    throw err;
  }

  try {
    await sendConfirmation(
      {
        id: registration.id,
        fullName: registration.fullName,
        email: registration.email,
        ticketCategoryName: registration.ticketCategory.name,
      },
      {
        slug: event.slug,
        name: event.name,
        location: event.location,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
      },
    );
  } catch (err) {
    console.error('Failed to send confirmation email:', err);
  }

  revalidatePath(`/event/${event.slug}`);
  revalidatePath(`/dashboard/events/${event.id}`);
  revalidatePath('/dashboard');
  redirect(`/event/${event.slug}/done/${registration.id}`);
}

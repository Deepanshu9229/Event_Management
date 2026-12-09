'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { createSession, deleteSession } from '@/lib/auth';
import { loginSchema, signupSchema } from '@/lib/schemas';

export async function signup(data: unknown) {
  const parsed = signupSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  let orgId: string;
  try {
    const org = await prisma.organization.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        passwordHash,
        logoUrl: parsed.data.logoUrl || null,
        description: parsed.data.description || null,
      },
      select: { id: true },
    });
    orgId = org.id;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'An organization with this email already exists' };
    }
    throw err;
  }

  await createSession(orgId);
  redirect('/dashboard');
}

export async function login(data: unknown) {
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) return { error: 'Invalid email or password' };

  const org = await prisma.organization.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, passwordHash: true },
  });
  if (!org) return { error: 'Invalid email or password' };

  const valid = await bcrypt.compare(parsed.data.password, org.passwordHash);
  if (!valid) return { error: 'Invalid email or password' };

  await createSession(org.id);
  redirect('/dashboard');
}

export async function logout() {
  await deleteSession();
  redirect('/login');
}

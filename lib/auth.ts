import { cache } from 'react';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { prisma } from '@/lib/db';

const COOKIE_NAME = 'session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return new TextEncoder().encode(secret);
}

export async function createSession(orgId: string) {
  const token = await new SignJWT({ orgId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

// Deduplicate cookie verification and DB lookup within a single request
export const getSessionOrg = cache(async () => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.orgId !== 'string') return null;

    return await prisma.organization.findUnique({
      where: { id: payload.orgId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        description: true,
      },
    });
  } catch {
    return null;
  }
});

export async function requireOrg() {
  const org = await getSessionOrg();
  if (!org) redirect('/login');
  return org;
}

export const getOwnedEvent = cache(async (eventId: string) => {
  const org = await requireOrg();
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: org.id },
  });
  if (!event) notFound();
  return event;
});

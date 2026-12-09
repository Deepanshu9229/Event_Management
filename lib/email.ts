import nodemailer from 'nodemailer';
import { formatIstDateTime } from '@/lib/utils';

type RegistrationEmailData = {
  id: string;
  fullName: string;
  email: string;
  ticketCategoryName: string;
};

type EventEmailData = {
  slug: string;
  name: string;
  location: string;
  startsAt: Date;
  endsAt: Date;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendConfirmation(
  registration: RegistrationEmailData,
  event: EventEmailData,
) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    console.warn('GMAIL_USER or GMAIL_APP_PASSWORD not set; skipping confirmation email');
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });

  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const ticketUrl = `${appUrl}/event/${event.slug}/done/${registration.id}`;
  const dates = `${formatIstDateTime(event.startsAt)} – ${formatIstDateTime(event.endsAt)} IST`;

  const text = [
    `Hi ${registration.fullName},`,
    '',
    `Your registration for ${event.name} is confirmed!`,
    '',
    `Registration ID: ${registration.id}`,
    `Ticket: ${registration.ticketCategoryName}`,
    `When: ${dates}`,
    `Location: ${event.location}`,
    `Confirmation page: ${ticketUrl}`,
  ].join('\n');

  const html = `
    <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
      <h2 style="margin-bottom: 8px;">Registration Confirmed</h2>
      <p>Hi ${escapeHtml(registration.fullName)},</p>
      <p>Your registration for <strong>${escapeHtml(event.name)}</strong> is confirmed.</p>
      <ul>
        <li><strong>Registration ID:</strong> <code>${escapeHtml(registration.id)}</code></li>
        <li><strong>Ticket:</strong> ${escapeHtml(registration.ticketCategoryName)}</li>
        <li><strong>When:</strong> ${escapeHtml(dates)}</li>
        <li><strong>Location:</strong> ${escapeHtml(event.location)}</li>
      </ul>
      <p><a href="${escapeHtml(ticketUrl)}">View your registration confirmation</a></p>
    </div>
  `;

  await transporter.sendMail({
    from: user,
    to: registration.email,
    subject: `Registration Confirmed: ${event.name}`,
    text,
    html,
  });
}

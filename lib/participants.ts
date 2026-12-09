import type { Prisma } from '@prisma/client';
import { formatIstDateTime } from '@/lib/utils';

export type ParticipantFilters = {
  q: string;
  ticket: string;
  from: string;
  to: string;
};

export function parseParticipantFilters(input: {
  get?: (key: string) => string | null;
  q?: string | string[];
  ticket?: string | string[];
  from?: string | string[];
  to?: string | string[];
}): ParticipantFilters {
  const read = (key: 'q' | 'ticket' | 'from' | 'to') => {
    if (typeof input.get === 'function') {
      return (input.get(key) ?? '').trim();
    }
    const raw = input[key];
    return typeof raw === 'string' ? raw.trim() : '';
  };

  return {
    q: read('q'),
    ticket: read('ticket'),
    from: read('from'),
    to: read('to'),
  };
}

export function participantWhere(
  eventId: string,
  filters: Partial<ParticipantFilters>,
): Prisma.RegistrationWhereInput {
  const where: Prisma.RegistrationWhereInput = { eventId };

  const q = filters.q?.trim();
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
    ];
  }

  const ticket = filters.ticket?.trim();
  if (ticket) {
    where.ticketCategoryId = ticket;
  }

  const createdAt: Prisma.DateTimeFilter = {};
  if (filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from)) {
    const start = new Date(`${filters.from}T00:00:00+05:30`);
    if (!Number.isNaN(start.getTime())) createdAt.gte = start;
  }
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
    const end = new Date(`${filters.to}T23:59:59.999+05:30`);
    if (!Number.isNaN(end.getTime())) createdAt.lte = end;
  }
  if (createdAt.gte || createdAt.lte) {
    where.createdAt = createdAt;
  }

  return where;
}

export type CsvParticipantRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: Date;
  ticketCategory: { name: string };
  answers: Prisma.JsonValue;
};

function readAnswerMap(answers: Prisma.JsonValue): Record<string, unknown> {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return {};
  return answers as Record<string, unknown>;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(String).join(', ');
  return String(value);
}

function csvCell(value: unknown): string {
  const raw = formatCellValue(value);
  // Prefix formula-starting characters to block spreadsheet CSV injection
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(rows: CsvParticipantRow[]): string {
  const extraLabels: string[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const map = readAnswerMap(row.answers);
    for (const key of Object.keys(map)) {
      if (!seen.has(key)) {
        seen.add(key);
        extraLabels.push(key);
      }
    }
  }

  const headers = [
    'Registration ID',
    'Full name',
    'Email',
    'Phone',
    'Ticket',
    'Registered at',
    ...extraLabels,
  ];

  const lines = [headers.map(csvCell).join(',')];

  for (const row of rows) {
    const map = readAnswerMap(row.answers);
    const cells = [
      row.id,
      row.fullName,
      row.email,
      row.phone,
      row.ticketCategory.name,
      `${formatIstDateTime(row.createdAt)} IST`,
      ...extraLabels.map((label) => map[label]),
    ];
    lines.push(cells.map(csvCell).join(','));
  }

  return lines.join('\r\n');
}

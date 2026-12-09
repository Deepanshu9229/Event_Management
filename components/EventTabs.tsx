'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRightIcon, UsersIcon } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';

export function EventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  const steps = [
    { step: '1', label: 'Details', href: `${base}/edit`, active: pathname === `${base}/edit` },
    { step: '2', label: 'Tickets', href: `${base}/tickets`, active: pathname === `${base}/tickets` },
    { step: '3', label: 'Page', href: `${base}/landing`, active: pathname === `${base}/landing` },
    { step: '4', label: 'Form', href: `${base}/form`, active: pathname === `${base}/form` },
    {
      step: null,
      label: 'Participants',
      href: base,
      active: pathname === base || pathname.startsWith(`${base}/participants`),
    },
  ];

  return (
    <nav
      aria-label="Event steps"
      className="rounded-xl border bg-background p-2 shadow-xs"
    >
      <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {steps.map((item, idx) => (
          <Fragment key={item.href}>
            {idx > 0 && (
              <li aria-hidden="true" className="hidden text-muted-foreground/60 sm:block">
                <ChevronRightIcon className="size-4" />
              </li>
            )}
            <li className="shrink-0">
              <Link
                href={item.href}
                aria-current={item.active ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
                  item.active
                    ? 'bg-primary/10 font-semibold text-foreground ring-1 ring-primary/25'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    item.active
                      ? 'bg-primary text-primary-foreground'
                      : 'border bg-muted/40 text-muted-foreground',
                  )}
                >
                  {item.step ?? <UsersIcon className="size-3.5" />}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export function CopyPublicLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(`${window.location.origin}/event/${slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Link href={`/event/${slug}`} target="_blank" className="underline hover:text-foreground">
        /event/{slug}
      </Link>
      <Button type="button" variant="outline" size="xs" onClick={copy}>
        {copied ? 'Copied!' : 'Copy link'}
      </Button>
    </div>
  );
}

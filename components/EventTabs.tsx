'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';

export function EventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  const tabs = [
    { label: '1 Details', href: `${base}/edit`, active: pathname === `${base}/edit` },
    { label: '2 Tickets', href: `${base}/tickets`, active: pathname === `${base}/tickets` },
    { label: '3 Page', href: `${base}/landing`, active: pathname === `${base}/landing` },
    { label: '4 Form', href: `${base}/form`, active: pathname === `${base}/form` },
    {
      label: 'Participants',
      href: base,
      active: pathname === base || pathname.startsWith(`${base}/participants`),
    },
  ];

  return (
    <nav aria-label="Event steps" className="flex flex-wrap gap-1 border-b">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            'border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            tab.active
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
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

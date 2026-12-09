'use client';

import { useState, useTransition } from 'react';
import type { EventStatus } from '@prisma/client';
import { deleteEvent, setStatus } from '@/actions/events';
import { Button } from '@/components/ui/button';

export function EventActions({
  eventId,
  status,
}: {
  eventId: string;
  status: EventStatus;
}) {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function changeStatus(nextStatus: EventStatus, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setError('');
    startTransition(async () => {
      const res = await setStatus(eventId, nextStatus);
      setError(res.error ?? '');
    });
  }

  function handleDelete() {
    if (!window.confirm('Delete this event and all its registrations? This cannot be undone.')) {
      return;
    }
    setError('');
    startTransition(async () => {
      await deleteEvent(eventId);
    });
  }

  return (
    <div className="space-y-1.5 sm:text-right">
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {status === 'DRAFT' && (
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={() => changeStatus('PUBLISHED')}
          >
            {isPending ? 'Updating...' : 'Publish'}
          </Button>
        )}

        {status === 'PUBLISHED' && (
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={() => changeStatus('CLOSED')}
            >
              Close registrations
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => changeStatus('DRAFT')}
            >
              Unpublish
            </Button>
          </>
        )}

        {status === 'CLOSED' && (
          <>
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => changeStatus('PUBLISHED')}
            >
              Reopen
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => changeStatus('DRAFT')}
            >
              Unpublish
            </Button>
          </>
        )}

        {status === 'CANCELLED' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => changeStatus('DRAFT')}
          >
            Move to Draft
          </Button>
        )}

        {status !== 'CANCELLED' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() =>
              changeStatus(
                'CANCELLED',
                'Cancel this event? Visitors opening the public link will see it as cancelled.',
              )
            }
          >
            Cancel event
          </Button>
        )}

        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={isPending}
          onClick={handleDelete}
        >
          Delete
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

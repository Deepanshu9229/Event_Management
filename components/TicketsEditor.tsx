'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { saveTickets } from '@/actions/events';
import { toIstDatetimeLocal } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type TicketRow = {
  key: string;
  id?: string;
  name: string;
  quantity: string;
  soldCount: number;
};

type TicketsEditorProps = {
  eventId: string;
  capacity: number;
  registeredCount: number;
  registrationStartsAt: string;
  registrationEndsAt: string;
  initialCategories: Array<{
    id: string;
    name: string;
    quantity: number;
    soldCount: number;
  }>;
};

export function TicketsEditor({
  eventId,
  capacity: initialCapacity,
  registeredCount,
  registrationStartsAt: initialRegStart,
  registrationEndsAt: initialRegEnd,
  initialCategories,
}: TicketsEditorProps) {
  const [capacity, setCapacity] = useState(String(initialCapacity));
  const [regStart, setRegStart] = useState(() => toIstDatetimeLocal(initialRegStart));
  const [regEnd, setRegEnd] = useState(() => toIstDatetimeLocal(initialRegEnd));
  const [categories, setCategories] = useState<TicketRow[]>(() =>
    initialCategories.map((c) => ({
      key: c.id,
      id: c.id,
      name: c.name,
      quantity: String(c.quantity),
      soldCount: c.soldCount,
    })),
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function addRow() {
    setSaved(false);
    setCategories((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        name: prev.length === 0 ? 'General' : '',
        quantity: '50',
        soldCount: 0,
      },
    ]);
  }

  function updateRow(key: string, field: 'name' | 'quantity', value: string) {
    setSaved(false);
    setCategories((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  function removeRow(row: TicketRow) {
    if (row.soldCount > 0) {
      setError(`Cannot delete "${row.name}" because ${row.soldCount} ticket(s) have been sold`);
      return;
    }
    setError('');
    setSaved(false);
    setCategories((prev) => prev.filter((item) => item.key !== row.key));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);

    const start = new Date(regStart);
    const end = new Date(regEnd);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('Enter valid registration start and end dates');
      return;
    }

    const payload = {
      capacity,
      registrationStartsAt: start.toISOString(),
      registrationEndsAt: end.toISOString(),
      categories: categories.map((c) => ({
        ...(c.id ? { id: c.id } : {}),
        name: c.name,
        quantity: c.quantity,
      })),
    };

    startTransition(async () => {
      const res = await saveTickets(eventId, payload);
      if (res.error) {
        setError(res.error);
      } else {
        setError('');
        setSaved(true);
        if (res.categories) {
          setCategories(
            res.categories.map((c) => ({
              key: c.id,
              id: c.id,
              name: c.name,
              quantity: String(c.quantity),
              soldCount: c.soldCount,
            })),
          );
        }
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Capacity &amp; Ticket Categories</CardTitle>
        <CardDescription>
          Configure overall event capacity, registration window, and ticket categories (all free).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="capacity">
                Event capacity (registered: {registeredCount})
              </Label>
              <Input
                id="capacity"
                type="number"
                required
                min={Math.max(1, registeredCount)}
                value={capacity}
                onChange={(e) => {
                  setSaved(false);
                  setCapacity(e.target.value);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regStart">Registration opens (IST)</Label>
              <Input
                id="regStart"
                type="datetime-local"
                required
                value={regStart}
                onChange={(e) => {
                  setSaved(false);
                  setRegStart(e.target.value);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regEnd">Registration closes (IST)</Label>
              <Input
                id="regEnd"
                type="datetime-local"
                required
                value={regEnd}
                onChange={(e) => {
                  setSaved(false);
                  setRegEnd(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Ticket categories</Label>
              <Button type="button" variant="outline" size="sm" onClick={addRow}>
                + Add category
              </Button>
            </div>

            {categories.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No ticket categories yet. Add at least one category (for example General or VIP)
                before publishing.
              </p>
            ) : (
              <div className="space-y-3">
                {categories.map((row, index) => (
                  <div
                    key={row.key}
                    className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_140px_auto] sm:items-end"
                  >
                    <div className="space-y-1">
                      <Label htmlFor={`cat-name-${row.key}`}>Category {index + 1} name</Label>
                      <Input
                        id={`cat-name-${row.key}`}
                        required
                        value={row.name}
                        placeholder="General / Student Pass / VIP"
                        onChange={(e) => updateRow(row.key, 'name', e.target.value)}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`cat-qty-${row.key}`}>
                        Quantity {row.soldCount > 0 ? `(sold: ${row.soldCount})` : ''}
                      </Label>
                      <Input
                        id={`cat-qty-${row.key}`}
                        type="number"
                        required
                        min={Math.max(1, row.soldCount)}
                        value={row.quantity}
                        onChange={(e) => updateRow(row.key, 'quantity', e.target.value)}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeRow(row)}
                      disabled={row.soldCount > 0}
                      title={
                        row.soldCount > 0
                          ? 'Cannot remove a category that has sold tickets'
                          : 'Remove category'
                      }
                    >
                      {row.soldCount > 0 ? `${row.soldCount} sold` : 'Remove'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {saved && <p className="text-sm text-green-600">Ticket settings saved.</p>}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : 'Save tickets'}
            </Button>
            <Link
              href={`/dashboard/events/${eventId}/landing`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Next: Page builder →
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

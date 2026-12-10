'use client';

import { useState, useTransition } from 'react';
import { register } from '@/actions/register';
import type { FormField } from '@/lib/schemas';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type TicketOption = {
  id: string;
  name: string;
  quantity: number;
  soldCount: number;
};

export function RegistrationForm({
  slug,
  fields,
  tickets,
  preview = false,
}: {
  slug: string;
  fields: FormField[];
  tickets: TicketOption[];
  preview?: boolean;
}) {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return;

    const formData = new FormData(e.currentTarget);
    const answers: Record<string, string | string[]> = {};

    for (const field of fields) {
      const key = `field:${field.id}`;
      if (field.type === 'checkbox') {
        const picked = formData.getAll(key).map(String);
        if (field.required && picked.length === 0) {
          setError(`${field.label} is required`);
          return;
        }
        answers[field.label] = picked;
      } else {
        answers[field.label] = String(formData.get(key) ?? '');
      }
    }

    const payload = {
      ticketCategoryId: String(formData.get('ticketCategoryId') ?? ''),
      fullName: String(formData.get('fullName') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      answers,
    };

    setError('');
    startTransition(async () => {
      const res = await register(slug, payload);
      setError(res?.error ?? '');
    });
  }

  const hasAvailableTicket = tickets.some((t) => t.quantity - t.soldCount > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Register for this event</CardTitle>
        <CardDescription>
          {preview
            ? 'Preview mode — submit is disabled.'
            : 'Fill in your details and choose a ticket category.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Ticket category *</Label>
            {tickets.length === 0 ? (
              <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                No ticket categories configured yet.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {tickets.map((ticket) => {
                  const seatsLeft = Math.max(0, ticket.quantity - ticket.soldCount);
                  const soldOut = seatsLeft === 0;
                  return (
                    <label
                      key={ticket.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
                        soldOut ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-muted/40'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="radio"
                          name="ticketCategoryId"
                          value={ticket.id}
                          required={!preview}
                          disabled={soldOut}
                          className="h-4 w-4 accent-primary"
                        />
                        {ticket.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {soldOut ? 'Sold out' : `${seatsLeft} left`}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="reg-fullName">Full name *</Label>
              <Input
                id="reg-fullName"
                name="fullName"
                required={!preview}
                placeholder="Aarav Sharma"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email *</Label>
              <Input
                id="reg-email"
                name="email"
                type="email"
                required={!preview}
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Phone (10-digit number) *</Label>
              <Input
                id="reg-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required={!preview}
                pattern="[0-9]{10}"
                title="Enter a valid 10-digit mobile number"
                placeholder="9876543210"
              />
            </div>
          </div>

          {fields.map((field) => {
            const inputId = `custom-${field.id}`;
            const fieldName = `field:${field.id}`;
            const req = field.required && !preview;

            if (field.type === 'textarea') {
              return (
                <div key={field.id} className="space-y-1.5">
                  <Label htmlFor={inputId}>
                    {field.label} {field.required ? '*' : ''}
                  </Label>
                  <Textarea id={inputId} name={fieldName} required={req} rows={3} />
                </div>
              );
            }

            if (field.type === 'select') {
              return (
                <div key={field.id} className="space-y-1.5">
                  <Label htmlFor={inputId}>
                    {field.label} {field.required ? '*' : ''}
                  </Label>
                  <select
                    id={inputId}
                    name={fieldName}
                    required={req}
                    defaultValue=""
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="">Select an option...</option>
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (field.type === 'radio') {
              return (
                <div key={field.id} className="space-y-2">
                  <Label>
                    {field.label} {field.required ? '*' : ''}
                  </Label>
                  <div className="space-y-1.5">
                    {field.options.map((opt) => (
                      <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name={fieldName}
                          value={opt}
                          required={req}
                          className="h-4 w-4 accent-primary"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              );
            }

            if (field.type === 'checkbox') {
              return (
                <div key={field.id} className="space-y-2">
                  <Label>
                    {field.label} {field.required ? '*' : ''}
                  </Label>
                  <div className="space-y-1.5">
                    {field.options.map((opt) => (
                      <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name={fieldName}
                          value={opt}
                          className="h-4 w-4 rounded accent-primary"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              );
            }

            const htmlType =
              field.type === 'phone'
                ? 'tel'
                : field.type === 'text'
                  ? 'text'
                  : field.type;

            return (
              <div key={field.id} className="space-y-1.5">
                <Label htmlFor={inputId}>
                  {field.label} {field.required ? '*' : ''}
                </Label>
                <Input
                  id={inputId}
                  name={fieldName}
                  type={htmlType}
                  required={req}
                  pattern={field.type === 'phone' ? '[0-9]{10}' : undefined}
                  inputMode={field.type === 'phone' ? 'numeric' : undefined}
                  maxLength={field.type === 'phone' ? 10 : undefined}
                  title={
                    field.type === 'phone'
                      ? 'Enter a valid 10-digit mobile number'
                      : undefined
                  }
                />
              </div>
            );
          })}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={preview || isPending || !hasAvailableTicket}
          >
            {preview
              ? 'Register (preview disabled)'
              : isPending
                ? 'Submitting registration...'
                : 'Complete registration'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

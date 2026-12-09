'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { saveForm } from '@/actions/events';
import { FORM_FIELD_TYPES, type FormField } from '@/lib/schemas';
import { moveItem } from '@/lib/utils';
import { RegistrationForm, type TicketOption } from '@/components/RegistrationForm';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type FormFieldRow = FormField & {
  optionsText: string;
};

type FieldType = FormField['type'];

const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  select: 'Dropdown',
  radio: 'Radio',
  checkbox: 'Checkbox',
  date: 'Date',
};

const CHOICE_TYPES = new Set<FieldType>(['select', 'radio', 'checkbox']);

const LOCKED_FIELDS = [
  { label: 'Full name', type: 'Short text' },
  { label: 'Email', type: 'Email' },
  { label: 'Phone', type: 'Phone (10-digit Indian mobile)' },
];

function toFormFields(rows: FormFieldRow[]): FormField[] {
  return rows.map(({ optionsText, ...field }) => ({
    ...field,
    options: CHOICE_TYPES.has(field.type)
      ? optionsText
          .split('\n')
          .map((o) => o.trim())
          .filter(Boolean)
      : [],
  }));
}

export function FormBuilder({
  eventId,
  eventSlug,
  initialFields,
  tickets,
}: {
  eventId: string;
  eventSlug: string;
  initialFields: FormField[];
  tickets: TicketOption[];
}) {
  const [rows, setRows] = useState<FormFieldRow[]>(() =>
    initialFields.map((f) => ({ ...f, optionsText: f.options.join('\n') })),
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function addField() {
    setSaved(false);
    setRows((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        label: '',
        type: 'text',
        required: false,
        options: [],
        optionsText: '',
      },
    ]);
  }

  function updateField(id: string, patch: Partial<FormFieldRow>) {
    setSaved(false);
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const payload = toFormFields(rows);

    startTransition(async () => {
      const res = await saveForm(eventId, payload);
      if (res.error) {
        setError(res.error);
      } else {
        setError('');
        setSaved(true);
      }
    });
  }

  const previewFields = toFormFields(rows);

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Fixed participant fields</CardTitle>
            <CardDescription>
              Always collected on every registration and stored as core participant details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {LOCKED_FIELDS.map((field) => (
              <div
                key={field.label}
                className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">{field.label}</p>
                  <p className="text-xs text-muted-foreground">{field.type}</p>
                </div>
                <Badge variant="secondary">Required</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Custom registration fields</CardTitle>
              <CardDescription>
                Add extra questions like college, course, company, or t-shirt size.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addField}>
              + Add field
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {rows.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No extra fields yet. Click &ldquo;+ Add field&rdquo; to collect more details.
              </p>
            ) : (
              rows.map((field, idx) => (
                <div key={field.id} className="space-y-3 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Field {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={idx === 0}
                        onClick={() => {
                          setSaved(false);
                          setRows((prev) => moveItem(prev, idx, idx - 1));
                        }}
                      >
                        Up
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={idx === rows.length - 1}
                        onClick={() => {
                          setSaved(false);
                          setRows((prev) => moveItem(prev, idx, idx + 1));
                        }}
                      >
                        Down
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        onClick={() => {
                          setSaved(false);
                          setRows((prev) => prev.filter((item) => item.id !== field.id));
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                    <div className="space-y-1">
                      <Label htmlFor={`field-label-${field.id}`}>Label</Label>
                      <Input
                        id={`field-label-${field.id}`}
                        required
                        value={field.label}
                        placeholder="College / University"
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label>Type</Label>
                      <Select
                        value={field.type}
                        onValueChange={(v) =>
                          updateField(field.id, { type: (v ?? 'text') as FieldType })
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FORM_FIELD_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {FIELD_TYPE_LABELS[type]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm font-medium">
                      <Checkbox
                        checked={field.required}
                        onCheckedChange={(checked) =>
                          updateField(field.id, { required: Boolean(checked) })
                        }
                      />
                      Required
                    </label>
                  </div>

                  {CHOICE_TYPES.has(field.type) && (
                    <div className="space-y-1">
                      <Label htmlFor={`field-opts-${field.id}`}>
                        Options (one per line)
                      </Label>
                      <Textarea
                        id={`field-opts-${field.id}`}
                        rows={3}
                        required
                        value={field.optionsText}
                        placeholder={'AI\nWeb\nCloud'}
                        onChange={(e) => updateField(field.id, { optionsText: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && <p className="text-sm text-green-600">Registration form saved.</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : 'Save form'}
          </Button>
          <Link
            href={`/dashboard/events/${eventId}`}
            className={buttonVariants({ variant: 'outline' })}
          >
            View participants →
          </Link>
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Live form preview</h2>
        <RegistrationForm
          slug={eventSlug}
          fields={previewFields}
          tickets={tickets}
          preview
        />
      </div>
    </div>
  );
}

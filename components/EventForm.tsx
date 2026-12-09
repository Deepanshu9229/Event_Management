'use client';

import { useState, useTransition } from 'react';
import { createEvent, updateEvent } from '@/actions/events';
import { EVENT_CATEGORIES } from '@/lib/schemas';
import { ImageUpload } from '@/components/ImageUpload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

type EventFormProps = {
  mode: 'create' | 'edit';
  eventId?: string;
  initial: {
    name: string;
    slug: string;
    description: string;
    category: string;
    isOnline: boolean;
    location: string;
    startsAt: string;
    endsAt: string;
    contactEmail: string;
    contactPhone: string;
    bannerUrl: string;
    logoUrl: string;
  };
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Format UTC ISO string into YYYY-MM-DDTHH:mm in IST so SSR and client match cleanly
function toIstDatetimeLocal(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
}

export function EventForm({ mode, eventId, initial }: EventFormProps) {
  const [slug, setSlug] = useState(initial.slug);
  const [slugEdited, setSlugEdited] = useState(mode === 'edit');
  const [category, setCategory] = useState(initial.category || EVENT_CATEGORIES[0]);
  const [isOnline, setIsOnline] = useState(initial.isOnline);
  const [bannerUrl, setBannerUrl] = useState(initial.bannerUrl);
  const [logoUrl, setLogoUrl] = useState(initial.logoUrl);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const raw = Object.fromEntries(new FormData(e.currentTarget));

    const start = new Date(String(raw.startsAt ?? ''));
    const end = new Date(String(raw.endsAt ?? ''));
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('Enter valid start and end dates');
      return;
    }

    const payload = {
      ...raw,
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
    };

    startTransition(async () => {
      const res =
        mode === 'create'
          ? await createEvent(payload)
          : await updateEvent(eventId ?? '', payload);
      if (res?.error) {
        setError(res.error);
      } else {
        setError('');
        if (mode === 'edit') setSaved(true);
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'Event details' : 'Edit event details'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Event name</Label>
              <Input
                id="name"
                name="name"
                required
                defaultValue={initial.name}
                placeholder="TechFest 2026"
                onChange={(e) => {
                  if (!slugEdited) setSlug(slugify(e.target.value));
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slug">Public URL slug</Label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">/event/</span>
                <Input
                  id="slug"
                  name="slug"
                  required
                  pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
                  value={slug}
                  placeholder="techfest-2026"
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              required
              rows={4}
              defaultValue={initial.description}
              placeholder="What is this event about?"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(value) => setCategory(value ?? EVENT_CATEGORIES[0])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose category" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="category" value={category} />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <Checkbox
                  checked={isOnline}
                  onCheckedChange={(checked) => setIsOnline(Boolean(checked))}
                />
                This is an online event
              </label>
              <input type="hidden" name="isOnline" value={isOnline ? 'true' : 'false'} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">{isOnline ? 'Meeting link' : 'Venue address'}</Label>
            <Input
              id="location"
              name="location"
              required
              defaultValue={initial.location}
              placeholder={
                isOnline
                  ? 'https://meet.google.com/abc-defg-hij'
                  : 'Main Auditorium, IIT Delhi'
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startsAt">Starts at (IST)</Label>
              <Input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                required
                defaultValue={toIstDatetimeLocal(initial.startsAt)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="endsAt">Ends at (IST)</Label>
              <Input
                id="endsAt"
                name="endsAt"
                type="datetime-local"
                required
                defaultValue={toIstDatetimeLocal(initial.endsAt)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contactEmail">Contact email</Label>
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                required
                defaultValue={initial.contactEmail}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contactPhone">Contact phone</Label>
              <Input
                id="contactPhone"
                name="contactPhone"
                type="tel"
                required
                minLength={7}
                defaultValue={initial.contactPhone}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageUpload
              id="event-banner"
              label="Event banner (optional)"
              value={bannerUrl}
              onUploaded={setBannerUrl}
            />
            <ImageUpload
              id="event-logo"
              label="Event logo (optional)"
              value={logoUrl}
              onUploaded={setLogoUrl}
            />
            <input type="hidden" name="bannerUrl" value={bannerUrl} />
            <input type="hidden" name="logoUrl" value={logoUrl} />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {saved && <p className="text-sm text-green-600">Event details saved.</p>}

          <Button type="submit" disabled={isPending}>
            {isPending
              ? mode === 'create'
                ? 'Creating event...'
                : 'Saving...'
              : mode === 'create'
                ? 'Create event & continue'
                : 'Save details'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

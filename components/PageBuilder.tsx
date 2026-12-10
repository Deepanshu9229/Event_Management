'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { GripVerticalIcon } from 'lucide-react';
import { savePage } from '@/actions/events';
import type { PageData } from '@/lib/schemas';
import { moveItem } from '@/lib/utils';
import { ImageUpload } from '@/components/ImageUpload';
import { LandingPage, type LandingEventProps } from '@/components/LandingPage';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

type SectionType = PageData['sections'][number]['type'];
type SectionItem = PageData['sections'][number]['items'][number];

const SECTION_LABELS: Record<SectionType, string> = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers / Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Information',
};

const ITEM_SECTIONS = new Set<SectionType>(['schedule', 'speakers', 'sponsors', 'faqs']);

export function PageBuilder({
  event,
  initialPage,
}: {
  event: LandingEventProps & { id: string };
  initialPage: PageData;
}) {
  const [page, setPage] = useState<PageData>(initialPage);
  const [highlightsText, setHighlightsText] = useState(() => initialPage.highlights.join('\n'));
  const [newSectionType, setNewSectionType] = useState<SectionType>('schedule');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [dragReadyId, setDragReadyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof PageData>(key: K, value: PageData[K]) {
    setSaved(false);
    setPage((prev) => ({ ...prev, [key]: value }));
  }

  function addSection() {
    setSaved(false);
    setPage((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: crypto.randomUUID(),
          type: newSectionType,
          title: SECTION_LABELS[newSectionType],
          text: '',
          items: [],
        },
      ],
    }));
  }

  function updateSection(id: string, patch: Partial<PageData['sections'][number]>) {
    setSaved(false);
    setPage((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }

  function addSectionItem(sectionId: string) {
    setSaved(false);
    setPage((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId
          ? { ...s, items: [...s.items, { title: '', subtitle: '', text: '', imageUrl: '' }] }
          : s,
      ),
    }));
  }

  function updateSectionItem(
    sectionId: string,
    index: number,
    patch: Partial<SectionItem>,
  ) {
    setSaved(false);
    setPage((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              items: s.items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
            }
          : s,
      ),
    }));
  }

  function removeSectionItem(sectionId: string, index: number) {
    setSaved(false);
    setPage((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId ? { ...s, items: s.items.filter((_, idx) => idx !== index) } : s,
      ),
    }));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const payload: PageData = {
      ...page,
      highlights: highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    startTransition(async () => {
      const res = await savePage(event.id, payload);
      if (res.error) {
        setError(res.error);
      } else {
        setError('');
        setSaved(true);
      }
    });
  }

  const previewPage: PageData = {
    ...page,
    highlights: highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[440px_1fr] lg:items-start">
      <form onSubmit={onSubmit} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Appearance &amp; Hero</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Template</Label>
                <Select
                  value={page.template}
                  onValueChange={(v) => updateField('template', (v ?? 'classic') as PageData['template'])}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="classic">Classic</SelectItem>
                    <SelectItem value="modern">Modern (centered banner)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Font</Label>
                <Select
                  value={page.font}
                  onValueChange={(v) => updateField('font', (v ?? 'sans') as PageData['font'])}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sans">Sans-serif</SelectItem>
                    <SelectItem value="serif">Serif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="primaryColor">Primary color</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="primaryColor"
                    type="color"
                    value={page.primaryColor}
                    onChange={(e) => updateField('primaryColor', e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-muted-foreground">
                    {page.primaryColor}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="backgroundColor">Background color</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="backgroundColor"
                    type="color"
                    value={page.backgroundColor}
                    onChange={(e) => updateField('backgroundColor', e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-muted-foreground">
                    {page.backgroundColor}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="heading">Heading</Label>
              <Input
                id="heading"
                required
                value={page.heading}
                onChange={(e) => updateField('heading', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="subheading">Subheading</Label>
              <Input
                id="subheading"
                value={page.subheading}
                placeholder="Annual builder conference and hackathon"
                onChange={(e) => updateField('subheading', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="highlights">Highlights (one per line)</Label>
              <Textarea
                id="highlights"
                rows={3}
                value={highlightsText}
                placeholder={'Free entry\nCertificate included\nNetworking lunch'}
                onChange={(e) => {
                  setSaved(false);
                  setHighlightsText(e.target.value);
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <CardTitle>Sections</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={newSectionType}
                onValueChange={(v) => setNewSectionType((v ?? 'schedule') as SectionType)}
              >
                <SelectTrigger className="w-36 sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SECTION_LABELS) as SectionType[]).map((type) => (
                    <SelectItem key={type} value={type}>
                      {SECTION_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="sm" onClick={addSection}>
                Add section
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {page.sections.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No sections yet. Pick a section type above and click &ldquo;Add section&rdquo;.
              </p>
            ) : (
              page.sections.map((section, idx) => (
                <div
                  key={section.id}
                  draggable={dragReadyId === section.id}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                    setDragIdx(idx);
                  }}
                  onDragOver={(e) => {
                    if (dragIdx === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (overIdx !== idx) setOverIdx(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null && dragIdx !== idx) {
                      updateField('sections', moveItem(page.sections, dragIdx, idx));
                    }
                    setDragIdx(null);
                    setOverIdx(null);
                    setDragReadyId(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setOverIdx(null);
                    setDragReadyId(null);
                  }}
                  className={`space-y-3 rounded-lg border p-3 transition-colors ${
                    overIdx === idx && dragIdx !== idx ? 'border-primary ring-2 ring-primary/30' : ''
                  } ${dragIdx === idx ? 'opacity-60' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        role="button"
                        tabIndex={0}
                        title="Drag to reorder section"
                        aria-label={`Drag ${section.title} section`}
                        onMouseEnter={() => setDragReadyId(section.id)}
                        onMouseLeave={() => {
                          if (dragIdx === null) setDragReadyId(null);
                        }}
                        className="cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
                      >
                        <GripVerticalIcon className="size-4" />
                      </span>
                      <Badge variant="secondary">{section.type}</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={idx === 0}
                        onClick={() => updateField('sections', moveItem(page.sections, idx, idx - 1))}
                      >
                        Up
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={idx === page.sections.length - 1}
                        onClick={() => updateField('sections', moveItem(page.sections, idx, idx + 1))}
                      >
                        Down
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        onClick={() =>
                          updateField(
                            'sections',
                            page.sections.filter((s) => s.id !== section.id),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`sec-title-${section.id}`}>Title</Label>
                    <Input
                      id={`sec-title-${section.id}`}
                      required
                      value={section.title}
                      onChange={(e) => updateSection(section.id, { title: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`sec-text-${section.id}`}>Text</Label>
                    <Textarea
                      id={`sec-text-${section.id}`}
                      rows={2}
                      value={section.text}
                      placeholder="Optional intro or details..."
                      onChange={(e) => updateSection(section.id, { text: e.target.value })}
                    />
                  </div>

                  {ITEM_SECTIONS.has(section.type) && (
                    <div className="space-y-2.5 border-t pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">Items</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => addSectionItem(section.id)}
                        >
                          + Add item
                        </Button>
                      </div>

                      {section.items.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No items added yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {section.items.map((item, itemIdx) => (
                            <div key={itemIdx} className="space-y-2 rounded-md bg-muted/40 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium">Item {itemIdx + 1}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => removeSectionItem(section.id, itemIdx)}
                                >
                                  Remove
                                </Button>
                              </div>

                              <div className="space-y-1">
                                <Label className="text-xs">
                                  {section.type === 'schedule'
                                    ? 'Session'
                                    : section.type === 'faqs'
                                      ? 'Question'
                                      : 'Name'}
                                </Label>
                                <Input
                                  value={item.title}
                                  onChange={(e) =>
                                    updateSectionItem(section.id, itemIdx, { title: e.target.value })
                                  }
                                />
                              </div>

                              {(section.type === 'schedule' || section.type === 'speakers') && (
                                <div className="space-y-1">
                                  <Label className="text-xs">
                                    {section.type === 'schedule' ? 'Time' : 'Role'}
                                  </Label>
                                  <Input
                                    value={item.subtitle}
                                    onChange={(e) =>
                                      updateSectionItem(section.id, itemIdx, {
                                        subtitle: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                              )}

                              {(section.type === 'schedule' || section.type === 'faqs') && (
                                <div className="space-y-1">
                                  <Label className="text-xs">
                                    {section.type === 'schedule' ? 'Details' : 'Answer'}
                                  </Label>
                                  <Textarea
                                    rows={2}
                                    value={item.text}
                                    onChange={(e) =>
                                      updateSectionItem(section.id, itemIdx, {
                                        text: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                              )}

                              {(section.type === 'speakers' || section.type === 'sponsors') && (
                                <ImageUpload
                                  id={`item-img-${section.id}-${itemIdx}`}
                                  label={section.type === 'speakers' ? 'Photo' : 'Logo'}
                                  value={item.imageUrl}
                                  onUploaded={(url) =>
                                    updateSectionItem(section.id, itemIdx, { imageUrl: url })
                                  }
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}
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
        {saved && <p className="text-sm text-green-600">Landing page saved.</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : 'Save page'}
          </Button>
          <Link
            href={`/dashboard/events/${event.id}/form`}
            className={buttonVariants({ variant: 'outline' })}
          >
            Next: Form builder →
          </Link>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border bg-background shadow-xs">
        <div className="border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
          Live preview
        </div>
        <LandingPage event={event} page={previewPage} />
      </div>
    </div>
  );
}

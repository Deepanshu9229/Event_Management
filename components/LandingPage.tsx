import Image from 'next/image';
import type { PageData } from '@/lib/schemas';
import { formatIstDateTime } from '@/lib/utils';

export type LandingEventProps = {
  name: string;
  category: string;
  isOnline: boolean;
  location: string;
  startsAt: string;
  endsAt: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  organizationName: string;
};

function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value.trim());
}

export function LandingPage({
  event,
  page,
}: {
  event: LandingEventProps;
  page: PageData;
}) {
  const dateLabel = `${formatIstDateTime(event.startsAt)} – ${formatIstDateTime(event.endsAt)} IST`;
  const highlights = page.highlights.map((h) => h.trim()).filter(Boolean);

  const pageStyle = {
    '--page-primary': page.primaryColor,
    '--page-bg': page.backgroundColor,
    backgroundColor: 'var(--page-bg)',
    fontFamily:
      page.font === 'serif'
        ? 'Georgia, Cambria, "Times New Roman", Times, serif'
        : 'var(--font-sans)',
  } as React.CSSProperties;

  return (
    <div style={pageStyle} className="min-h-full text-slate-900">
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
        {page.template === 'modern' ? (
          <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm">
            {event.bannerUrl ? (
              <Image
                src={event.bannerUrl}
                alt={page.heading}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(135deg, ${page.primaryColor}, #0f172a)`,
                }}
              />
            )}
            <div className="relative z-10 flex min-h-72 flex-col items-center justify-center bg-slate-950/60 px-6 py-12 text-center text-white">
              {event.logoUrl && (
                <div className="relative mb-4 h-16 w-16 overflow-hidden rounded-xl border border-white/30 bg-white/90 shadow">
                  <Image
                    src={event.logoUrl}
                    alt={event.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
              )}
              <span
                className="mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--page-primary)' }}
              >
                {event.category} · {event.isOnline ? 'Online' : 'In-person'}
              </span>
              <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
                {page.heading}
              </h1>
              {page.subheading && (
                <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
                  {page.subheading}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-white/85 sm:text-sm">
                <span>{dateLabel}</span>
                <span className="break-words">{event.location}</span>
              </div>
              {highlights.length > 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {highlights.map((chip, idx) => (
                    <span
                      key={`${chip}-${idx}`}
                      className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            {event.bannerUrl && (
              <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100">
                <Image
                  src={event.bannerUrl}
                  alt={page.heading}
                  fill
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-xs">
              <div className="flex flex-wrap items-start gap-4">
                {event.logoUrl && (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <Image
                      src={event.logoUrl}
                      alt={event.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <span
                    className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--page-primary)' }}
                  >
                    {event.category} · {event.isOnline ? 'Online' : 'In-person'}
                  </span>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
                    {page.heading}
                  </h1>
                  {page.subheading && (
                    <p className="text-sm text-slate-600 sm:text-base">{page.subheading}</p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 border-t border-slate-200/70 pt-4 text-sm text-slate-700">
                <span>{dateLabel}</span>
                <span>{event.location}</span>
              </div>
              {highlights.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {highlights.map((chip, idx) => (
                    <span
                      key={`${chip}-${idx}`}
                      className="rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'var(--page-primary)',
                        color: 'var(--page-primary)',
                      }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {page.sections.map((section) => (
          <section
            key={section.id}
            className="rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-xs"
          >
            <h2
              className="border-l-4 pl-3 text-xl font-semibold tracking-tight"
              style={{ borderColor: 'var(--page-primary)' }}
            >
              {section.title}
            </h2>

            {section.text && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                {section.text}
              </p>
            )}

            {section.type === 'schedule' && section.items.length > 0 && (
              <div className="mt-4 divide-y divide-slate-200/80">
                {section.items.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-medium text-slate-900">{item.title || 'Session'}</h3>
                      {item.subtitle && (
                        <span
                          className="text-xs font-semibold"
                          style={{ color: 'var(--page-primary)' }}
                        >
                          {item.subtitle}
                        </span>
                      )}
                    </div>
                    {item.text && (
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{item.text}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {section.type === 'speakers' && section.items.length > 0 && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3"
                  >
                    {item.imageUrl ? (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border bg-slate-100">
                        <Image
                          src={item.imageUrl}
                          alt={item.title || 'Speaker'}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: 'var(--page-primary)' }}
                      >
                        {(item.title || 'S').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{item.title}</p>
                      {item.subtitle && (
                        <p className="truncate text-xs text-slate-600">{item.subtitle}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {section.type === 'sponsors' && section.items.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                {section.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5"
                  >
                    {item.imageUrl && (
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-slate-50">
                        <Image
                          src={item.imageUrl}
                          alt={item.title || 'Sponsor'}
                          fill
                          sizes="40px"
                          className="object-contain"
                        />
                      </div>
                    )}
                    <span className="text-sm font-medium text-slate-800">{item.title}</span>
                  </div>
                ))}
              </div>
            )}

            {section.type === 'faqs' && section.items.length > 0 && (
              <div className="mt-4 space-y-2">
                {section.items.map((item, idx) => (
                  <details
                    key={idx}
                    className="rounded-lg border border-slate-200/80 bg-white px-4 py-2.5"
                  >
                    <summary className="cursor-pointer text-sm font-medium text-slate-900">
                      {item.title || 'Question'}
                    </summary>
                    {item.text && (
                      <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{item.text}</p>
                    )}
                  </details>
                ))}
              </div>
            )}

            {section.type === 'venue' && (
              <div className="mt-3 space-y-2 text-sm text-slate-700">
                <p>
                  <span className="font-medium text-slate-900">
                    {event.isOnline ? 'Online link: ' : 'Address: '}
                  </span>
                  {event.isOnline && isHttpUrl(event.location) ? (
                    <a
                      href={event.location}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                      style={{ color: 'var(--page-primary)' }}
                    >
                      {event.location}
                    </a>
                  ) : (
                    event.location
                  )}
                </p>
                {!event.isOnline && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-medium underline"
                    style={{ color: 'var(--page-primary)' }}
                  >
                    Open in Google Maps →
                  </a>
                )}
              </div>
            )}

            {section.type === 'contact' && (
              <div className="mt-3 space-y-1 text-sm text-slate-700">
                <p>
                  <span className="font-medium text-slate-900">Organizer: </span>
                  {event.organizationName}
                </p>
                <p>
                  <span className="font-medium text-slate-900">Email: </span>
                  <a href={`mailto:${event.contactEmail}`} className="underline">
                    {event.contactEmail}
                  </a>
                </p>
                <p>
                  <span className="font-medium text-slate-900">Phone: </span>
                  <a href={`tel:${event.contactPhone}`} className="underline">
                    {event.contactPhone}
                  </a>
                </p>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

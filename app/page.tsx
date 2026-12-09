import Link from 'next/link';
import { getSessionOrg } from '@/lib/auth';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default async function HomePage() {
  const org = await getSessionOrg();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            EventCraft
          </Link>
          <div className="flex items-center gap-2">
            {org ? (
              <Link href="/dashboard" className={buttonVariants({ size: 'sm' })}>
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                  Log in
                </Link>
                <Link href="/signup" className={buttonVariants({ size: 'sm' })}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-16">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Launch event landing pages and collect registrations in minutes.
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            An all-in-one platform for organizations to create events, customize public pages,
            configure ticket categories, build dynamic registration forms, and export attendees.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {org ? (
              <Link href="/dashboard" className={buttonVariants({ size: 'lg' })}>
                Open Organization Dashboard
              </Link>
            ) : (
              <>
                <Link href="/signup" className={buttonVariants({ size: 'lg' })}>
                  Create Organization Account
                </Link>
                <Link href="/login" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Custom Landing Pages</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Choose layouts, brand colors, fonts, and reorderable sections like schedules,
              speakers, sponsors, and FAQs with live preview.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Dynamic Forms & Tickets</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Build custom registration fields, manage multiple ticket categories, and enforce
              capacities and registration windows automatically.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Attendee Dashboard</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Track seat counts, search and filter registered participants, inspect responses, and
              download safe CSV reports.
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

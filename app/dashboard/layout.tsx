import Image from 'next/image';
import Link from 'next/link';
import { logout } from '@/actions/auth';
import { requireOrg } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const org = await requireOrg();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
            {org.logoUrl && (
              <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border bg-muted">
                <Image src={org.logoUrl} alt={org.name} fill sizes="32px" className="object-cover" />
              </div>
            )}
            <span className="truncate font-semibold tracking-tight">{org.name}</span>
          </Link>

          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
